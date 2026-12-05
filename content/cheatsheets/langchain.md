| Topic | One-line answer |
| --- | --- |
| LangChain | Framework for LLM apps: one model interface, prompts, structured output, tools, retrieval and agents. |
| When to skip it | One provider and a few prompts with no RAG or tools: call the provider SDK directly. |
| `init_chat_model` | Builds a chat model from a `"provider:model"` string, so switching models is configuration. |
| Messages | `SystemMessage`, `HumanMessage`, `AIMessage` (text, `tool_calls`, `usage_metadata`), `ToolMessage`. |
| Runnable | Shared interface: `invoke`, `batch`, `stream`, `astream_events` and async versions. |
| LCEL | `prompt \| model \| parser` builds a `RunnableSequence`; each output feeds the next step. |
| `RunnableParallel` | Same input to several branches, returns a dict; a plain dict in a chain becomes one. |
| `RunnablePassthrough` / `RunnableLambda` | Passthrough forwards input unchanged (`.assign()` adds keys); Lambda wraps a plain function. |
| `ChatPromptTemplate` | `(role, template)` tuples plus `MessagesPlaceholder` for history and few-shot examples. |
| Structured output | `model.with_structured_output(PydanticModel)`; output parsers only for models without tool calling or JSON mode. |
| Streaming | `astream` for chains; `stream_mode="messages"` for agent tokens, `"updates"` for progress, `"custom"` for tool progress. |
| RAG | Load → split → embed → store → retrieve → generate with citations. |
| Chunking | `RecursiveCharacterTextSplitter`, ~500–1,000 tokens with 10–20% overlap, then tune on an eval set. |
| Vector stores | FAISS (local library), Chroma (simple store), pgvector (in Postgres), managed services at scale. |
| Metadata filters | Narrow search by tenant, date or type; set them on the server, never from the model. |
| MMR | Picks relevant but diverse results to avoid near-duplicates. |
| Hybrid search | BM25 + vector search fused with reciprocal rank fusion; catches exact codes and names. |
| Reranking | A cross-encoder rescores a wide shortlist down to the best few chunks. |
| Debugging RAG | Right chunk not in top-k = retrieval problem; in context but ignored = generation problem. |
| Tools | `@tool` turns name, type hints and docstring into a schema; `bind_tools` sends it to the model. |
| `ToolRuntime` | Hidden tool parameter for user context, state and store; the model can't set it. |
| `create_agent` | LangChain 1.x agent: model and tools nodes in a ReAct loop on LangGraph; replaces `AgentExecutor`. |
| Middleware | Hooks around model and tool calls: summarisation, retries, fallbacks, call limits, PII, human approval. |
| Agent vs workflow | Use the least autonomy that works; fixed steps → chain or graph, open-ended paths → agent. |
| LangGraph | State + nodes + edges (fixed or conditional) + reducers, compiled with a checkpointer. |
| Human-in-the-loop | `interrupt()` or `HumanInTheLoopMiddleware`, resume with `Command(resume=...)` on the same `thread_id`. |
| Memory | Checkpointer + `thread_id` for a conversation; trim or summarise long history; a store for long-term facts. |
| LangSmith | Tracing, datasets, `evaluate` experiments, LLM-as-judge, online evaluation and monitoring. |
| Production | Timeouts, `with_retry`, `with_fallbacks`, rate limiter, `max_concurrency`, caching, model routing, cost tracking. |
| Security | Prompt injection can't be prompted away: least-privilege tools, server-side scoping, approvals, PII redaction. |
