---
id: langchain-production
title: Your LLM feature hits rate limits, slow responses and a growing bill. Which production levers does LangChain give you?
followUps:
  - q: Why can stacking retries and fallbacks make an outage worse?
    a: >-
      The provider client retries, `with_retry` retries, and each fallback retries too, so one request can become many
      slow attempts that add load to a struggling API and multiply latency. Keep retries low on the primary so the
      fallback starts quickly, retry only transient errors such as 429 and 5xx, and add a timeout and a circuit breaker at
      the service level.
  - q: When is an exact-match LLM cache useful, and when is it not?
    a: >-
      It helps with repeated identical requests, such as the same classification or a deterministic extraction at
      temperature 0, and in tests to avoid paying for re-runs. It rarely helps chat, where prompts almost never repeat
      exactly. Semantic caches match similar questions but can return the wrong answer for a subtly different one, so use
      them only with a strict threshold.
  - q: How do you estimate and control the cost per request?
    a: >-
      Read `usage_metadata` on each `AIMessage` for input and output tokens and multiply by the model's prices, or let
      LangSmith calculate cost per trace. Then cut it with shorter prompts, fewer retrieved chunks, output token limits,
      routing simple tasks to cheaper models and call limits on agents, and alert when cost per request drifts.
difficulty: hard
tags: [performance, caching, monitoring, senior]
order: 19
answer: >-
  For reliability I set `timeout` and `max_retries` on the model, add `with_retry` with exponential backoff on flaky
  steps, and use `with_fallbacks` to switch to another model or provider when the first fails; agents get the same
  through `ModelRetryMiddleware` and `ModelFallbackMiddleware`. For rate limits I pass a rate limiter to the model and cap
  concurrency with `max_concurrency` when batching. For cost and latency I cache identical calls, use provider prompt
  caching for long fixed prefixes, route simple tasks to a cheaper model, trim context and stream. And I watch tokens,
  latency and errors per step in LangSmith, because you can't cut what you don't measure.
---

### Definition

| Problem | Lever | API |
| --- | --- | --- |
| Hanging requests | Timeouts | `init_chat_model(..., timeout=30)` |
| Transient 429 and 5xx errors | Retries with backoff | `max_retries=`, `.with_retry(...)`, `ModelRetryMiddleware` |
| Provider outage | Fallback model | `.with_fallbacks([...])`, `ModelFallbackMiddleware` |
| Rate limits | Client-side throttling | `InMemoryRateLimiter`, `batch(..., config={"max_concurrency": n})` |
| Repeated identical calls | LLM cache | `set_llm_cache(...)` with an in-memory, SQLite or Redis cache |
| Long fixed prompts | Provider prompt caching | Provider-specific settings; check cache hits in usage metadata |
| Runaway agents | Call limits | `ModelCallLimitMiddleware`, `ToolCallLimitMiddleware`, `recursion_limit` |
| Unknown cost | Usage tracking | `usage_metadata`, LangSmith cost per trace |

### Example

```python title="resilient_model.py"
from langchain.chat_models import init_chat_model
from langchain_core.caches import InMemoryCache
from langchain_core.globals import set_llm_cache
from langchain_core.rate_limiters import InMemoryRateLimiter

set_llm_cache(InMemoryCache())

limiter = InMemoryRateLimiter(requests_per_second=5, check_every_n_seconds=0.1, max_bucket_size=10)

primary = init_chat_model("openai:gpt-4.1-mini", timeout=20, max_retries=1, rate_limiter=limiter)
backup = init_chat_model("anthropic:claude-sonnet-4-6", timeout=30, max_retries=1)

model = primary.with_fallbacks([backup])
chain = prompt | model | parser

results = chain.batch(tickets, config={"max_concurrency": 8})
```

```python title="retry_step.py"
classify = (prompt | primary | parser).with_retry(
    retry_if_exception_type=(TimeoutError, ConnectionError),
    stop_after_attempt=3,
    wait_exponential_jitter=True,
)
```

### Pitfalls

- **Fallbacks after `bind_tools`**: `with_fallbacks` returns a Runnable, not a chat model, so bind tools on each model first and then combine them.
- **Fallback prompts**: a prompt tuned for one model can behave differently on the backup; evaluate the fallback path too.
- **Per-process limits**: `InMemoryRateLimiter` and `InMemoryCache` only cover one process; across many workers use a shared cache and a gateway or queue for rate limits.
- **Retrying non-idempotent tools**: retrying a step that sends an email or charges a card can do it twice.
- **Ignoring batch APIs**: for offline jobs, providers' batch endpoints are much cheaper than real-time calls.
