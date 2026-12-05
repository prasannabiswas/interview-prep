---
id: langchain-create-agent
title: How do you build an agent in current LangChain, and what is the ReAct loop actually doing under the hood?
followUps:
  - q: What happened to `AgentExecutor` and `create_react_agent`?
    a: >-
      `AgentExecutor` and `initialize_agent` were the pre-1.0 agent runtime and are legacy now. LangGraph's prebuilt
      `create_react_agent` took over for a while, and in LangChain 1.0 `create_agent` from `langchain.agents` replaced
      it. It runs on LangGraph, so you get persistence, streaming and interrupts, plus middleware for customising the
      loop.
  - q: How do you stop an agent from looping forever or running up a bill?
    a: >-
      Set a `recursion_limit` in the run config, and add `ModelCallLimitMiddleware` or `ToolCallLimitMiddleware` to cap
      model and tool calls per run or per thread. Return clear error messages from tools so the model does not retry the
      same failing call, and alert on traces with unusual step counts in LangSmith.
  - q: How does middleware differ from writing your own LangGraph loop?
    a: >-
      Middleware hooks into fixed points of the standard agent loop, such as `before_model`, `wrap_model_call`,
      `wrap_tool_call` and `after_model`, so you can change prompts, models or tool handling without rebuilding the
      graph. If the control flow itself is different, such as fixed stages or parallel branches, a custom LangGraph graph
      is clearer.
difficulty: medium
tags: [agents, architecture]
order: 13
answer: >-
  In LangChain 1.x I use `create_agent` with a model, a list of tools and a system prompt. It builds a LangGraph graph
  with a model node and a tools node: the model either answers or asks for tool calls, the tools node runs them and
  appends `ToolMessage`s, and control returns to the model until it replies without tool calls. That reason, act,
  observe cycle is the ReAct pattern, done with native tool calling instead of parsing "Thought/Action" text.
  Middleware around the model and tool calls handles summarisation, retries, call limits, PII and human approval, and a
  checkpointer gives the agent memory.
note: >-
  `create_agent` arrived with LangChain 1.0 in late 2025. Code written before that uses `AgentExecutor` or LangGraph's
  `create_react_agent`, and interviewers may ask about either, so know how they map to the current API.
---

### Definition

An agent is an LLM in a loop that chooses its own next step from a set of tools. **ReAct** (reason + act) is the classic pattern: think about what is needed, call a tool, observe the result, repeat.

```text title="ReAct loop"
user message
  -> model: answer, or request tool calls
  -> tools: run each call, append ToolMessages
  -> model: read the results, answer or request more tools
  -> ... until a reply contains no tool calls
```

### Example

```python title="support_agent.py"
from langchain.agents import create_agent
from langchain.agents.middleware import ModelCallLimitMiddleware, SummarizationMiddleware
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver


@tool
def search_help_centre(query: str) -> str:
    """Search help-centre articles. Use for product how-to questions."""
    return kb.search(query)


@tool
def get_order_status(order_id: str) -> str:
    """Get the shipping status for an order id such as ORD-1042."""
    return orders_api.status(order_id)


agent = create_agent(
    model="anthropic:claude-sonnet-4-6",
    tools=[search_help_centre, get_order_status],
    system_prompt="You are a support assistant. Use tools for facts and never guess order data.",
    middleware=[
        SummarizationMiddleware(model="openai:gpt-4.1-mini", trigger=("tokens", 4000)),
        ModelCallLimitMiddleware(run_limit=8),
    ],
    checkpointer=InMemorySaver(),
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "Where is ORD-1042, and how do I change the address?"}]},
    config={"configurable": {"thread_id": "user-42"}},
)
print(result["messages"][-1].text)
```

### Old versus current

| Older code | Current LangChain |
| --- | --- |
| `initialize_agent`, `AgentExecutor` | `create_agent` from `langchain.agents` |
| `langgraph.prebuilt.create_react_agent` | `create_agent` |
| Text-parsed "Thought / Action / Observation" prompts | Native tool calling |
| `ConversationBufferMemory` | Checkpointer plus `thread_id` |
| Callbacks and subclassing to change the loop | Middleware |
| Extra LLM call for a final structured answer | `response_format`, handled inside the loop |

### Pitfalls

- **Too many tools**: past a dozen or so, models pick wrong tools more often; group or filter them (for example with `LLMToolSelectorMiddleware`).
- **No stopping rules**: the system prompt should say when to ask the user instead of guessing.
- **Testing only final answers**: also check the trajectory, meaning which tools were called with which arguments.
