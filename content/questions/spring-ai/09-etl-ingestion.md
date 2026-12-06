---
id: spring-ai-etl-ingestion
title: You have 20,000 PDFs and a nightly job that re-ingests the ones that changed. How do you build the Spring AI ETL pipeline so re-runs don't leave duplicate or stale chunks?
alsoAsked: How does the Spring AI ETL pipeline work for ingesting documents into a vector store?
followUps:
  - q: Which PDF reader would you pick, `PagePdfDocumentReader` or `ParagraphPdfDocumentReader`?
    a: >-
      `PagePdfDocumentReader` (Apache PDFBox) gives one document per page, or per N pages, and works on any text PDF.
      `ParagraphPdfDocumentReader` splits by the PDF's outline (table of contents), which gives cleaner sections but only
      works when the PDF has a catalog. For Word, PowerPoint, HTML and mixed formats use `TikaDocumentReader`; scanned
      PDFs need OCR before any of them.
  - q: What does `chunkOverlap` buy you, and what does it cost?
    a: >-
      Since 2.1 `TokenTextSplitter` can repeat the last N tokens of each chunk at the start of the next, so a sentence on
      a boundary appears whole in at least one chunk. The overlap counts toward `chunkSize`, and the shared tokens are
      stored and embedded twice, so storage and embedding cost go up. It defaults to 0.
  - q: Are the LLM-based enrichers worth it?
    a: >-
      `KeywordMetadataEnricher` and `SummaryMetadataEnricher` call a chat model for every chunk, which is slow and costs
      money at 20,000 documents. They help when users search with vocabulary the text doesn't use, or when a short
      summary improves the prompt. Run them only on new or changed chunks, on a cheap model, and measure whether retrieval
      actually improves.
difficulty: medium
tags: [rag, databases]
order: 9
answer: >-
  The ETL API is three functional interfaces: a `DocumentReader` is a `Supplier<List<Document>>`, a
  `DocumentTransformer` is a `Function<List<Document>, List<Document>>`, and a `DocumentWriter` is a
  `Consumer<List<Document>>`, which `VectorStore` implements. So the pipeline is
  `vectorStore.write(splitter.split(reader.read()))`, typically with `PagePdfDocumentReader` or `TikaDocumentReader`,
  `TokenTextSplitter` and optional metadata enrichers. Re-runs duplicate because new `Document`s, including split chunks,
  get random UUIDs. I make ingestion idempotent by storing a content hash per source file and skipping unchanged files;
  for a changed file I delete its old chunks with a filter such as `source == 'policy-17.pdf'` and then write the new
  ones with deterministic ids built from the source and chunk index. I also stamp metadata such as source, page, tenant
  and ingestion version on every chunk, because filters and citations depend on it.
---

### Definition

| Stage | Interface | Built-in implementations |
| --- | --- | --- |
| Extract | `DocumentReader` | `PagePdfDocumentReader`, `ParagraphPdfDocumentReader`, `TikaDocumentReader`, `MarkdownDocumentReader`, `JsoupDocumentReader`, `JsonReader`, `TextReader` |
| Transform | `DocumentTransformer` | `TokenTextSplitter`, `ContentFormatTransformer`, `KeywordMetadataEnricher`, `SummaryMetadataEnricher` |
| Load | `DocumentWriter` | Every `VectorStore`, `FileDocumentWriter` |

`TokenTextSplitter` settings (create it with `TokenTextSplitter.builder()`; the constructors are deprecated):

| Setting | Default | Meaning |
| --- | --- | --- |
| `chunkSize` | 800 tokens | Target chunk size |
| `chunkOverlap` | 0 | Tokens repeated from the previous chunk (2.1) |
| `minChunkSizeChars` | 350 | Don't cut at punctuation before this many characters |
| `minChunkLengthToEmbed` | 5 | Drop tiny chunks |
| `maxNumChunks` | 10,000 | Cap per document |
| `encodingType` | `CL100K_BASE` | Tokenizer used for counting |

Readers add useful metadata: `PagePdfDocumentReader` sets `page_number` and `file_name`, and the splitter copies metadata to every chunk.

### Example

```java title="PolicyIngestionJob.java"
@Component
public class PolicyIngestionJob {

    private final VectorStore vectorStore;
    private final IngestionLedger ledger;
    private final TokenTextSplitter splitter = TokenTextSplitter.builder()
        .withChunkSize(600)
        .withChunkOverlap(80)
        .build();

    public PolicyIngestionJob(VectorStore vectorStore, IngestionLedger ledger) {
        this.vectorStore = vectorStore;
        this.ledger = ledger;
    }

    public void ingest(Path pdf, String tenantId) throws IOException {
        String source = pdf.getFileName().toString();
        String hash = DigestUtils.sha256Hex(Files.readAllBytes(pdf));
        if (hash.equals(ledger.hashFor(tenantId, source))) {
            return;
        }

        List<Document> pages = new PagePdfDocumentReader(new FileSystemResource(pdf)).read();
        List<Document> chunks = splitter.split(pages);

        List<Document> withIds = new ArrayList<>();
        for (int i = 0; i < chunks.size(); i++) {
            Document c = chunks.get(i);
            Map<String, Object> metadata = new HashMap<>(c.getMetadata());
            metadata.putAll(Map.of("tenantId", tenantId, "source", source, "chunk", i, "contentHash", hash));
            String id = UUID.nameUUIDFromBytes((tenantId + "|" + source + "|" + i).getBytes(StandardCharsets.UTF_8)).toString();
            withIds.add(new Document(id, c.getText(), metadata));
        }

        var b = new FilterExpressionBuilder();
        vectorStore.delete(b.and(b.eq("tenantId", tenantId), b.eq("source", source)).build());
        vectorStore.add(withIds);
        ledger.record(tenantId, source, hash, withIds.size());
    }
}
```

`DigestUtils` here is Apache Commons Codec; any SHA-256 helper works. Deleting before writing matters because a shorter new version produces fewer chunks, and upserting by id alone would leave the old tail behind.

### Real-life scenario

A nightly job re-read every PDF and called `vectorStore.add`. After a month the table had 31 copies of most chunks, top-k results were five copies of the same paragraph, and the embedding bill grew every night. The rewrite added a ledger table with a SHA-256 per file, skipped unchanged files (99% of them on a typical night), and replaced chunks per file with delete-by-filter plus deterministic ids. Embedding cost dropped to the changed files only, and duplicate results disappeared.

### Pitfalls

- **Random ids**: new `Document`s and split chunks get random UUIDs, so plain re-adds duplicate.
- **Non-UUID ids in pgvector**: the id column is a UUID, so derive ids with `UUID.nameUUIDFromBytes` rather than raw strings.
- **Tika's size limit**: since 2.0.3 `TikaDocumentReader` throws `IllegalStateException` above 10,000,000 characters unless you pass a higher limit.
- **Garbage in**: scanned pages, headers, footers and tables extracted as text salad hurt retrieval more than any chunk size; inspect samples.
- **Embedding rate limits**: a full re-index can take hours; batch writes and run them off the request path.
