---
id: langchain-tool-calling
title: Walk me through tool calling in LangChain, from `@tool` to `bind_tools` to actually running the function.
followUps:
  - q: How do you pass the current user's id to a tool without letting the model set it?
    a: >-
      Do not make it a normal argument, because the model fills in normal arguments. In LangChain 1.x, add a `runtime:
      ToolRuntime` parameter and read `runtime.context`, which you set per run with `context=` and which is hidden from
      the tool schema. Older code used `InjectedToolArg` for the same purpose.
  - q: How do you force the model to call a particular tool?
    a: >-
      Pass `tool_choice` to `bind_tools`, either a tool name or a value such as `"any"` to require some tool call; the
      exact options depend on the provider. It suits extraction steps, but forcing a tool inside an agent loop can stop
      the model from ever giving a final answer.
  - q: What makes a good tool description?
    a: >-
      It says when to use the tool and when not to, what each argument means with formats and examples, and what it
      returns. Keep the toolset small and the names distinct, because overlapping tools are the most common reason a
      model picks the wrong one.
difficulty: medium
tags: [agents, llm]
order: 12
answer: >-
  I define a tool with the `@tool` decorator: the function name, type hints and docstring become the name, JSON schema
  and description the model sees. `model.bind_tools([...])` sends those schemas with every request, and when the model
  wants a tool it returns an `AIMessage` whose `tool_calls` list holds the tool name, arguments and an id. The model never
  runs anything itself: my code or an agent loop runs the tool and sends the result back as a `ToolMessage` with the
  matching `tool_call_id`, and the model then writes the final answer.
---

### Definition

Tool calling, also called function calling, lets a model ask your code to run a function. The flow is:

1. Describe the tools (name, description, JSON schema of arguments).
2. The model replies with text, or with one or more tool calls.
3. Your code validates the arguments and runs each tool.
4. Each result goes back as a `ToolMessage` tied to its call id.
5. The model reads the results and answers, or asks for more tools.

### Example

```python title="tools.py"
from langchain.chat_models import init_chat_model
from langchain.messages import HumanMessage
from langchain.tools import tool


@tool
def get_order_status(order_id: str) -> str:
    """Look up the shipping status of an order by its id, for example ORD-1042."""
    return orders_api.status(order_id)


model = init_chat_model("anthropic:claude-sonnet-4-6", temperature=0)
model_with_tools = model.bind_tools([get_order_status])

messages = [HumanMessage("Where is my order ORD-1042?")]
ai_msg = model_with_tools.invoke(messages)
messages.append(ai_msg)

for call in ai_msg.tool_calls:
    messages.append(get_order_status.invoke(call))

final = model_with_tools.invoke(messages)
print(final.text)
```

Invoking a tool with the whole tool call (not just its args) returns a `ToolMessage` with the right `tool_call_id`. `create_agent` runs exactly this loop for you.

### Ways to define a tool

| Option | When |
| --- | --- |
| `@tool` with type hints and a docstring | Most tools |
| `@tool(args_schema=MyInput)` with a Pydantic model | Rich validation and per-field descriptions |
| `@tool("name", description="...")` | Override the name or description |
| A `runtime: ToolRuntime` parameter | Read user context, agent state or a store; hidden from the model |
| Subclass `BaseTool` | Complex tools with separate sync and async code |

### Pitfalls

- **Trusting arguments**: the model can send wrong or malicious values; validate them and check permissions on the server.
- **Raising on bad input**: return a clear error message as the tool result so the model can correct itself instead of the run crashing.
- **Parallel calls**: one `AIMessage` can hold several tool calls, and every call id needs its own `ToolMessage`.
- **Huge tool outputs**: truncate or summarise results; a 50 KB JSON dump wastes context and money.
