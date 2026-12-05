| Topic | One-line answer |
| --- | --- |
| Why transformers beat RNNs | Self-attention links any two tokens in one step and trains the whole sequence in parallel, which made huge-scale pretraining practical. |
| Self-attention | `Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V`: queries match keys, and each output is a weighted mix of value vectors. |
| Why `√d_k` | Dot products over `d_k` dims have variance `d_k`; scaling brings it to ~1 so softmax doesn't saturate and kill gradients. |
| Multi-head attention | `h` smaller heads (`d_model / h` each) learn different relationships in parallel, at about the cost of one full-width head. |
| Positional information | Attention is order-blind: sinusoidal or learned positions, RoPE (rotates Q and K, relative, extend with YaRN) or ALiBi (distance penalty). |
| Encoder-only | Bidirectional, masked LM (BERT, RoBERTa, DeBERTa): classification, NER, embeddings. |
| Decoder-only | Causal, next-token prediction (GPT, Llama, Mistral, Qwen): generation, chat, few-shot. |
| Encoder-decoder | Bidirectional encoder plus decoder with cross-attention (T5, BART, Whisper): translation, summarisation, speech-to-text. |
| Padding mask | `attention_mask` 1 = real, 0 = pad; left-pad decoder-only batches for `generate` so each row ends with a real token. |
| Causal mask | Upper-triangular `-inf` so a token can't see the future; enables parallel teacher-forced training. |
| Transformer block | Attention + FFN, each in a residual connection with a norm; pre-LN (modern) trains more stably than post-LN. |
| FFN | Per-token MLP, inner size ~4·`d_model` (SwiGLU in Llama), about two thirds of block parameters. |
| Tokenisation | Subwords avoid unknown words: BPE (GPT, Llama 3), WordPiece (BERT), SentencePiece/Unigram (T5); you pay per token, ~4 English chars each. |
| Masked vs causal LM | BERT recovers ~15% masked tokens using both sides; GPT predicts every next token from the left, which scales and generates. |
| SFT, RLHF, DPO | SFT teaches instruction following; RLHF trains a reward model and optimises with PPO; DPO learns from preference pairs directly. |
| Long context | `n × n` scores make attention quadratic; FlashAttention is exact with linear memory, sliding windows cut cost to `O(n·w)` but need training. |
| KV cache | Stores past keys and values per layer so each step computes only the new token; grows linearly with tokens and batch, shrunk by GQA. |
| Decode is bandwidth-bound | Every step reads all weights and the cache for one token per sequence; batching amortises the reads. |
| Decoding strategies | Greedy and beam for grounded tasks; temperature + top-p (~0.9) for open-ended text; always set `max_new_tokens`. |
| `pipeline` vs Auto classes | `pipeline` for quick standard tasks; `AutoTokenizer` + `AutoModelFor…` for batching, logits, training and control. |
| Transformers v5 notes | PyTorch-only; use `dtype="auto"` (was `torch_dtype`); `Trainer` takes `processing_class=tokenizer`. |
| Fine-tune vs feature extraction | Frozen embeddings + logistic regression as baseline; full fine-tuning with `Trainer` when you have ~1k+ good labels. |
| LoRA and QLoRA | Freeze `W`, train `B·A` of rank `r` scaled by `alpha / r` (`r × (d + k)` params); QLoRA adds a 4-bit NF4 frozen base. |
| LoRA vs prompt vs RAG | Prompt first; RAG for private or changing knowledge; LoRA for format, tone, narrow skills or shorter prompts. |
| Quantisation | FP16 2 bytes, INT8 1, 4-bit 0.5 per parameter; bitsandbytes needs no calibration, GPTQ/AWQ are calibrated for serving. |
| Sentence embeddings | Use contrastively trained sentence-transformers, not mean-pooled BERT; bi-encoder to retrieve, cross-encoder to rerank. |
| Evaluation | Perplexity = `exp(mean NLL)`, same tokenizer only; use task metrics, groundedness checks and human review. |
| Serving | vLLM or SGLang: continuous batching, PagedAttention, prefix caching; watch TTFT, TPOT and throughput. |
| Mixture of Experts | Router sends each token to top-k expert FFNs: Mixtral 8x7B = 46.7B total, 12.9B active per token. |
