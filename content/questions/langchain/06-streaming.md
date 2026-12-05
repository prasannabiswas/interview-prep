---
id: langchain-streaming
title: Users stare at a spinner for eight seconds before the answer appears. How do you stream tokens and progress from a chain or agent?
followUps:
  - q: Why might a chain stop streaming and return everything at once?
    a: >-
      A step after the model that needs the whole input, such as a plain function or a parser that can't handle partial
      text, buffers the output until the model finishes. Keep formatting before the model, use streaming-aware parsers
      like `StrOutputParser` or `JsonOutputParser`, or write the step as a generator. Reverse proxies can also buffer
      responses, so turn buffering and compression off for SSE routes.
  - q: How do you send progress updates from inside a tool?
    a: >-
      In LangGraph and `create_agent`, call `get_stream_writer()` from `langgraph.config` inside the tool and write any
      data, then stream with `stream_mode="custom"` or a list of modes that includes it. The UI can show lines like
      "Fetched 3 invoices" while the agent is still working.
  - q: How do you stream structured output?
    a: >-
      `JsonOutputParser`, and `with_structured_output` with a TypedDict or JSON schema, can yield partial dicts as the
      JSON grows, which suits progressive forms. With a Pydantic schema you usually only get the final validated object,
      because a half-built object would fail validation.
difficulty: medium
tags: [async, networking, performance]
order: 6
answer: >-
  Every Runnable has `stream` and `astream`, so a chain like `prompt | model | StrOutputParser()` yields text chunks as
  the model produces them, and I forward them to the browser over Server-Sent Events or a WebSocket. For agents and
  LangGraph graphs I stream with `stream_mode="messages"` for LLM tokens and `"updates"` for step-level progress such as
  "searching documents", or use `astream_events` when I need events from every nested step. Streaming doesn't shorten
  the total time, but it cuts time to first token, which is what users notice.
---

### Definition

Streaming sends output as it is generated instead of after the whole response is ready. LangChain supports it at three levels:

| API | Yields | Use |
| --- | --- | --- |
| `chain.stream` / `astream` | Output chunks of the last step | Typing effect for a simple chain |
| `chain.astream_events(..., version="v2")` | Events such as `on_chat_model_stream`, `on_retriever_end`, `on_tool_start` | Tokens and progress from nested steps |
| `graph.stream(..., stream_mode=...)` | Depends on the mode below | Agents and LangGraph graphs |

| `stream_mode` | Yields |
| --- | --- |
| `"messages"` | `(token, metadata)` tuples from every LLM call |
| `"updates"` | The state update returned by each step |
| `"values"` | The full state after each step |
| `"custom"` | Whatever your code writes with `get_stream_writer()` |

### Example: streaming a chain over SSE

```python title="api.py"
import json

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from langchain.chat_models import init_chat_model
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

app = FastAPI()
prompt = ChatPromptTemplate.from_template("Explain {topic} to a new joiner.")
chain = prompt | init_chat_model("anthropic:claude-sonnet-4-6") | StrOutputParser()


@app.get("/explain")
async def explain(topic: str):
    async def events():
        async for chunk in chain.astream({"topic": topic}):
            yield f"data: {json.dumps({'token': chunk})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(events(), media_type="text/event-stream")
```

Each chunk is JSON-encoded so newlines inside a token cannot break the SSE framing.

### Example: streaming an agent

```python title="stream_agent.py"
for token, metadata in agent.stream(
    {"messages": [{"role": "user", "content": "Where is order ORD-1042?"}]},
    stream_mode="messages",
):
    if metadata.get("langgraph_node") == "model" and token.text:
        print(token.text, end="", flush=True)
```

Filtering on the node keeps tool results out of the typing effect. Newer LangGraph versions also accept `version="v2"` on `stream` for a unified chunk format.

### Pitfalls

- **Client disconnects**: cancel the generator when the browser goes away, or you keep paying for tokens nobody reads.
- **Tool-call arguments stream too**: they arrive as `tool_call_chunks`, so do not render them as answer text.
- **Guardrails**: output checks on a streamed answer must run on the fly, or you need to hold back the risky part.
