---
id: langchain-lcel
title: How does `prompt | model | parser` actually work, and where do `RunnableParallel`, `RunnablePassthrough` and `RunnableLambda` fit in?
followUps:
  - q: What happens when you put a plain dict or function in a chain?
    a: >-
      LCEL coerces them. A dict of Runnables becomes a `RunnableParallel`, and a plain function becomes a
      `RunnableLambda`, as long as the other side of the `|` is already a Runnable. That is why
      `{"context": retriever, "question": RunnablePassthrough()} | prompt` works without importing `RunnableParallel`.
  - q: Is LCEL still the recommended way to build things in LangChain 1.x?
    a: >-
      For short, linear pipelines such as prompt, model and parser, or a two-step RAG chain, yes; it is part of
      `langchain-core`. Anything with loops, branching on model output or persistence is clearer as a LangGraph graph or
      a `create_agent` agent, which is what the current docs use for agents.
  - q: How would you add a step that formats retrieved documents before the prompt?
    a: >-
      Write a normal function such as `format_docs(docs)` that joins each `page_content` with separators, and pipe it
      after the retriever as `retriever | format_docs`. LCEL wraps it in a `RunnableLambda`, and it still shows up as a
      named step in LangSmith traces.
difficulty: medium
tags: [llm, rag, async]
order: 3
answer: >-
  LCEL, the LangChain Expression Language, overloads `|` so each Runnable's output becomes the next one's input. The
  result is a `RunnableSequence`, which is itself a Runnable. `RunnableParallel` runs several Runnables on the same input
  and returns a dict, which is how a RAG chain fetches context while passing the question through.
  `RunnablePassthrough` forwards its input unchanged (or adds keys with `.assign`), and `RunnableLambda` wraps a plain
  function so it can sit in the pipe. Because everything is a Runnable, the composed chain gets `batch`, `stream`, async
  and tracing for free.
---

### Definition

`a | b | c` builds `RunnableSequence(a, b, c)`. Calling `invoke(x)` runs `c.invoke(b.invoke(a.invoke(x)))`, and `stream` passes chunks through each step that can handle them.

| Runnable | What it does | Typical use |
| --- | --- | --- |
| `a \| b` (`RunnableSequence`) | Output of `a` becomes input of `b` | prompt → model → parser |
| `RunnableParallel` or a dict | Same input to every branch, returns a dict | `context` and `question` together |
| `RunnablePassthrough` | Returns its input unchanged | Keep the question next to the context |
| `RunnablePassthrough.assign` | Adds keys to a dict input | Add `answer` next to `docs` |
| `RunnableLambda` or a function | Wraps a Python function | Formatting, small transforms |

### Example: a two-step RAG chain

```python title="rag_chain.py"
from langchain.chat_models import init_chat_model
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda, RunnableParallel, RunnablePassthrough


def format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)


prompt = ChatPromptTemplate.from_template(
    "Answer only from the context.\n\nContext:\n{context}\n\nQuestion: {question}"
)
model = init_chat_model("openai:gpt-4.1-mini", temperature=0)

chain = (
    RunnableParallel(
        context=retriever | RunnableLambda(format_docs),
        question=RunnablePassthrough(),
    )
    | prompt
    | model
    | StrOutputParser()
)

answer = chain.invoke("What is our refund window?")
```

Here `retriever` is a vector store retriever (see the RAG pipeline question). The string passed to `invoke` goes to both branches: the retriever searches with it and the passthrough keeps it as `question`.

### Returning sources with the answer

```python title="rag_with_sources.py"
answer_chain = (
    RunnableLambda(lambda x: {"context": format_docs(x["docs"]), "question": x["question"]})
    | prompt
    | model
    | StrOutputParser()
)

chain_with_sources = RunnableParallel(
    docs=retriever,
    question=RunnablePassthrough(),
).assign(answer=answer_chain)

result = chain_with_sources.invoke("What is our refund window?")
print(result["answer"], [d.metadata["source"] for d in result["docs"]])
```

### Pitfalls

- **Key mismatches**: prompt variables must match the dict keys exactly, or you get a missing-variable error at run time.
- **Broken streaming**: a plain function placed after the model waits for the full output, so tokens stop streaming. Put formatting before the model or write the step as a generator.
- **Over-long pipes**: branching logic squeezed into `RunnableBranch` or lambdas gets hard to read; move it to LangGraph.
