---
id: langchain-prompt-templates
title: How do you build a chat prompt that has a system message, the conversation so far and a few worked examples?
followUps:
  - q: How do you pick few-shot examples dynamically for each query?
    a: >-
      Pass an `example_selector` instead of a fixed `examples` list, for example `SemanticSimilarityExampleSelector`,
      which embeds the examples and picks the ones closest to the current input. The prompt stays short while showing the
      model examples that match the user's question.
  - q: What is `partial` used for on a prompt template?
    a: >-
      It fills some variables ahead of time, with a fixed value or a function called at format time, such as today's
      date or the tenant's name. The remaining variables are filled at `invoke`. It keeps call sites simple when a value
      is the same for every request.
  - q: Should user input ever go into the system message template?
    a: >-
      No. Keep untrusted text in human messages or clearly delimited context, and keep the system message for your own
      instructions. Mixing them makes prompt injection easier, because models give system text the most authority.
difficulty: easy
tags: [prompting, llm]
order: 4
answer: >-
  I use `ChatPromptTemplate.from_messages` with a system message, a `MessagesPlaceholder` for the chat history, and the
  human turn as a template with variables. For few-shot examples I either add a few hard-coded human and AI message pairs
  or use `FewShotChatMessagePromptTemplate`, which formats a list of examples into those pairs. The template checks its
  input variables, and the same prompt object works with any chat model.
---

### Definition

A prompt template is a Runnable that takes a dict of variables and returns a list of messages. `ChatPromptTemplate` is the one you use with chat models; each entry is a `(role, template)` tuple, a message object, or a placeholder.

| Entry | Becomes |
| --- | --- |
| `("system", "...")` | `SystemMessage` |
| `("human", "...")` or `("user", "...")` | `HumanMessage` |
| `("ai", "...")` or `("assistant", "...")` | `AIMessage` |
| `MessagesPlaceholder("history")` | A list of messages passed in at run time |

### Example

```python title="triage_prompt.py"
from langchain_core.prompts import (
    ChatPromptTemplate,
    FewShotChatMessagePromptTemplate,
    MessagesPlaceholder,
)

examples = [
    {"input": "My card was charged twice", "output": "category=billing priority=high"},
    {"input": "How do I change my avatar?", "output": "category=account priority=low"},
]

example_prompt = ChatPromptTemplate.from_messages([
    ("human", "{input}"),
    ("ai", "{output}"),
])

few_shot = FewShotChatMessagePromptTemplate(
    examples=examples,
    example_prompt=example_prompt,
)

prompt = ChatPromptTemplate.from_messages([
    ("system", "You triage support tickets for {product}. Reply with category and priority only."),
    few_shot,
    MessagesPlaceholder("history", optional=True),
    ("human", "{input}"),
])

messages = prompt.invoke({
    "product": "Acme Pay",
    "history": [],
    "input": "I cannot log in after the update",
})
```

`prompt | model` sends the system message, the two example pairs, any history and the new question, in that order.

### Pitfalls

- **Literal braces**: templates use `{variable}` syntax, so a JSON example inside the template must be escaped as `{{` and `}}`.
- **Too many examples**: every example costs tokens on every call, and long prompts can bury the instruction. Three to five well-chosen examples usually beat twenty.
- **Prompts scattered in code**: version prompts like code, or keep them in a prompt registry such as LangSmith's prompt hub, so you can trace which version produced an answer.
