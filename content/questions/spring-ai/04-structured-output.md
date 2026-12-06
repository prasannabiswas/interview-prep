---
id: spring-ai-structured-output
title: Downstream code needs a typed `Invoice` record from the model, and parsing fails a few times a day. How do you get reliable structured output in Spring AI?
alsoAsked: How does .entity() work in Spring AI, and how do you make it reliable?
followUps:
  - q: Why does `useProviderStructuredOutput()` fail for `List<Invoice>` on OpenAI?
    a: >-
      OpenAI's Structured Outputs API doesn't accept a top-level JSON array as the response schema, so the request is
      rejected. Wrap the list in a record such as `record Invoices(List<Invoice> items)`, or drop the native switch and
      use the default prompt-based conversion, which handles top-level arrays.
  - q: Can you call `.entity()` on a stream?
    a: >-
      No. `.entity()` needs the complete text, so it exists only after `.call()`, and `validateSchema()` doesn't support
      streaming either. If you must stream, add `converter.getFormat()` to the prompt, collect the `Flux<String>`, and
      call `converter.convert(fullText)` on the joined result.
  - q: What do you get when a safety filter stops the response?
    a: >-
      Since 2.1, if the generation finished in the `FILTERED` category and its text can't be converted, `.entity()` throws
      `ContentFilteredException` with the finish reason and the raw text, instead of a confusing JSON parse error.
      `responseEntity()` returns the response with a null entity, so you can branch without an exception.
  - q: How do you add descriptions or a field order to the generated schema?
    a: >-
      `BeanOutputConverter` builds a JSON Schema from the type with Jackson, so Jackson annotations such as
      `@JsonPropertyDescription` and `@JsonPropertyOrder` shape it. Since 2.0, Kotlin optional properties and fields
      with `@JsonProperty(required = false)` are no longer marked required, and you customise the schema by overriding
      `generateSchema()`.
difficulty: medium
tags: [llm, spring]
order: 4
answer: >-
  I end the chain with `.entity(Invoice.class)`, or `.entity(new ParameterizedTypeReference<List<Invoice>>() {})` for
  generic types. By default Spring AI's `BeanOutputConverter` generates a JSON Schema from the record, appends format
  instructions to the prompt and parses the reply with Jackson, which works on every model but only asks the model to
  comply. For reliability I add two switches: `useProviderStructuredOutput()` sends the schema as an API-level constraint
  to providers that support it, such as OpenAI, Anthropic and Gemini, and `validateSchema()` turns on
  `StructuredOutputValidationAdvisor`, which validates the JSON and retries with the error message up to three times. I
  still validate business rules myself, because a schema-valid invoice can have the wrong total. And I catch
  `ContentFilteredException` for responses a safety filter stopped.
---

### Definition

| Approach | How it works | Guarantee |
| --- | --- | --- |
| `.entity(Type.class)` | Schema appended to the prompt as text, reply parsed by `BeanOutputConverter` | Best effort; works everywhere |
| `spec.useProviderStructuredOutput()` | Schema sent as an API field (needs options implementing `StructuredOutputChatOptions`) | Provider enforces the shape; silently ignored if unsupported |
| `spec.validateSchema()` | `StructuredOutputValidationAdvisor` validates against JSON Schema 2020-12 and retries with the error | Catches the remaining drift; costs extra calls |
| Custom `StructuredOutputConverter<T>` | Your own format instructions and parsing | Any format, including non-JSON |

Built-in converters: `BeanOutputConverter` (records and beans, via a JSON Schema), `MapOutputConverter` (`Map<String, Object>`) and `ListOutputConverter` (comma-separated list).

### Example

```java title="InvoiceExtractor.java"
public record LineItem(String description, int quantity, BigDecimal unitPrice) {}

public record Invoice(
        @JsonPropertyDescription("Invoice number as printed, e.g. INV-2026-0042") String number,
        LocalDate issueDate,
        String currency,
        List<LineItem> lines,
        BigDecimal total) {}

@Service
public class InvoiceExtractor {

    private final ChatClient chatClient;

    public InvoiceExtractor(ChatClient.Builder builder) {
        this.chatClient = builder
            .defaultSystem("Extract invoice data. Use null for fields that are not present.")
            .build();
    }

    public Invoice extract(String invoiceText) {
        Invoice invoice = chatClient.prompt()
            .user(invoiceText)
            .call()
            .entity(Invoice.class, spec -> spec.useProviderStructuredOutput().validateSchema());

        BigDecimal sum = invoice.lines().stream()
            .map(l -> l.unitPrice().multiply(BigDecimal.valueOf(l.quantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(invoice.total()) != 0) {
            throw new InvoiceMismatchException(invoice.number(), sum, invoice.total());
        }
        return invoice;
    }
}
```

Need the tokens too? `responseEntity` returns both:

```java title="WithUsage.java"
ResponseEntity<ChatResponse, Invoice> result = chatClient.prompt()
    .user(invoiceText)
    .call()
    .responseEntity(Invoice.class);

Invoice invoice = result.entity();
Integer tokens = result.response().getMetadata().getUsage().getTotalTokens();
```

The lower-level converter, for a `ChatModel` call or a streamed reply:

```java title="ManualConverter.java"
var converter = new BeanOutputConverter<>(Invoice.class);
String prompt = "Extract the invoice.\n" + invoiceText + "\n" + converter.getFormat();
String json = chatModel.call(prompt);
Invoice invoice = converter.convert(json);
```

### Real-life scenario

An accounts-payable service parsed about 30,000 invoices a day and logged a few dozen `JsonParseException`s, mostly replies wrapped in prose or missing `currency`. Adding `useProviderStructuredOutput()` removed the prose, and `validateSchema()` fixed most of the rest on the second attempt. The remaining failures were real problems: blurry scans the model couldn't read, which now go to a manual queue instead of failing silently.

### Pitfalls

- **Assuming schema-valid means correct**: totals, dates and ids still need business validation.
- **Native output on unsupported models**: the switch is silently ignored if the model's options don't implement `StructuredOutputChatOptions`.
- **Complex schemas**: native support for `$ref`, `oneOf`, recursion and regex patterns varies by provider; keep records flat and simple.
- **Retry cost**: `validateSchema()` can triple the calls for a bad prompt. Watch token usage, which the advisor accumulates across attempts.
- **High temperature**: use a low temperature for extraction where the model accepts one; for Anthropic, Spring AI 2.1 discards temperature, top-p and top-k and logs a warning.
