---
id: spring-ai-multimodality
title: Customers want to report a damaged parcel by uploading a photo or sending a voice note instead of typing. How does Spring AI handle images and audio?
alsoAsked: How do you send images to a model and use image, transcription and speech models in Spring AI?
followUps:
  - q: Can the chat model's reply contain an image?
    a: >-
      In general no: media on messages is for input, attached to a `UserMessage`, and `AssistantMessage` holds the text
      answer. To generate images you call an `ImageModel` such as OpenAI's or Stability AI's with an `ImagePrompt`, and
      for audio output a `TextToSpeechModel`.
  - q: Should you pass the image as bytes or as a URL?
    a: >-
      Bytes from a `Resource` work with every multimodal provider and keep private files private. A URL avoids
      uploading the data through your service, but the provider must be able to fetch it, so it has to be public or
      pre-signed, and not every provider accepts URLs. For customer uploads I send bytes after checking type and size.
  - q: Why might you transcribe first instead of sending audio straight to the chat model?
    a: >-
      A transcript is text you can store, search, redact and show to an agent, and transcription models are cheap and
      good at it. Sending audio directly to a multimodal chat model is possible with some providers, but you lose that
      reusable artefact and it's harder to audit what the model "heard".
difficulty: easy
tags: [llm, spring]
order: 16
answer: >-
  Images go into the prompt as `Media` on the user message: with `ChatClient` I write
  `.user(u -> u.text("Describe the damage").media(MimeTypeUtils.IMAGE_JPEG, resource))`, and the same works through
  `UserMessage.builder().media(...)` for `ChatModel`. Multimodal chat models from OpenAI, Anthropic, Gemini, Bedrock
  Converse, Mistral and Ollama (with vision models) accept this, and I combine it with `.entity()` to get a typed damage
  report. Voice notes go through the `TranscriptionModel` interface, for example OpenAI's transcription with
  `transcribe(resource)`, and the text then flows into the normal chat pipeline. For the other direction there are
  separate model APIs: `ImageModel` with an `ImagePrompt` to generate images, and `TextToSpeechModel` to turn text into
  audio. All of them are auto-configured by the provider starters and share the same options and observability
  patterns.
---

### Definition

| Need | Spring AI API | Input | Output |
| --- | --- | --- | --- |
| Understand an image | `ChatClient` / `ChatModel` with `Media` | Text plus image | Text or entity |
| Speech to text | `TranscriptionModel` | `AudioTranscriptionPrompt` (a `Resource` plus options) | `AudioTranscriptionResponse` |
| Text to speech | `TextToSpeechModel`, `StreamingTextToSpeechModel` | `TextToSpeechPrompt` | Audio bytes, or a `Flux` of chunks |
| Generate images | `ImageModel` | `ImagePrompt` with `ImageOptions` | `ImageResponse` with URL or base64 |

The text-to-speech types were unified in 1.1 (`TextToSpeechModel` replaced the OpenAI-specific `SpeechModel`), and since 2.0.2 speech, transcription and image calls emit observations with operation names such as `text_to_speech`, `transcription` and `image`.

### Example

```java title="DamageReportService.java"
public enum Severity { NONE, MINOR, MAJOR, DESTROYED }

public record DamageReport(Severity severity, String description, boolean packagingTorn) {}

@Service
public class DamageReportService {

    private final ChatClient chatClient;
    private final TranscriptionModel transcriptionModel;

    public DamageReportService(ChatClient.Builder builder, TranscriptionModel transcriptionModel) {
        this.chatClient = builder
            .defaultSystem("You assess parcel damage from customer photos for a courier company.")
            .build();
        this.transcriptionModel = transcriptionModel;
    }

    public DamageReport fromPhoto(MultipartFile photo) throws IOException {
        if (!Set.of("image/jpeg", "image/png").contains(photo.getContentType()) || photo.getSize() > 5_000_000) {
            throw new IllegalArgumentException("JPEG or PNG up to 5 MB");
        }
        Resource image = new ByteArrayResource(photo.getBytes());
        return chatClient.prompt()
            .user(u -> u.text("Assess the damage in this photo.")
                .media(MimeTypeUtils.parseMimeType(photo.getContentType()), image))
            .call()
            .entity(DamageReport.class);
    }

    public String fromVoiceNote(Resource audio) {
        return transcriptionModel.transcribe(audio);
    }
}
```

Generating an image and speech:

```java title="MediaGeneration.java"
ImageResponse image = imageModel.call(new ImagePrompt("A friendly cartoon courier van, flat style",
        OpenAiImageOptions.builder().width(1024).height(1024).n(1).build()));
String url = image.getResult().getOutput().getUrl();

byte[] mp3 = textToSpeechModel.call("Your parcel will arrive tomorrow between 9 and 12.");
```

### Real-life scenario

A courier's claims form asked customers to describe damage in words, and descriptions were vague. The new flow accepted a photo, asked a vision model for a `DamageReport` record, and pre-filled the claim for the customer to confirm. Voice notes from drivers went through transcription first, so the transcript was stored with the claim and could be redacted. Claims handlers reported less back-and-forth, and the team capped image size because full-resolution phone photos were costing many input tokens each.

### Pitfalls

- **Unchecked uploads**: validate type and size; images are expensive in tokens and can carry text that acts as prompt injection.
- **Assuming every model sees images**: check the provider's model; a text-only model ignores or rejects media.
- **Huge images**: downscale before sending; most providers resize anyway but still charge for what you upload.
- **Model ids in code**: image and audio model names change often; keep them in properties such as `spring.ai.openai.image.model`.
- **Treating a vision answer as fact**: a model's damage assessment is a suggestion for a person to confirm, not a final decision.
