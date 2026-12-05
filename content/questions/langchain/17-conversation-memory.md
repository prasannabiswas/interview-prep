---
id: langchain-memory
title: How do you give a chatbot memory in current LangChain, and what do you do when the history outgrows the context window?
followUps:
  - q: What did older LangChain code use for memory?
    a: >-
      Classes such as `ConversationBufferMemory` and `ConversationSummaryMemory`, and later `RunnableWithMessageHistory`,
      attached history to a chain. The memory classes are legacy and live in `langchain-classic`; current docs use
      LangGraph checkpointers with a `thread_id`, which also give you persistence, interrupts and per-user isolation.
  - q: What can break when you trim messages?
    a: >-
      Cutting in the wrong place can leave a `ToolMessage` without the `AIMessage` that requested it, or start the
      history with an assistant message, and some providers reject both. Trim on message boundaries, keep the system
      message, and use options like `start_on="human"` in `trim_messages`, or the summarisation middleware, which handle
      this for you.
  - q: How do you stop users from loading each other's conversations?
    a: >-
      Build the `thread_id` on the server from the authenticated user and conversation, for example
      `user_id:conversation_id`, and never accept a raw thread id from the client without checking ownership. The
      checkpointer loads whatever thread you name.
difficulty: medium
tags: [state, llm]
order: 17
answer: >-
  Short-term memory is the message history of one conversation. In LangChain 1.x it lives in LangGraph state, saved by a
  checkpointer and keyed by a `thread_id` in the run config. I pass a checkpointer to `create_agent` or `compile()`, send
  only the new user message each turn, and the graph loads the rest. When the history gets long I trim it to the most
  recent tokens before each model call, summarise older turns with `SummarizationMiddleware`, or both, always keeping the
  system prompt and recent turns. Facts that should outlive a conversation, such as user preferences, go in a long-term
  store instead of the chat history.
---

### Definition

| | Short-term memory | Long-term memory |
| --- | --- | --- |
| Scope | One conversation thread | Across threads and sessions |
| Saved by | Checkpointer | Store |
| Example | The last 20 messages | "Prefers Hindi", "is on the Pro plan" |
| Key | `thread_id` | A namespace such as `(user_id, "preferences")` |

### Example: memory with summarisation

```python title="chat_memory.py"
from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware
from langgraph.checkpoint.memory import InMemorySaver

agent = create_agent(
    model="openai:gpt-4.1-mini",
    tools=[],
    checkpointer=InMemorySaver(),
    middleware=[
        SummarizationMiddleware(
            model="openai:gpt-4.1-mini",
            trigger=("tokens", 4000),
            keep=("messages", 20),
        ),
    ],
)

config = {"configurable": {"thread_id": f"{user.id}:{conversation_id}"}}
agent.invoke({"messages": [{"role": "user", "content": "Hi, I'm Asha."}]}, config)
reply = agent.invoke({"messages": [{"role": "user", "content": "What's my name?"}]}, config)
print(reply["messages"][-1].text)
```

When the history passes about 4,000 tokens, older messages are replaced with a summary and the last 20 are kept as they are.

### Example: trimming in a custom graph

```python title="trim_history.py"
from langchain_core.messages import trim_messages
from langchain_core.messages.utils import count_tokens_approximately
from langgraph.graph import MessagesState


def call_model(state: MessagesState) -> dict:
    window = trim_messages(
        state["messages"],
        max_tokens=3000,
        strategy="last",
        token_counter=count_tokens_approximately,
        start_on="human",
        include_system=True,
    )
    return {"messages": [model.invoke(window)]}
```

This trims only what the model sees; the checkpoint still keeps the full history. To shrink stored state, return `RemoveMessage` objects for the messages you want deleted.

### Strategies

| Strategy | Pros | Cons |
| --- | --- | --- |
| Keep everything | Simple | Cost grows every turn; eventually overflows the context |
| Sliding window (trim) | Cheap and predictable | Forgets early facts such as the user's name |
| Summarise older turns | Keeps the gist | Extra LLM call; details are lost |
| Long-term store or retrieval over past turns | Scales to long relationships | More moving parts |

### Pitfalls

- **Sending the whole history yourself** while a checkpointer also stores it duplicates every message.
- **`InMemorySaver` in production** loses conversations on restart and is not shared across servers.
- **Summaries can drift**: important facts (order ids, decisions) belong in structured state, not only in a summary.
