---
id: langchain-agent-vs-workflow
title: When is an agent overkill? How do you choose between a fixed chain, a LangGraph workflow and a fully autonomous agent?
followUps:
  - q: How would you explain this trade-off to a non-technical stakeholder?
    a: >-
      A workflow is a checklist that always runs the same steps, so it is predictable and cheap. An agent is like a new
      employee who decides the steps each time, which is flexible but slower, costlier and sometimes wrong in surprising
      ways. We use the checklist wherever we can and give the employee only the tools and authority the task needs.
  - q: What is a router, and how is it different from an agent?
    a: >-
      A router makes one LLM decision, such as classifying a request as billing, technical or sales, and sends it down a
      fixed path, usually with structured output for the label. An agent makes repeated decisions in a loop. A router
      can be evaluated like any classifier, and it is often all you need.
  - q: When would you use multiple agents?
    a: >-
      When parts of the task need different tools, prompts or models and one agent's context gets overloaded, for
      example a supervisor delegating to a research agent and a coding agent. Every extra agent adds latency, cost and
      failure points, so I first try one agent with good tools and split only when evaluations show it is confused.
difficulty: hard
tags: [agents, architecture, senior]
order: 14
answer: >-
  I pick the least autonomy that solves the problem. If the steps are known in advance, such as retrieve then answer or
  classify then route, a chain or a LangGraph workflow with fixed edges is cheaper, faster, easier to test and more
  predictable. An agent earns its place when the path depends on what it discovers, such as multi-step research or
  tasks spread across several tools, and even then I constrain it with a small toolset, call limits and approval for
  risky actions. Many production systems are workflows with one or two agentic steps inside.
---

### Definition

| Pattern | Who decides the steps | Example | Cost and latency | Ease of testing |
| --- | --- | --- | --- | --- |
| Single LLM call | Developer | Summarise a ticket | Lowest | Easy |
| Chain (LCEL) | Developer, fixed sequence | Two-step RAG | Low | Easy |
| Workflow (LangGraph) | Developer: branches and loops in the graph | Classify → route → draft → review | Medium | Good, node by node |
| Agent (`create_agent`) | Model, in a loop | Research assistant | High and variable | Harder; needs trajectory checks |
| Multi-agent | Several models | Supervisor and specialists | Highest | Hardest |

### Decision checklist

- **Can you draw the flowchart before you start?** Build a workflow.
- **Does each request need a different number or order of tool calls?** Consider an agent.
- **Is a wrong action expensive** (payments, emails, deletes)? Use a workflow, or an agent with human approval.
- **Tight latency budget**? Avoid multi-step agents; each loop is another model call.
- **Need an audit trail**? Fixed steps are much easier to explain to compliance teams.

### Example: a router instead of an agent

```python title="router.py"
from typing import Literal

from langchain.chat_models import init_chat_model
from langgraph.graph import END, START, MessagesState, StateGraph
from pydantic import BaseModel

model = init_chat_model("openai:gpt-4.1-mini", temperature=0)


class Route(BaseModel):
    team: Literal["billing", "technical", "other"]


class State(MessagesState):
    team: str


def classify(state: State) -> dict:
    route = model.with_structured_output(Route).invoke(state["messages"])
    return {"team": route.team}


builder = StateGraph(State)
builder.add_node("classify", classify)
builder.add_node("billing", billing_chain)
builder.add_node("technical", technical_agent)
builder.add_node("other", fallback_reply)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", lambda state: state["team"], ["billing", "technical", "other"])
for node in ("billing", "technical", "other"):
    builder.add_edge(node, END)
graph = builder.compile()
```

Only the technical branch is an agent (`technical_agent` is a `create_agent` agent used as a subgraph); billing questions follow a fixed chain that is cheap and easy to test.

### Pitfalls

- **Agent by default**: interviewers look for restraint; "it's an agent" is not a design.
- **Evaluating only the final answer**: for agents, also check tool choice, arguments and step count.
- **Hidden cost growth**: agent loops make cost per request variable, so set limits and monitor the distribution, not just the average.
