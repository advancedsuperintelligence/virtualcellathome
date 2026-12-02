# VirtualCellAtHome — Volunteer GPU Client

Run Google's official `google/cellgemma-e4b` (`bf16`, `sdpa`, `T=0.7`, `max_new_tokens=8192`) on your own CUDA GPU (`>= 16 GB` VRAM) to contribute blind-consensus single-cell perturbation predictions to **VirtualCellAtHome**.

- **100% mathematically lossless sign-token speculative decoding** (exploits CellGemma's alternating `+GENE -GENE` syntax with Gemma 4 sliding-window cache rollback).
- **Minimal lossless Stage-1 packing**: signed `int16` gene-vocabulary indices (`+(idx+1)` up, `-(idx+1)` down), gzip + base64 (`~8 KB` per full 4,096-gene task).
- **Zero private telemetry**: only submits packed Stage-1 predictions, GPU model name, and your chosen public volunteer `--handle`.

## Hardware Requirements

- NVIDIA CUDA GPU with **>= 16 GB VRAM** (e.g., RTX 4060 Ti 16GB, RTX 4080, RTX 4090, RTX 5080/5090, A4000/A5000/L4/A100).
- ~18 GB free disk space for the HuggingFace `google/cellgemma-e4b` model cache.
- Python 3.10+ (3.11 recommended).

## 1-Command Setup

### Linux / WSL2
```bash
python3 -m venv .venv && source .venv/bin/activate && pip install --upgrade pip && pip install torch --index-url https://download.pytorch.org/whl/cu126 && pip install -r requirements.txt
```

### Windows (PowerShell)
```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1; python -m pip install --upgrade pip; pip install torch --index-url https://download.pytorch.org/whl/cu126; pip install -r requirements.txt
```

## Run the Volunteer Worker

```bash
python virtualcell_worker.py \
  --api-url https://virtualcellathome.advancedsuperintelligence.workers.dev \
  --handle your_public_handle \
  --batch-size 4
```

### Common Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--api-url` | `https://virtualcellathome.advancedsuperintelligence.workers.dev` | Control-plane API base URL |
| `--handle` | `anonymous` | Public volunteer handle for leaderboard credit |
| `--batch-size` | `4` | Concurrent tasks per GPU batch (use `2` on 16 GB GPUs, `4` on 24 GB GPUs) |
| `--max-batches` | `0` | Stop after `N` batches (`0` = run until `Ctrl-C`) |
| `--no-spec` | `false` | Disable lossless sign-token speculative decoding and use standard `model.generate()` |
| `--temperature` | `0.7` | Sampling temperature (official CellGemma default: `0.7`) |
| `--max-new-tokens` | `8192` | Maximum generated Stage-1 tokens per task |
| `--poll-interval` | `15` | Seconds to sleep when the task queue is empty |

Press `Ctrl-C` once to finish and submit the current in-flight batch cleanly before exiting.

---

Maintained by `@advancedsuperintelligence` · Code licensed under `0BSD`.
