---
id: langchain-rag-pipeline
title: Walk me through a RAG pipeline in LangChain, from a folder of PDFs to an answer that cites its sources.
followUps:
  - q: What is the difference between two-step RAG and agentic RAG?
    a: >-
      Two-step RAG always retrieves once and then generates, so latency and cost are predictable, which suits FAQ and
      documentation bots. Agentic RAG gives the model a retrieval tool and lets it decide when and how often to search,
      which handles multi-part questions but costs more and is harder to control. A hybrid adds checks such as query
      rewriting or grading the retrieved chunks.
  - q: How do you keep the index in sync when documents change?
    a: >-
      Give each chunk a stable id derived from its source and position, store a content hash in metadata, and on
      re-ingest delete or upsert chunks only for sources that changed. Older LangChain had an indexing API with a record
      manager for this, which now lives in `langchain-classic`; many teams write the small upsert job themselves.
  - q: Why not just paste all the documents into a long-context model?
    a: >-
      For a handful of documents that can work and avoids retrieval errors. At scale it is slower and costs more per
      question, and models use facts buried in the middle of a very long prompt less reliably. RAG also lets you filter
      by each user's permissions, which one giant prompt does not.
difficulty: easy
tags: [rag, architecture]
order: 7
answer: >-
  RAG has an offline indexing phase and an online query phase. Offline, I load documents with a loader such as
  `PyPDFLoader`, split them into overlapping chunks with `RecursiveCharacterTextSplitter`, embed each chunk and store the
  vectors with metadata in a vector store. Online, I retrieve the top-k chunks most similar to the question, put them in
  the prompt with instructions to answer only from that context, and return the answer with the chunks' sources. It
  lets the model answer from private, current data without fine-tuning.
---

### Definition

Retrieval-augmented generation (RAG) fetches relevant text at question time and gives it to the model as context.

| Phase | Step | LangChain piece |
| --- | --- | --- |
| Indexing | Load | Document loaders (`PyPDFLoader`, `WebBaseLoader`, …) return `Document(page_content, metadata)` |
| Indexing | Split | `RecursiveCharacterTextSplitter` from `langchain-text-splitters` |
| Indexing | Embed | `OpenAIEmbeddings` or another embedding model |
| Indexing | Store | `Chroma`, `FAISS`, `PGVectorStore`, `InMemoryVectorStore` |
| Query | Retrieve | `vector_store.as_retriever(...)` or `similarity_search` |
| Query | Generate | Prompt template and chat model |

### Indexing

```python title="ingest.py"
from pathlib import Path

from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

docs = []
for pdf in Path("policies").glob("*.pdf"):
    docs.extend(PyPDFLoader(str(pdf)).load())

splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150, add_start_index=True)
chunks = splitter.split_documents(docs)

vector_store = Chroma(
    collection_name="policies",
    embedding_function=OpenAIEmbeddings(model="text-embedding-3-small"),
    persist_directory="./chroma",
)
vector_store.add_documents(chunks)
```

### Query and answer with citations

```python title="ask.py"
from langchain.chat_models import init_chat_model
from langchain_core.prompts import ChatPromptTemplate

retriever = vector_store.as_retriever(search_kwargs={"k": 4})
model = init_chat_model("openai:gpt-4.1-mini", temperature=0)

prompt = ChatPromptTemplate.from_messages([
    ("system",
     "Answer using only the context. Cite sources as [n]. "
     "If the context does not contain the answer, say you don't know.\n\n{context}"),
    ("human", "{question}"),
])


def answer(question: str) -> dict:
    docs = retriever.invoke(question)
    context = "\n\n".join(
        f"[{i}] ({d.metadata['source']}, page {d.metadata.get('page')})\n{d.page_content}"
        for i, d in enumerate(docs, start=1)
    )
    reply = (prompt | model).invoke({"context": context, "question": question})
    return {"answer": reply.text, "sources": [d.metadata for d in docs]}
```

The current LangChain docs also show agentic RAG, where the same search is wrapped as a `@tool` and handed to `create_agent`.

### Pitfalls

- **Different embedding models** at index and query time make similarity scores meaningless.
- **Missing metadata**: store source, page, tenant and date at ingest; you need them for citations and filters.
- **Messy PDFs**: scanned pages and tables need OCR or a layout-aware parser, or the chunks are garbage.
- **No escape hatch**: without "say you don't know", the model fills gaps from its own training data.
