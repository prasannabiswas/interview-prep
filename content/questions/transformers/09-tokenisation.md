---
id: transformers-tokenisation
title: Why do LLMs split text into subword tokens, and how do BPE, WordPiece and SentencePiece differ?
followUps:
  - q: Why can the same prompt cost far more in Hindi than in English?
    a: >-
      Tokenizer vocabularies are learned mostly from English-heavy data, so Hindi words split into many more pieces,
      sometimes single bytes. More tokens means a higher per-token price, more latency and less usable context. Newer
      tokenizers with larger vocabularies, such as Llama 3's 128K, narrow the gap.
  - q: You add domain terms as new tokens. What else do you have to do?
    a: >-
      Call `model.resize_token_embeddings(len(tokenizer))` so the embedding matrix has rows for the new IDs, then
      fine-tune, because those rows start untrained. Often it's better not to add tokens at all, since subword pieces
      already cover the terms.
  - q: Why do LLMs struggle to count the letters in a word?
    a: >-
      The model receives token IDs such as "straw" + "berry", not characters, so letter-level facts have to be
      memorised rather than read. It is a tokenisation artefact more than a reasoning limit.
difficulty: easy
tags: [llm, algorithms]
order: 9
answer: >-
  Word-level vocabularies explode in size and still meet unknown words, while character-level input makes sequences
  very long. Subwords sit in between: common words stay whole and rare ones split into reusable pieces, so the model
  never sees an unknown token. BPE starts from characters or bytes and repeatedly merges the most frequent adjacent
  pair (GPT-2, Llama 3); WordPiece is similar but picks the merge that most improves the likelihood of the training
  data and marks continuation pieces with `##` (BERT). SentencePiece is a library that works on raw text, treats the
  space as a normal symbol written `▁`, and can train BPE or Unigram models (T5, Llama 2). It matters in practice
  because you pay for tokens, and hit context limits in tokens, not words.
---

### Why subwords

| Approach | Vocabulary | Sequence length | Unknown words |
| --- | --- | --- | --- |
| Word-level | huge (every inflection, name, typo) | short | common, mapped to `[UNK]` |
| Character-level | tiny | very long, so attention gets expensive | none |
| Subword | 30K–250K | moderate | none with byte fallback |

### The algorithms

| | BPE | WordPiece | Unigram |
| --- | --- | --- | --- |
| Builds the vocabulary by | merging the most frequent pair | merging the pair that most raises likelihood | starting large and pruning tokens that matter least |
| Marks word boundaries with | the space folded into the token (`Ġ` in GPT-2's byte-level BPE) | `##` on continuation pieces | `▁` on word-start pieces |
| Used by | GPT-2/3/4, RoBERTa, Llama 3 | BERT, DistilBERT | T5, ALBERT, XLNet |

**SentencePiece** is a tokenizer library, not a separate algorithm: it trains BPE or Unigram directly on raw text, which suits languages without spaces. Llama 1 and 2 used SentencePiece BPE with a 32K vocabulary; Llama 3 moved to a 128K byte-level BPE vocabulary. **Byte-level BPE** starts from the 256 possible bytes, so any string, emoji or binary junk can be encoded.

### Seeing it in code

```python title="Inspecting how two tokenizers split the same text"
from transformers import AutoTokenizer

bert = AutoTokenizer.from_pretrained("google-bert/bert-base-uncased")
gpt2 = AutoTokenizer.from_pretrained("openai-community/gpt2")

text = "Tokenisation affects pricing in Kolkata."
for name, tok in [("bert", bert), ("gpt2", gpt2)]:
    ids = tok(text)["input_ids"]
    print(name, len(ids), tok.convert_ids_to_tokens(ids))
```

BERT's count includes `[CLS]` and `[SEP]`; GPT-2 adds no special tokens here. The two counts differ, which is exactly why you count with the model's own tokenizer.

### Token counts and cost

- For English, a common rule of thumb is about 4 characters or about ¾ of a word per token.
- Code, numbers, URLs and non-Latin scripts often need several times more tokens per word.
- Chat templates add special tokens and role markers to every message.
- Pricing, rate limits, latency and context windows are all measured in tokens, so a tokenizer that splits your domain text badly costs real money.

### Pitfalls

- Never pair a tokenizer with a different model: the same ID means different things.
- Numbers split unpredictably ("2024" can be one token or several), which hurts arithmetic.
- Leading spaces matter for byte-level BPE: `"hello"` and `" hello"` are different tokens.
- Use the fast (Rust) tokenizers when you need character offsets, for example to map NER predictions back to text.
