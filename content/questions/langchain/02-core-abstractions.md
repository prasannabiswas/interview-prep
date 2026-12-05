---
id: langchain-core-abstractions
title: Walk me through LangChain's core abstractions. What are chat models, messages, prompt templates, output parsers and Runnables?
followUps:
  - q: What is the difference between an LLM and a chat model in LangChain?
    a: >-
      An LLM class takes a string and returns a string, which was the original completion-style API. A chat model takes
      a list of messages and returns an `AIMessage` with content, tool calls and usage metadata. Almost all modern models
      are chat models, so new code should use chat models only.
  - q: What is on an `AIMessage` besides the text?
    a: >-
      It can carry `tool_calls` (name, args and id for each requested tool), `usage_metadata` with input and output token
      counts, `response_metadata` such as the finish reason and model name, and an `id`. In LangChain 1.x,
      `content_blocks` also gives a standard view of text, reasoning and tool-call blocks across providers.
  - q: Why does `init_chat_model` exist when you can import `ChatOpenAI` directly?
    a: >-
      It picks the provider class from a `"provider:model"` string, so switching models becomes configuration rather
      than a code change. It can also build a configurable model whose model name is chosen per run through `config`.
      Importing `ChatOpenAI` directly is still fine when you need provider-specific options.
difficulty: easy
tags: [llm, prompting]
order: 2
answer: >-
  A chat model wraps a provider's LLM behind one interface: it takes a list of messages and returns an `AIMessage`.
  Messages are typed: `SystemMessage`, `HumanMessage`, `AIMessage` and `ToolMessage`. A prompt template turns input
  variables into messages, and an output parser turns the model's reply into a Python value such as a string or a dict.
  All of these are Runnables, so they share `invoke`, `batch`, `stream` and async methods and can be piped together.
---

### Definition

| Abstraction | Input → output | Example |
| --- | --- | --- |
| Chat model | messages → `AIMessage` | `init_chat_model("anthropic:claude-sonnet-4-6")` |
| Messages | the conversation format | `SystemMessage`, `HumanMessage`, `AIMessage`, `ToolMessage` |
| Prompt template | dict of variables → messages | `ChatPromptTemplate` |
| Output parser | `AIMessage` → Python value | `StrOutputParser`, `JsonOutputParser` |
| Runnable | the shared interface of all of the above | `invoke`, `batch`, `stream`, `ainvoke` |

### How they fit together

```python title="summarise_ticket.py"
from langchain.chat_models import init_chat_model
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

prompt = ChatPromptTemplate.from_messages([
    ("system", "You summarise support tickets in one sentence."),
    ("human", "{ticket}"),
])
model = init_chat_model("anthropic:claude-sonnet-4-6", temperature=0)
chain = prompt | model | StrOutputParser()

print(chain.invoke({"ticket": "App crashes when I upload a PDF over 10 MB."}))
```

### Using messages directly

```python title="messages.py"
from langchain.chat_models import init_chat_model
from langchain.messages import HumanMessage, SystemMessage

model = init_chat_model("openai:gpt-4.1-mini")
reply = model.invoke([
    SystemMessage("Answer in under 20 words."),
    HumanMessage("What is a vector store?"),
])
print(reply.text)
print(reply.usage_metadata)
```

Plain dicts such as `{"role": "user", "content": "..."}` are accepted too.

### The Runnable interface

| Method | Use |
| --- | --- |
| `invoke` / `ainvoke` | One input, one output |
| `batch` / `abatch` | Many inputs, run concurrently |
| `stream` / `astream` | Chunks as they are produced |
| `astream_events` | Events from every nested step (model tokens, retriever results, tool calls) |

### Pitfalls

- `reply.content` can be a list of content blocks (reasoning, tool use) for some providers; use `reply.text` when you only want the text.
- API keys come from environment variables such as `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`; never hard-code them.
