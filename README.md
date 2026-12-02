# VirtualCellAtHome

**Distributed volunteer GPU compute for open-science single-cell perturbation prediction.**

VirtualCellAtHome (`@advancedsuperintelligence`) coordinates volunteer GPUs (`16+ GB bf16`) to run open-weight virtual cell foundation models (CellGemma) over unmeasured drug, CRISPR, and combinatorial perturbations — producing a **3/3 blind-consensus**, **CC0-1.0 public-domain** virtual perturbation atlas.

> **Epistemic & Safety Notice:** All predictions published by VirtualCellAtHome are **In Silico Research Predictions Only — Not Medical Advice**. Never use computational perturbation predictions for clinical or personal medical decisions.

## Core Architecture

- **Cloudflare Workers + D1 + R2 Control Plane (`worker/`)**: Edge API (`cpu_ms = 50`), bounded hourly cron lease-reaper, `caches.default` caching, and 6 dark-lab web pages with Cross-Arena Switcher (`OpenBounds` ↔ `VirtualCellAtHome`).
- **Blind-Until-3/3 Quorum (`worker/src/consensus.ts`)**: Single (`blind_1`) and double (`blind_2`) submissions are strictly hidden from public APIs (`HTTP 403`) until 3 distinct volunteer handles independently agree above the Rank-Biased Overlap (`RBO`, `p=0.95`, default `MIN_RBO = 0.65`) and sign-consistency thresholds.
- **Zero-Server-Compute `< 1 ms` Browser Decoder (`worker/src/decoder.ts` & `/assets/decoder.js`)**: Pure JS/TS implementation of CellGemma's `ExpressionDecoder` MLP (`BatchNorm1d` → `Linear/ReLU` → `Linear(d,1)` → positive-preserving ELU-like activation) plus compact signed-`int16` Stage-1 unpacker.
- **10-Dataset Wet-Lab Exclusion Index**: Prevents wasting volunteer GPU hours recomputing drug/CRISPR pairs already measured in published wet-lab atlases (Tahoe-100M, Replogle K562/RPE1, Norman 2019, Adamson 2016, Dixit 2016, sci-Plex3, Joung 2023, Nadig 2025, Frangieh 2021).
- **Agent-Native Discovery**: Built-in `/llms.txt`, `/openapi.json`, `/api/health`, and Streamable HTTP MCP (`2025-03-26`) at `POST /mcp`.

## Frontier Campaigns

1. **`fda-repurposing-tahoe`** — Unmeasured FDA-approved small molecules on Tahoe cancer cell lines.
2. **`dual-crispr-k562`** — Combinatorial dual-gene CRISPRi perturbations in K562 leukemia cells.
3. **`open-biologist-bounties`** — Community-nominated perturbation panels screened against the wet-lab exclusion index.

## Local Development (`worker/`)

```bash
cd worker
npm install
npx tsc --noEmit
npm test
npx wrangler dev
```

## Dual Licensing

- **Code (`LICENSE-CODE`)**: Zero-Clause BSD (`0BSD`) — Copyright (c) 2026 VirtualCellAtHome (`@advancedsuperintelligence`).
- **Data (`LICENSE-DATA`)**: Creative Commons `CC0-1.0` Universal Public Domain Dedication. All consensus perturbation predictions, Stage-1 receipts, exclusion indices, and bounty catalogs are dedicated to the public domain.
