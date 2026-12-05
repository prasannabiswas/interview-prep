---
id: langchain-langgraph-basics
title: Explain LangGraph's state, nodes, edges and checkpointers. Why would you use a graph instead of a chain?
followUps:
  - q: What is a reducer, and what goes wrong without one?
    a: >-
      A reducer is a function attached to a state key that merges a node's update into the current value. Without one,
      the update replaces the value, so a node returning `{"messages": [reply]}` would wipe the history. `add_messages`
      appends new messages and replaces ones with a matching id, while `operator.add` just concatenates lists.
  - q: What is the difference between a checkpointer and a store?
    a: >-
      A checkpointer saves the graph state of one thread at every step, which is short-term, per-conversation memory. A
      store, such as `InMemoryStore` or a Postgres-backed store, holds long-term data shared across threads, like user
      preferences, organised by namespace. Most chat products use both.
  - q: How do you run steps in parallel in LangGraph?
    a: >-
      Add edges from one node to several nodes, and they run in the same super-step, with their updates merged through
      reducers. For a dynamic number of branches, such as one per document, return a list of `Send` objects from a
      conditional edge, which is LangGraph's map-reduce pattern.
difficulty: medium
tags: [agents, state, architecture]
order: 15
answer: >-
  LangGraph models an LLM application as a state machine. The state is a typed dict, often with a `messages` list; nodes
  are functions that read the state and return updates; and edges decide what runs next, either fixed or conditional on
  a routing function that looks at the state. Reducers such as `add_messages` say how an update is merged, for example
  appending instead of overwriting. Compiling with a checkpointer saves the state after every step under a `thread_id`,
  which gives memory, recovery after failures, human-in-the-loop and time travel. A chain is a straight pipeline; a graph
  handles loops, branches and long-running, resumable work.
---

### Definition

| Concept | What it is | Code |
| --- | --- | --- |
| State | A `TypedDict` (or Pydantic model) shared by all nodes, with optional reducers | `class State(TypedDict): ...` |
| Node | A function `state -> partial update` | `builder.add_node("write", write)` |
| Edge | A fixed next step | `builder.add_edge("write", "review")` |
| Conditional edge | A function that returns the next node's name | `builder.add_conditional_edges("review", route)` |
| `START` / `END` | Entry and exit points | `builder.add_edge(START, "write")` |
| Checkpointer | Saves state after each step, per thread | `builder.compile(checkpointer=...)` |
| `Command` | Update state and choose the next node from inside a node | `Command(update={...}, goto="review")` |

### Example: a write-and-review loop

```python title="draft_review_graph.py"
import operator
from typing import Annotated, TypedDict

from langchain.chat_models import init_chat_model
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph

model = init_chat_model("openai:gpt-4.1-mini", temperature=0)


class State(TypedDict):
    brief: str
    draft: str
    feedback: Annotated[list[str], operator.add]
    revisions: int
    approved: bool


def write(state: State) -> dict:
    notes = "\n".join(state["feedback"])
    draft = model.invoke(f"Write a product update about: {state['brief']}\nAddress this feedback:\n{notes}").text
    return {"draft": draft, "revisions": state["revisions"] + 1}


def review(state: State) -> dict:
    verdict = model.invoke(f"Reply APPROVED, or give one concrete fix for:\n{state['draft']}").text.strip()
    if verdict.startswith("APPROVED"):
        return {"approved": True}
    return {"approved": False, "feedback": [verdict]}


def route(state: State) -> str:
    if state["approved"] or state["revisions"] >= 3:
        return END
    return "write"


builder = StateGraph(State)
builder.add_node("write", write)
builder.add_node("review", review)
builder.add_edge(START, "write")
builder.add_edge("write", "review")
builder.add_conditional_edges("review", route, ["write", END])
graph = builder.compile(checkpointer=InMemorySaver())

result = graph.invoke(
    {"brief": "New UPI autopay feature", "feedback": [], "revisions": 0, "approved": False},
    config={"configurable": {"thread_id": "draft-7"}},
)
```

`feedback` uses `operator.add`, so each review appends instead of replacing; `revisions >= 3` guarantees the loop ends.

### Chain or graph?

| Need | LCEL chain | LangGraph |
| --- | --- | --- |
| Linear steps | Yes | Yes |
| Loops such as retry or critique | No | Yes |
| Branching on intermediate results | Awkward | Conditional edges |
| Persist, resume, time travel | No | Checkpointer |
| Pause for a human | No | `interrupt()` |
| Parallel fan-out | `RunnableParallel` | Parallel edges, `Send` |

### Pitfalls

- **Missing reducers** silently overwrite lists such as `messages`.
- **Endless loops** end in a recursion-limit error; add your own exit condition and a sensible `recursion_limit`.
- **`InMemorySaver` in production** loses everything on restart; use `PostgresSaver` or another durable checkpointer.
- **Big objects in state** are saved at every step; store ids or file paths, not whole documents.
