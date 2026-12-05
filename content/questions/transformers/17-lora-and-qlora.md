---
id: transformers-lora-and-qlora
title: How does LoRA make fine-tuning a 7B model affordable, and what do rank, alpha and target modules control?
followUps:
  - q: Why is LoRA's `B` matrix initialised to zero?
    a: >-
      So `B·A = 0` at the start and the adapted model is exactly the pretrained model; training begins from a
      known-good point and the update grows only as the data demands. `A` gets a random initialisation so gradients can
      flow into `B`.
  - q: Should you merge the adapter into the base model or keep it separate?
    a: >-
      Merge with `merge_and_unload()` for a single-task deployment: no extra latency and the simplest serving. Keep it
      separate when one base model serves many tasks or customers, since engines like vLLM can serve many LoRA adapters
      on one base and small adapters are easy to version and roll back.
  - q: Does a higher rank always give better results?
    a: >-
      No. Gains often flatten somewhere between 8 and 64, and a higher rank adds overfitting risk on small datasets.
      Adapting all linear layers usually matters more than raising the rank on the attention projections alone. With a
      fixed alpha, raising `r` also lowers the `alpha / r` scale, which variants like rsLoRA adjust for.
difficulty: hard
tags: [fine-tuning, memory, senior]
order: 17
answer: >-
  LoRA freezes the pretrained weights and learns a low-rank update for selected layers: instead of changing a `d × k`
  matrix `W`, it trains two thin matrices `B` (`d × r`) and `A` (`r × k`) and uses `W + (alpha / r) · B·A`. With rank 8
  on a 4096 × 4096 projection that's 65,536 trainable numbers instead of 16.8 million, so gradients and optimiser state
  shrink by orders of magnitude and the adapter file is megabytes, not gigabytes. Rank sets the capacity of the update,
  alpha scales how strongly it is applied, and target modules choose which layers get adapters, usually the attention
  projections or, for best quality, all linear layers. QLoRA goes further by storing the frozen base in 4-bit NF4 and
  training 16-bit LoRA adapters on top, which lets a 7B model fine-tune on a single consumer GPU.
---

### Why it works

The LoRA paper's hypothesis is that the weight change needed to adapt a pretrained model has low "intrinsic rank", so a thin `B·A` captures most of it. `B` starts at zero, so training begins from the unchanged base model. After training you can merge, `W' = W + (alpha / r)·B·A`, and inference costs exactly what the base model cost.

### The memory maths

```text title="Where the savings come from"
Full fine-tuning with Adam in mixed precision ≈ 16 bytes per parameter
  (16-bit weights 2 + gradients 2 + fp32 master weights 4 + two Adam moments 8)
  7B × 16 bytes ≈ 112 GB before activations

LoRA: frozen 16-bit base ≈ 14 GB, no gradients or optimiser state for it
QLoRA: frozen 4-bit base ≈ 4 GB, plus small 16-bit adapters

LoRA parameters per adapted matrix = r × (d + k)
  d = k = 4096, r = 8  →  8 × 8192 = 65,536   (full matrix: 16,777,216, so about 0.4%)
```

### The knobs

| Setting | What it controls | Common values |
| --- | --- | --- |
| `r` | capacity of the update | 8–64 |
| `lora_alpha` | scale of the update (`alpha / r`) | equal to `r` or `2r` |
| `target_modules` | which layers get adapters | `["q_proj", "v_proj"]` (original paper's choice), `"all-linear"` (QLoRA style) |
| `lora_dropout` | regularisation on the adapter input | 0.05–0.1 |
| learning rate | higher than full fine-tuning | about 1e-4 to 2e-4 |

Module names differ by architecture (`q_proj` in Llama, `query` in BERT, `c_attn` in GPT-2), which is why `"all-linear"` is convenient.

### QLoRA in code

```python title="QLoRA with transformers, bitsandbytes and peft"
import torch
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, BitsAndBytesConfig

bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_use_double_quant=True,
    bnb_4bit_compute_dtype=torch.bfloat16,
)
model = AutoModelForCausalLM.from_pretrained(
    "meta-llama/Llama-3.1-8B",
    quantization_config=bnb_config,
    dtype=torch.bfloat16,
)
model = prepare_model_for_kbit_training(model)

lora_config = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules="all-linear",
    task_type="CAUSAL_LM",
)
model = get_peft_model(model, lora_config)
model.print_trainable_parameters()
```

Train it with `Trainer` or TRL's `SFTTrainer`, then `model.save_pretrained("adapter")` writes only the adapter weights. To ship a single model, reload the base in 16-bit, load the adapter with `PeftModel.from_pretrained` and call `merge_and_unload()`, which returns a new model rather than changing it in place.

### What QLoRA adds

- **NF4**, a 4-bit data type designed for normally distributed weights.
- **Double quantisation**, which quantises the quantisation constants too, saving about 0.4 bits per parameter.
- **Paged optimisers**, which page optimiser state to CPU memory to survive memory spikes.

The QLoRA paper fine-tuned a 65B model on a single 48 GB GPU this way.

### Pitfalls

- LoRA is great for format, style and narrow skills; it learns large amounts of new knowledge less well than full fine-tuning (and forgets less).
- A loss computed on prompt tokens, or a chat template that differs from serving, quietly ruins results.
- An adapter trained on a 4-bit base and merged into a 16-bit base sees slightly different weights; evaluate the merged model, not just the training run.
