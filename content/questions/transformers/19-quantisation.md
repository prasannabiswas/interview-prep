---
id: transformers-quantisation
title: You need to run a 13B model on a single 24 GB GPU. How would you use quantisation, and what do you give up?
followUps:
  - q: Why can quantisation make decoding faster, not just smaller?
    a: >-
      Decoding is memory-bandwidth bound, and each step reads every weight. With 4-bit weights that is about a quarter
      of the bytes per token compared with 16-bit, so good fused kernels turn it directly into more tokens per second at
      small batch sizes. Naive dequantisation can eat the gain.
  - q: What's the difference between weight-only and weight-plus-activation quantisation?
    a: >-
      Weight-only methods (GPTQ, AWQ, NF4) store weights in low precision and dequantise them for 16-bit matrix
      multiplies, saving memory and bandwidth. Weight-plus-activation methods (INT8 with SmoothQuant, FP8) run the
      multiplies themselves in low precision, which also speeds up compute-bound prefill and large batches, but
      activation outliers make accuracy harder to keep.
  - q: Is a 4-bit 30B-class model better than a 16-bit 8B model using similar memory?
    a: >-
      Usually the larger 4-bit model: studies of k-bit inference scaling found 4-bit gives about the best accuracy for a
      fixed memory budget. Still benchmark on your task, since maths and code are more sensitive to quantisation and the
      bigger model is slower per token.
difficulty: medium
tags: [performance, memory]
order: 19
answer: >-
  At 16-bit a 13B model needs about 26 GB for weights alone, so it doesn't fit; 8-bit halves that to about 13 GB and
  4-bit brings it to roughly 7–8 GB, leaving room for the KV cache and activations. For a quick start I'd load it with
  `BitsAndBytesConfig(load_in_4bit=True)` using NF4, which quantises on the fly with no calibration; for production
  serving I'd prefer a pre-quantised AWQ or GPTQ checkpoint, because they are calibrated on sample data and have fast
  kernels in engines like vLLM. What you give up is some accuracy: usually negligible at 8-bit, small but real at
  4-bit, with bigger drops on maths, code and long reasoning, and in smaller models. I'd check that on my own
  evaluation set rather than trust perplexity alone.
---

### The memory maths

| Precision | Bytes per parameter | 7B | 13B | 70B |
| --- | --- | --- | --- | --- |
| FP32 | 4 | 28 GB | 52 GB | 280 GB |
| FP16 / BF16 | 2 | 14 GB | 26 GB | 140 GB |
| INT8 / FP8 | 1 | 7 GB | 13 GB | 70 GB |
| 4-bit | 0.5 | 3.5 GB | 6.5 GB | 35 GB |

Add the KV cache, activations, the quantisation scales and any layers kept in 16-bit (embeddings and the LM head are often left unquantised).

### The main methods

| Method | Idea | Calibration data | Typical use |
| --- | --- | --- | --- |
| bitsandbytes LLM.int8() | 8-bit weights, with outlier features kept in 16-bit | none | loading big models for inference |
| bitsandbytes NF4 | 4-bit "normal float" with block-wise scales | none | QLoRA training, quick inference |
| GPTQ | quantise layer by layer, using second-order information to compensate rounding error | small sample set | 3–4-bit serving |
| AWQ | protect the roughly 1% of salient weight channels, found from activation sizes, by rescaling | small sample set | 4-bit serving with fast kernels |
| GGUF (llama.cpp) | family of k-quant formats | optional | CPU, Mac and local apps |
| FP8 | 8-bit floating point weights and activations | light | Hopper-class GPUs in production |

### Loading in 4-bit with Transformers

```python title="NF4 quantisation at load time"
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig

model_id = "meta-llama/Llama-2-13b-chat-hf"
quant_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.bfloat16,
)
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, quantization_config=quant_config, device_map="auto")
print(f"{model.get_memory_footprint() / 1e9:.1f} GB")
```

A checkpoint that was already quantised (GPTQ, AWQ or a saved bitsandbytes model) loads with a plain `from_pretrained`, because the quantisation settings travel in its config.

### What you give up

- **Accuracy.** 8-bit is close to lossless for most models; 4-bit costs a little; 3-bit and below degrade quickly. Smaller models and maths, code and long-chain reasoning suffer first.
- **Speed, sometimes.** bitsandbytes 4-bit saves memory but can be slower than 16-bit at larger batches because of dequantisation. Kernels built for GPTQ and AWQ are usually faster at small batch, since decoding is bandwidth-bound.
- **Trainability.** You can't update quantised weights directly; you train adapters on top (QLoRA).

### Pitfalls

- Quantising weights doesn't shrink the KV cache; long contexts may still run out of memory.
- Perplexity can barely move while task accuracy drops; evaluate on your own tasks.
- Calibrating GPTQ or AWQ on data unlike your traffic (English web text for a code model) hurts quality.
