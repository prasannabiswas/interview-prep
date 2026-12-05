---
id: langchain-what-is-langchain
title: What does LangChain give you over calling the OpenAI or Anthropic SDK directly, and when would you skip it?
followUps:
  - q: How do LangChain, LangGraph and LangSmith relate to each other?
    a: >-
      LangChain provides the model, prompt, tool and retrieval integrations and the high-level `create_agent` API.
      LangGraph is the lower-level runtime for stateful graphs with persistence, streaming and human-in-the-loop, and
      LangChain agents run on it. LangSmith is a separate platform for tracing, datasets, evaluation and monitoring, and
      it works with or without LangChain.
  - q: What changed in LangChain 1.0 that an interviewer might probe?
    a: >-
      The `langchain` package was slimmed down to agents, messages, tools, chat models and embeddings, and
      `create_agent` replaced `AgentExecutor` and LangGraph's `create_react_agent` as the standard agent API. Legacy
      chains, many retrievers and the old memory classes moved to the `langchain-classic` package. Messages also gained
      standard `content_blocks`, a provider-agnostic view of text, reasoning and tool calls.
  - q: A teammate says LangChain is "too much abstraction". How do you respond?
    a: >-
      That was a fair complaint about the old chain classes, which hid prompts behind deep inheritance. Current LangChain
      is thinner: you can use only `init_chat_model` and `@tool` and keep your own control flow, or drop to LangGraph for
      explicit control. I adopt it piece by piece where it saves work and keep business logic in plain Python.
difficulty: easy
tags: [llm, architecture]
order: 1
answer: >-
  LangChain is an open-source framework for building LLM applications. It gives one interface over many model
  providers, plus building blocks for prompts, structured output, tools, retrieval and agents, and it plugs into
  LangGraph for stateful workflows and LangSmith for tracing and evaluation. I use it when I need provider portability,
  RAG or tool-calling agents. For a single prompt to one provider I call the provider SDK directly, because the extra
  layer adds dependencies and indirection without much benefit.
note: >-
  Older tutorials use `LLMChain`, `ConversationBufferMemory`, `initialize_agent` and `AgentExecutor`. Those are legacy
  in LangChain 1.x (kept in `langchain-classic` for migration); current code uses Runnables, `create_agent` and LangGraph
  checkpointers. Model ids in this deck's examples are placeholders, so use whatever your provider currently offers.
---

### Definition

LangChain is a Python and JavaScript framework for building applications on top of large language models. It is split into small packages, so you install only what you use.

| Package | What it holds |
| --- | --- |
| `langchain-core` | Base interfaces: messages, prompt templates, Runnables, tools, output parsers |
| `langchain` | High-level API: `create_agent`, `init_chat_model`, middleware |
| `langchain-openai`, `langchain-anthropic`, … | One package per model provider |
| `langchain-community` | Community-maintained loaders, vector stores and other integrations |
| `langchain-text-splitters` | Chunking utilities for RAG |
| `langchain-classic` | Legacy chains, memory and retrievers kept for migration |
| `langgraph` | Stateful graph runtime that LangChain agents run on |

### What it adds over a raw SDK

- **One model interface**: switch provider by changing a `"provider:model"` string.
- **Standard messages and tool calls**: the same `AIMessage.tool_calls` shape for every provider.
- **Structured output**: `with_structured_output` returns validated Pydantic objects.
- **Integrations**: document loaders, embedding models and vector stores behind shared interfaces.
- **Composition**: everything is a Runnable with `invoke`, `batch`, `stream` and async versions.
- **Ecosystem**: LangGraph for persistence and human approval, LangSmith for tracing and evaluation.

### Example

```python title="raw_sdk.py"
from openai import OpenAI

client = OpenAI()
response = client.chat.completions.create(
    model="gpt-4.1-mini",
    messages=[{"role": "user", "content": "Summarise RAG in one line."}],
)
print(response.choices[0].message.content)
```

```python title="with_langchain.py"
from langchain.chat_models import init_chat_model

model = init_chat_model("openai:gpt-4.1-mini")
print(model.invoke("Summarise RAG in one line.").text)
```

Both read the API key from the environment (`OPENAI_API_KEY`). With LangChain, moving to Anthropic is a one-string change: `init_chat_model("anthropic:claude-sonnet-4-6")`.

### When I would skip it

- One provider and a couple of prompts, with no retrieval or tools.
- A new provider feature is needed on day one; wrappers can lag behind the SDK.
- Strict limits on dependencies or cold-start time, such as small serverless functions.

### Pitfalls

- Copying pre-1.0 tutorials: many imports moved, and `langchain.chains` or `langchain.retrievers` imports fail on 1.x.
- Not pinning versions: the ecosystem moves quickly, so pin `langchain`, `langchain-core` and provider packages together.
