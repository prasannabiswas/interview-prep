---
id: langchain-human-in-the-loop
title: An agent is about to issue a refund. How do you pause it for a human's approval and resume hours later on another server?
followUps:
  - q: Why does the checkpointer need to be durable here?
    a: >-
      The pause can last hours, and the resume request may reach a different process or pod, possibly after a deploy.
      `InMemorySaver` loses state on restart and is not shared between processes, so production uses `PostgresSaver` or
      another shared checkpointer, keyed by `thread_id`.
  - q: Why shouldn't you wrap `interrupt()` in a try/except?
    a: >-
      `interrupt()` pauses the graph by raising a special exception that LangGraph catches. A broad `except Exception`
      can swallow it, so the graph never pauses and carries on to the risky step. Keep interrupts outside broad exception
      handlers.
  - q: Is human approval enough to make a high-risk tool safe?
    a: >-
      No. The tool should still enforce limits on the server, such as a maximum refund amount, the caller's permissions
      and an idempotency key, because approvals get rubber-stamped and prompts can be manipulated. Approval is one layer;
      authorisation inside the tool is the real control.
difficulty: hard
tags: [agents, state, security, senior]
order: 16
answer: >-
  I use LangGraph interrupts with a durable checkpointer. With `create_agent`, `HumanInTheLoopMiddleware` marks tools
  such as `issue_refund` as needing approval; in a custom graph I call `interrupt()` inside the node. Execution stops,
  the state is saved under the thread id (in Postgres, for example), and the caller gets the pending action to show in
  an approval screen. When the reviewer approves, edits or rejects, any server invokes the graph again with
  `Command(resume=...)` and the same `thread_id`, and it carries on from that point. Because the interrupted node re-runs
  from its first line on resume, anything before the interrupt must be safe to repeat.
---

### Definition

Human-in-the-loop (HITL) means the graph stops at a chosen point, waits for a person's decision, and continues with it. In LangGraph this is built on checkpoints: nothing waits in memory, so the resume can happen much later and on any machine that can reach the checkpointer.

### How it works

1. The agent proposes a tool call such as `issue_refund(order_id="ORD-1042", amount=1499)`.
2. The middleware or node calls `interrupt(...)`; the state is checkpointed and the run returns.
3. Your API stores nothing extra; it shows the pending action from the interrupt payload.
4. The reviewer decides; your API calls `invoke(Command(resume=...))` with the same `thread_id`.
5. The interrupted node re-runs, `interrupt()` now returns the decision, and the graph continues.

### Example: approval middleware on `create_agent`

```python title="refund_agent.py"
import os

from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import Command

with PostgresSaver.from_conn_string(os.environ["DATABASE_URL"]) as checkpointer:
    checkpointer.setup()

    agent = create_agent(
        model="anthropic:claude-sonnet-4-6",
        tools=[lookup_order, issue_refund],
        middleware=[
            HumanInTheLoopMiddleware(
                interrupt_on={
                    "issue_refund": {"allowed_decisions": ["approve", "edit", "reject"]},
                    "lookup_order": False,
                },
            ),
        ],
        checkpointer=checkpointer,
    )

    config = {"configurable": {"thread_id": "ticket-8812"}}
    result = agent.invoke(
        {"messages": [{"role": "user", "content": "Refund ORD-1042, it arrived broken."}]},
        config=config,
    )
    pending = result["__interrupt__"]

    agent.invoke(Command(resume={"decisions": [{"type": "approve"}]}), config=config)
```

In a real app the first call returns `pending` to the approval UI, and the resume runs in a later request. An edit decision sends `{"type": "edit", "edited_action": {...}}`, and a reject sends `{"type": "reject", "message": "..."}` so the model can explain to the user.

### Example: `interrupt()` in a custom graph

```python title="approval_node.py"
from langgraph.types import interrupt


def approve_refund(state: RefundState) -> dict:
    decision = interrupt({
        "action": "issue_refund",
        "order_id": state["order_id"],
        "amount": state["amount"],
    })
    if decision["approved"]:
        return {"status": "approved"}
    return {"status": "rejected", "reason": decision.get("reason", "")}
```

Resume with `graph.invoke(Command(resume={"approved": True}), config=config)`.

### Pitfalls

- **Side effects before `interrupt()` run twice**: make them idempotent or move them after the interrupt.
- **Different `thread_id` on resume** starts a new conversation instead of continuing the paused one.
- **Stale approvals**: re-check the order and amount when resuming, and expire approvals after a while.
- **No audit trail**: record who approved what and when, outside the checkpoint.
