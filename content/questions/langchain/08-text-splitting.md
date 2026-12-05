---
id: langchain-text-splitting
title: How do you choose chunk size and overlap for RAG, and what breaks when you get them wrong?
followUps:
  - q: Why measure chunk size in tokens rather than characters?
    a: >-
      Model limits and costs are in tokens, and the character-to-token ratio varies with language and content, especially
      for code and non-English text. `RecursiveCharacterTextSplitter.from_tiktoken_encoder` (or a Hugging Face tokenizer)
      counts tokens, so chunks never overflow the embedding model's input limit.
  - q: What is the parent document, or small-to-big, pattern?
    a: >-
      You embed small chunks for precise matching but give the model the larger parent section or neighbouring chunks.
      You get specific retrieval plus enough surrounding context to answer. LangChain had a `ParentDocumentRetriever`
      for this, now in `langchain-classic`, and it is easy to build yourself by storing a parent id in each chunk's
      metadata.
  - q: How would you split Markdown docs or source code?
    a: >-
      Use structure-aware splitters. `MarkdownHeaderTextSplitter` splits on headings and puts the heading path in
      metadata, which you can prepend to each chunk, and `RecursiveCharacterTextSplitter.from_language` uses
      language-specific separators such as class and function definitions. Structure-aware chunks usually retrieve better
      than fixed-size windows.
difficulty: medium
tags: [rag, performance]
order: 8
answer: >-
  A chunk should be small enough to be about one idea, so its embedding is specific and the retriever can find it, but
  large enough to carry the context the answer needs. I usually start with `RecursiveCharacterTextSplitter` at roughly
  500–1,000 tokens with 10–20% overlap; it splits on paragraphs, then lines, then words, so it rarely cuts mid-sentence.
  Then I tune on an evaluation set instead of guessing. Chunks that are too large blur the embedding and waste context,
  and chunks that are too small lose the surrounding facts the answer depends on.
---

### Definition

Text splitting breaks documents into chunks before embedding. `RecursiveCharacterTextSplitter` tries separators in order (by default `"\n\n"`, `"\n"`, `" "`, `""`) and only falls back to a finer one when a piece is still above `chunk_size`. `chunk_overlap` repeats the end of one chunk at the start of the next, so a fact on a boundary appears whole in at least one chunk.

### Trade-offs

| Setting | Too small | Too large |
| --- | --- | --- |
| Chunk size | Loses context; answers need many chunks; pronouns lose their subject | Embedding mixes several topics; irrelevant text fills the prompt; higher cost |
| Overlap | Facts split across a boundary are never retrieved whole | Duplicate text, bigger index, near-duplicate results |

| Content | Starting point |
| --- | --- |
| FAQs, short policies | One question and answer per chunk |
| Manuals, contracts | 500–1,000 tokens, ~15% overlap, heading path in each chunk |
| Source code | Split by function or class with `from_language` |
| Tables | Keep a table whole, or turn each row into a sentence |

### Example

```python title="split_markdown.py"
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter,
    RecursiveCharacterTextSplitter,
)

headers = [("#", "h1"), ("##", "h2"), ("###", "h3")]
sections = MarkdownHeaderTextSplitter(headers_to_split_on=headers).split_text(markdown_text)

splitter = RecursiveCharacterTextSplitter.from_tiktoken_encoder(
    encoding_name="cl100k_base",
    chunk_size=600,
    chunk_overlap=80,
)
chunks = splitter.split_documents(sections)

for chunk in chunks:
    heading = " > ".join(chunk.metadata[key] for _, key in headers if key in chunk.metadata)
    chunk.page_content = f"{heading}\n\n{chunk.page_content}"
```

Prepending the heading path means a chunk like "must be filed within 30 days" still says it belongs to "Expenses > Travel claims".

### Pitfalls

- **Orphaned chunks**: a chunk without its heading or subject embeds poorly and confuses the model.
- **Split tables and lists**: half a table is worse than none; detect and keep them whole.
- **Silent re-index cost**: changing chunking means re-embedding everything, so version the index and compare on an evaluation set first.
- **Semantic chunking is not free**: splitting by embedding similarity costs embedding calls at ingest, and gains depend on the corpus.
