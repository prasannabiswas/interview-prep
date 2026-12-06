| Topic | One-line answer |
| --- | --- |
| Spring AI | Spring's portable AI layer (`ChatClient`, `EmbeddingModel`, `VectorStore`, advisors, tools, MCP) with `spring-ai-starter-model-<provider>` starters; current GA is 2.1 on Spring Boot 4. |
| `ChatModel` vs `ChatClient` | `ChatModel` is the low-level `Prompt` → `ChatResponse` call with no tool loop since 2.0; `ChatClient` adds defaults, advisors, tools and `.entity()`. |
| Token usage and several providers | Read `chatResponse().getMetadata().getUsage()`; build one `ChatClient` per provider through `ChatClientBuilderConfigurer`, since `ChatClient.create()` skips observability. |
| Prompts | `Prompt` = messages (`SYSTEM`, `USER`, `ASSISTANT`, `TOOL`) plus options; keep `.st` files as `Resource`s and fill them with `.param()`. |
| Template rendering | `StTemplateRenderer` uses `{var}` and throws on missing values; switch delimiters or use `NoOpTemplateRenderer` when the text contains JSON. |
| Structured output | `.entity(Record.class)` or a `ParameterizedTypeReference`; add `useProviderStructuredOutput()` and `validateSchema()` for reliability, then check business rules. |
| Advisor chain | `CallAdvisor` / `StreamAdvisor` interceptors; lower `getOrder()` runs first on the request and last on the response. |
| Custom advisors | `BaseAdvisor` for before/after; implement both interfaces and skip the chain to block; mark refusals with `GuardrailRefusal` (2.1). |
| Chat memory | Conversation id derived on the server per user and chat; `MessageWindowChatMemory` + `MessageChatMemoryAdvisor` in 2.0, deprecated in 2.1 for session memory. |
| Session memory (2.1) | `SessionAdvisors` over a `SessionService`: an append-only event log in JDBC that keeps tool calls and compacts on turn boundaries. |
| Embeddings | `EmbeddingModel.embed(...)` and `dimensions()`; changing the model means re-embedding everything and often recreating the index. |
| Vector store search | `SearchRequest` with `topK` (default 4), `similarityThreshold` (default 0.0) and a portable filter, such as `tenantId == 'acme' && year >= 2024`. |
| Per-tenant filtering | Stamp metadata at ingestion and build the filter from the security context; a per-request filter replaces the configured one. |
| ETL pipeline | `DocumentReader` → `DocumentTransformer` (`TokenTextSplitter`, enrichers) → `DocumentWriter` (`VectorStore`). |
| Idempotent re-ingestion | Skip unchanged files by hash, delete a changed file's chunks by filter, and write deterministic ids; default ids are random UUIDs. |
| `QuestionAnswerAdvisor` | Naive RAG over one `VectorStore`; on empty retrieval it still calls the model, whose template says it can't answer. |
| `RetrievalAugmentationAdvisor` | Modular RAG: transformers, expander, retriever, joiner, post-processors, augmenter; declines on empty context unless `allowEmptyContext(true)`. |
| Improving RAG | Evaluation set first; compression or rewrite transformers, multi-query, hybrid search with RRF, wide retrieval plus re-ranking, tuned chunks. |
| Tool calling | `@Tool` / `@ToolParam` → `ToolCallback`; the auto-registered `ToolCallingAdvisor` loops through `ToolCallingManager` until no tool calls remain. |
| Securing tools | Identity in `ToolContext`, permission checks in the tool, `requiresConfirmation` for writes (2.1), call limits, resolution fallback off. |
| MCP | Open protocol for tools, resources and prompts; server starter with `@McpTool`, client starter exposing `SyncMcpToolCallbackProvider`. |
| MCP transports and security | STDIO locally, Streamable HTTP over the network (SSE deprecated in 2.0); endpoints are open by default, so add OAuth 2 or API keys. |
| Agentic patterns | Chain, routing, parallelisation, orchestrator-workers, evaluator-optimiser; prefer a workflow and keep money rules in code. |
| Streaming | `.stream().content()` returns `Flux<String>` for SSE in MVC or WebFlux; tools stream, `.entity()` doesn't, so collect and convert. |
| Multimodality | `Media` on the user message for images; `TranscriptionModel`, `TextToSpeechModel` and `ImageModel` for audio and image generation. |
| Observability | `spring.ai.chat.client`, `spring.ai.advisor`, `gen_ai.client.operation`, `spring.ai.tool`, `db.vector.client.operation`; tokens in `gen_ai.client.token.usage`. |
| Logging prompts safely | Content logging (`log-prompt`, `include-content`, `log-query-response`) is off by default; keep it off in production. |
| Testing | Lambda `ChatModel` in unit tests, Testcontainers Ollama and pgvector for integration, `RelevancyEvaluator` and `FactCheckingEvaluator` scored as a pass rate. |
| Production | Tune `spring.ai.retry.*` (default 10 attempts), timeouts, circuit breaker plus fallback client, throttling, prompt caching, tenant-scoped semantic cache. |
| Options and upgrades | `.options(builder)` overrides only the fields set; 2.0 moved tools into advisors, made options immutable and dropped `.options` from property keys. |
