---
id: langchain-structured-output
title: Your code needs JSON it can trust from the model. Would you use `with_structured_output` or an output parser, and why?
followUps:
  - q: How do you get structured output from an agent built with `create_agent`?
    a: >-
      Pass `response_format`, either a Pydantic model or an explicit `ToolStrategy` or `ProviderStrategy`. The agent
      produces the structured answer inside its loop and returns it under `result["structured_response"]`. With a plain
      schema, LangChain uses provider-native structured output when the model supports it and tool calling otherwise.
  - q: What does `include_raw=True` give you?
    a: >-
      Instead of only the parsed object you get a dict with `raw` (the original `AIMessage`), `parsed` and
      `parsing_error`. Parsing errors are returned instead of raised, so you can log the raw reply, read token usage, or
      retry with a repair prompt.
  - q: Why do field descriptions on the Pydantic model matter?
    a: >-
      The schema, including field names and `Field(description=...)` text, is sent to the model as a tool or JSON
      schema. Clear descriptions, `Literal` enums and bounds such as `ge=1, le=5` act like prompt instructions and cut
      down on wrong or invented values.
difficulty: medium
tags: [llm, prompting]
order: 5
answer: >-
  I default to `model.with_structured_output(MySchema)` with a Pydantic model. It uses the provider's native structured
  output or tool calling, so the model is constrained to the schema rather than just asked nicely, and I get a
  validated Pydantic object back. Output parsers such as `PydanticOutputParser` or `JsonOutputParser` add format
  instructions to the prompt and parse the text afterwards, so I keep them for models without tool calling or JSON
  mode. Either way I still handle validation errors, because a schema-valid answer can still be wrong.
---

### Definition

Structured output means getting data your code can use, such as a Pydantic object or a dict, instead of free text. LangChain offers two routes:

| | `with_structured_output` | Output parser |
| --- | --- | --- |
| How the format is enforced | Provider JSON schema, tool calling or JSON mode | Format instructions in the prompt, then parse the text |
| Returns | Pydantic object, or dict for TypedDict/JSON schema | Whatever the parser produces |
| Reliability | High on models that support it | Lower; the model may add prose or break JSON |
| Works with | Models with tool calling or native structured output | Any text model |

The `method` argument picks the mechanism: `"json_schema"`, `"function_calling"` or `"json_mode"`.

### Example

```python title="extract_invoice.py"
from typing import Literal

from langchain.chat_models import init_chat_model
from pydantic import BaseModel, Field


class Invoice(BaseModel):
    """Fields extracted from a supplier invoice."""

    invoice_number: str = Field(description="Invoice number exactly as printed")
    total: float = Field(description="Grand total including tax", ge=0)
    currency: Literal["INR", "USD", "EUR"]
    due_date: str | None = Field(default=None, description="ISO date, or null if not printed")


model = init_chat_model("openai:gpt-4.1-mini", temperature=0)
extractor = model.with_structured_output(Invoice)

invoice = extractor.invoke("Extract the invoice fields:\n\n" + invoice_text)
print(invoice.total, invoice.currency)
```

### The parser route

```python title="parser_fallback.py"
from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.prompts import ChatPromptTemplate

parser = PydanticOutputParser(pydantic_object=Invoice)
prompt = ChatPromptTemplate.from_messages([
    ("system", "Extract invoice fields.\n{format_instructions}"),
    ("human", "{text}"),
]).partial(format_instructions=parser.get_format_instructions())

chain = prompt | model | parser
```

### Pitfalls

- **Invented values**: make fields optional and say "null if not present", or the model fills gaps with guesses.
- **Huge nested schemas**: they are slower and fail more often; split extraction into smaller calls.
- **It is not a chat model any more**: `with_structured_output` returns a Runnable, so you cannot call `bind_tools` on it. When you need tools and a final schema, use `create_agent` with `response_format`.
- **Validation still matters**: catch parsing errors, retry once, and check business rules (totals add up, dates in range) in code.
