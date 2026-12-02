#!/usr/bin/env python3
"""VirtualCellAtHome Volunteer GPU Worker Client.

Runs Google's official `google/cellgemma-e4b` (`bf16`, `sdpa`, `T=0.7`,
`max_new_tokens=8192`) with 100% mathematically lossless sign-token speculative
decoding and minimal gzip+int16 Stage-1 packing (~8 KB per 4,096-gene task).

Loop:
  POST /api/lease -> local batched GPU inference -> POST /api/submit

Maintained by @advancedsuperintelligence.
License: 0BSD (code).
"""

from __future__ import annotations

import argparse
import base64
import gzip
import hashlib
import json
import os
import signal
import struct
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn.functional as F
from huggingface_hub import hf_hub_download
from transformers import AutoModelForCausalLM, AutoTokenizer

CLIENT_VERSION = "1.0"
USER_AGENT = f"VirtualCellAtHome-Worker/{CLIENT_VERSION}"
DEFAULT_API_URL = "https://virtualcellathome.advancedsuperintelligence.workers.dev"
DEFAULT_MODEL_ID = "google/cellgemma-e4b"

PREAMBLE = (
    "Examine how the single-cell sample, captured in 'Source:', responds "
    "transcriptionally to the perturbation under the stated experimental "
    "conditions. You are given the dataset-wide average prediction in 'Mean "
    "Global prediction:' and you need to predict the residual from that mean "
    "to the true final expression."
)

# Canonical SMILES fallback for common FDA-approved drugs & aliases (matches worker/src/validation.ts)
COMMON_FDA_SMILES: dict[str, str] = {
    "panobinostat": "CC1=C(C2=CC=CC=C2N1)CCNCC3=CC=C(C=C3)C=CC(=O)NO",
    "lbh589": "CC1=C(C2=CC=CC=C2N1)CCNCC3=CC=C(C=C3)C=CC(=O)NO",
    "trametinib": "CC1=C2C(=C(N(C1=O)C)NC3=C(C=C(C=C3)I)F)C(=O)N(C(=O)N2C4=CC=CC(=C4)NC(=O)C)C5CC5",
    "metformin": "CN(C)C(=N)NC(=N)N",
    "sirolimus": "CC1CCC2CC(C(=CC=CC=CC(CC(C(=O)C(C(C(=CC(C(=O)CC(OC(=O)C3CCCCN3C(=O)C(=O)C1(O2)O)C(C)CC4CCC(C(C4)OC)O)C)C)O)OC)C)C)C)OC",
    "rapamycin": "CC1CCC2CC(C(=CC=CC=CC(CC(C(=O)C(C(C(=CC(C(=O)CC(OC(=O)C3CCCCN3C(=O)C(=O)C1(O2)O)C(C)CC4CCC(C(C4)OC)O)C)C)O)OC)C)C)C)OC",
    "disulfiram": "CCN(CC)C(=S)SSC(=S)N(CC)CC",
    "niclosamide": "O=[N+]([O-])c1ccc(NC(=O)c2cc(Cl)ccc2O)c(Cl)c1",
    "vorinostat": "O=C(CCCCCCC(=O)Nc1ccccc1)NO",
    "saha": "O=C(CCCCCCC(=O)Nc1ccccc1)NO",
    "venetoclax": "CC1(C)CCC(CN2CCN(c3ccc(C(=O)NS(=O)(=O)c4ccc(NCC5CCOCC5)c([N+](=O)[O-])c4)c(Oc4cnc5[nH]ccc5c4)c3)CC2)=C(c2ccc(Cl)cc2)C1",
    "abt-199": "CC1(C)CCC(CN2CCN(c3ccc(C(=O)NS(=O)(=O)c4ccc(NCC5CCOCC5)c([N+](=O)[O-])c4)c(Oc4cnc5[nH]ccc5c4)c3)CC2)=C(c2ccc(Cl)cc2)C1",
    "osimertinib": "COc1cc(N(C)CCN(C)C)c(NC(=O)C=C)cc1Nc1nccc(-c2cn(C)c3ccccc23)n1",
    "ruxolitinib": "N#CC[C@H](C1CCCC1)n1cc(-c2ncnc3[nH]ccc23)cn1",
    "celecoxib": "Cc1ccc(-c2cc(C(F)(F)F)nn2-c2ccc(S(N)(=O)=O)cc2)cc1",
    "atorvastatin": "CC(C)c1c(C(=O)Nc2ccccc2)c(-c2ccccc2)c(-c2ccc(F)cc2)n1CC[C@@H](O)C[C@@H](O)CC(=O)O",
    "valproic acid": "CCCC(CCC)C(=O)O",
    "valproate": "CCCC(CCC)C(=O)O",
    "sotorasib": "C=CC(=O)N1CCN(c2nc(=O)n(-c3c(C)ccnc3C(C)C)c3nc(-c4c(O)cccc4F)c(F)cc23)[C@H](C)C1",
    "amg 510": "C=CC(=O)N1CCN(c2nc(=O)n(-c3c(C)ccnc3C(C)C)c3nc(-c4c(O)cccc4F)c(F)cc23)[C@H](C)C1",
    "bortezomib": "B(C(CC(C)C)NC(=O)C(CC1=CC=CC=C1)NC(=O)C2=NC=CN=C2)(O)O",
    "olaparib": "C1CC1C(=O)N2CCN(CC2)C(=O)C3=C(C=CC(=C3)CC4=NNC(=O)C5=CC=CC=C54)F",
    "imatinib": "CC1=C(C=C(C=C1)NC(=O)C2=CC=C(C=C2)CN3CCN(CC3)C)NC4=NC=CC(=N4)C5=CN=CC=C5",
    "erlotinib": "COCCOC1=C(C=C2C(=C1)C(=NC=N2)NC3=CC=CC(=C3)C#C)OCCOC",
    "gefitinib": "COC1=C(C=C2C(=C1)N=CN=C2NC3=CC(=C(C=C3)F)Cl)OCCCN4CCOCC4",
    "tamoxifen": "CCC(=C(C1=CC=CC=C1)C2=CC=C(C=C2)OCCN(C)C)C3=CC=CC=C3",
    "aspirin": "CC(=O)OC1=CC=CC=C1C(=O)O",
    "acetylsalicylic acid": "CC(=O)OC1=CC=CC=C1C(=O)O",
}

DATASET_DEFAULT_CONTEXTS: dict[str, str] = {
    "tahoe": "A549",
    "k562": "K562",
    "rpe1": "RPE1",
    "hepg2": "HepG2",
    "jurkat": "Jurkat",
}


class MissingSmilesError(ValueError):
    """Raised when a drug perturbation lacks SMILES and is not in COMMON_FDA_SMILES."""


def lookup_fda_smiles(name: str) -> str:
    """Case-insensitive lookup in COMMON_FDA_SMILES fallback table."""
    return COMMON_FDA_SMILES.get(name.strip().lower(), "")


# ---------------------------------------------------------------------------
# Stage-1 parsing & minimal lossless packing (signed int16 + gzip + base64)
# ---------------------------------------------------------------------------

def parse_genes(text: str, gene_to_idx: dict[str, int]) -> tuple[list[str], list[str], int]:
    """Parse `+GENE` / `-GENE` ranked output against a dataset's gene vocabulary."""
    tokens = text.split()
    up: list[str] = []
    down: list[str] = []
    for tok in tokens:
        if len(tok) < 2:
            continue
        sign = tok[0]
        gene = tok[1:].upper()
        if sign == "+" and gene in gene_to_idx:
            up.append(gene)
        elif sign == "-" and gene in gene_to_idx:
            down.append(gene)
    invalid = len(tokens) - len(up) - len(down)
    return up, down, invalid


def pack_minimal_stage1(
    up: list[str],
    down: list[str],
    gene_to_idx: dict[str, int],
) -> bytes:
    """Lossless minimal Stage-1 encoding: signed int16 gene indices, gzipped.

    Up-regulated genes are encoded as `+(idx + 1)` and down-regulated genes as
    `-(idx + 1)` in little-endian signed 16-bit integers, preserving exact rank
    order within each polarity.
    """
    vals = [gene_to_idx[g] + 1 for g in up] + [-(gene_to_idx[g] + 1) for g in down]
    raw = struct.pack(f"<{len(vals)}h", *vals) if vals else b""
    return gzip.compress(raw, compresslevel=9)


def pack_stage1_b64(
    up: list[str],
    down: list[str],
    gene_to_idx: dict[str, int],
) -> tuple[str, int]:
    """Pack Stage-1 up/down gene lists into base64-encoded gzipped int16 bytes."""
    gz = pack_minimal_stage1(up, down, gene_to_idx)
    return base64.b64encode(gz).decode("ascii"), len(gz)


def unpack_stage1_b64(b64_payload: str, genes: list[str]) -> tuple[list[str], list[str]]:
    """Exact lossless inverse of `pack_stage1_b64`."""
    gz = base64.b64decode(b64_payload.encode("ascii"))
    raw = gzip.decompress(gz)
    if not raw:
        return [], []
    if len(raw) % 2 != 0:
        raise ValueError(f"Corrupt Stage-1 payload: odd byte length {len(raw)}")
    n = len(raw) // 2
    vals = struct.unpack(f"<{n}h", raw)
    up: list[str] = []
    down: list[str] = []
    n_genes = len(genes)
    for v in vals:
        if v > 0:
            idx = v - 1
            if idx >= n_genes:
                raise IndexError(f"Gene index {idx} out of range (vocab size {n_genes})")
            up.append(genes[idx])
        elif v < 0:
            idx = -v - 1
            if idx >= n_genes:
                raise IndexError(f"Gene index {idx} out of range (vocab size {n_genes})")
            down.append(genes[idx])
        else:
            raise ValueError("Invalid 0 value in signed int16 Stage-1 payload")
    return up, down


# ---------------------------------------------------------------------------
# Prompt construction & HF metadata cache
# ---------------------------------------------------------------------------

def top_genes(vec: np.ndarray, genes: list[str], k: int = 1000) -> str:
    ranked = [genes[i] for i in np.argsort(vec)[::-1] if vec[i] > 0]
    return " ".join(ranked[:k])


def build_prompt(
    perturbation_text: str,
    genes: list[str],
    ctrl_expr: np.ndarray,
    baseline: np.ndarray,
) -> str:
    return (
        f"{PREAMBLE}\n\n{perturbation_text}\n\n"
        f"Source: {top_genes(ctrl_expr, genes)}\n\n"
        f"Mean Global prediction: {top_genes(baseline, genes)}\n"
        "Target: "
    )


def wrap_gemma4_turn(prompt: str) -> str:
    return f"<bos><|turn>user\n{prompt}<turn|>\n<|turn>model\n"


class DatasetAssetCache:
    """Lazy CPU-only loader for CellGemma controls, mean deltas, and KG sentences."""

    def __init__(self, model_id: str = DEFAULT_MODEL_ID):
        self.model_id = model_id
        self._controls_all: dict[str, Any] | None = None
        self._kg_sentences: dict[str, str] | None = None
        self._mean_deltas: dict[str, dict[str, float]] = {}
        self._cell_cache: dict[tuple[str, int], tuple[list[str], dict[str, int], np.ndarray, np.ndarray]] = {}

    def _load_hf_json(self, filename: str) -> Any:
        try:
            path = hf_hub_download(self.model_id, filename, local_files_only=True)
        except Exception:
            path = hf_hub_download(self.model_id, filename, local_files_only=False)
        with open(path, encoding="utf-8") as f:
            return json.load(f)

    @property
    def controls_all(self) -> dict[str, Any]:
        if self._controls_all is None:
            self._controls_all = self._load_hf_json("controls_sample.json")
        return self._controls_all

    @property
    def kg_sentences(self) -> dict[str, str]:
        if self._kg_sentences is None:
            try:
                raw = self._load_hf_json("kg_sentences.json")
                self._kg_sentences = {k.upper(): v.strip() for k, v in raw.items()}
            except Exception as exc:
                print(f"[warn] Could not load kg_sentences.json ({exc}); falling back to raw gene symbols.", flush=True)
                self._kg_sentences = {}
        return self._kg_sentences

    def get_supported_contexts(self) -> list[str]:
        """Derive supported cell contexts from loaded controls_sample.json (fallback: ['A549', 'K562'])."""
        contexts: list[str] = []
        seen: set[str] = set()

        def _add(ctx: str) -> None:
            c = ctx.strip()
            if c and c.lower() not in seen:
                seen.add(c.lower())
                contexts.append(c)

        try:
            controls = self.controls_all
            if isinstance(controls, dict):
                for ds_key, ds_obj in controls.items():
                    found_explicit = False
                    if isinstance(ds_obj, dict):
                        for cell in ds_obj.get("cells") or []:
                            if isinstance(cell, dict):
                                raw_ctx = cell.get("cell_context") or cell.get("cell_line") or cell.get("cell_type")
                                if isinstance(raw_ctx, str) and raw_ctx.strip():
                                    _add(raw_ctx)
                                    found_explicit = True
                    if not found_explicit:
                        default_ctx = DATASET_DEFAULT_CONTEXTS.get(str(ds_key).lower())
                        if default_ctx:
                            _add(default_ctx)
        except Exception as exc:
            print(f"[warn] Could not inspect controls_sample.json for contexts ({exc}); using default ['A549', 'K562'].", flush=True)

        return contexts or ["A549", "K562"]

    def get_control_cell(
        self, dataset: str, cell_index: int = 0
    ) -> tuple[list[str], dict[str, int], np.ndarray, np.ndarray]:
        ds = dataset.lower()
        key = (ds, int(cell_index))
        if key in self._cell_cache:
            return self._cell_cache[key]

        if ds not in self._mean_deltas:
            raw_md = self._load_hf_json(f"decoders/{ds}/mean_delta_global.json")
            self._mean_deltas[ds] = {k.upper(): float(v) for k, v in raw_md.items()}

        controls = self.controls_all[ds]
        genes = [g.upper() for g in controls["genes"]]
        gene_to_idx = {g: i for i, g in enumerate(genes)}
        ctrl_expr = np.asarray(controls["cells"][cell_index]["expression"], dtype=np.float32)
        mean_deltas = self._mean_deltas[ds]
        mean_vec = np.asarray([mean_deltas[g] for g in genes], dtype=np.float32)
        baseline = np.maximum(0.0, ctrl_expr + mean_vec)

        entry = (genes, gene_to_idx, ctrl_expr, baseline)
        self._cell_cache[key] = entry
        return entry

    def format_perturbation_text(self, task: dict[str, Any]) -> str:
        """Convert a leased task payload into the exact CellGemma perturbation block.

        Supports all server/client JSON shapes:
        - `perturbation_json` (JSON string or dict) and `perturbation` (dict)
        - Singular `drug` / `drug_name` / `name` + `dose` / `concentration` + `smiles`
        - Plural `drugs` (list of dicts or list of strings) + `doses` / `concentrations` + `smiles`
        - `targets`, `genes`, `knockdowns` (lists), and singular `gene`
        - `cytokine`
        """
        if task.get("perturbation_text"):
            return str(task["perturbation_text"]).strip()

        raw_pert = task.get("perturbation_json")
        if raw_pert is None:
            raw_pert = task.get("perturbation")
        if raw_pert is None:
            raw_pert = {}

        if isinstance(raw_pert, str):
            try:
                pert = json.loads(raw_pert)
            except json.JSONDecodeError:
                return raw_pert.strip()
        elif isinstance(raw_pert, dict):
            pert = raw_pert
        else:
            raise ValueError(f"Unsupported perturbation payload: {type(raw_pert)}")

        if pert.get("perturbation_text"):
            return str(pert["perturbation_text"]).strip()
        if pert.get("prompt_text"):
            return str(pert["prompt_text"]).strip()

        task_id = task.get("id") or task.get("task_id") or "unknown"
        lines: list[str] = []

        # Plural drug / combo drug format: list of dicts OR list of strings
        drugs = pert.get("drugs")
        if isinstance(drugs, list) and drugs:
            doses_list = pert.get("doses") or pert.get("concentrations") or []
            smiles_field = pert.get("smiles") or pert.get("drug_smiles") or pert.get("canonical_smiles")
            default_conc = pert.get("concentration") or pert.get("dose") or "0.5 uM"
            for idx, d in enumerate(drugs):
                if isinstance(d, dict):
                    name = str(d.get("name") or d.get("drug") or d.get("drug_name") or "").strip()
                    smiles = str(
                        d.get("smiles")
                        or d.get("drug_smiles")
                        or d.get("canonical_smiles")
                        or ""
                    ).strip()
                    conc = str(d.get("concentration") or d.get("dose") or default_conc).strip()
                else:
                    name = str(d).strip()
                    smiles = ""
                    if isinstance(smiles_field, list) and idx < len(smiles_field):
                        smiles = str(smiles_field[idx] or "").strip()
                    elif isinstance(smiles_field, dict):
                        smiles = str(smiles_field.get(name) or smiles_field.get(name.lower()) or "").strip()
                    if isinstance(doses_list, list) and idx < len(doses_list) and doses_list[idx]:
                        conc = str(doses_list[idx]).strip()
                    else:
                        conc = str(default_conc).strip()

                if not name:
                    raise ValueError(f"Empty drug name in drugs[{idx}] for task {task_id}")
                if not smiles:
                    smiles = lookup_fda_smiles(name)
                if not smiles:
                    raise MissingSmilesError(
                        f"Missing SMILES for drug '{name}' in task {task_id} (not in payload or COMMON_FDA_SMILES)"
                    )
                lines.append(f"Drug name: {name}")
                lines.append(f"Drug SMILES: {smiles}")
                lines.append(f"Concentration: {conc}")
            return "\n".join(lines)

        # Singular drug format (`drug`, `drug_name`, or `name` with `smiles`/`dose`)
        singular_drug = pert.get("drug") or pert.get("drug_name")
        if not singular_drug and pert.get("name") and (pert.get("smiles") or pert.get("drug_smiles") or pert.get("canonical_smiles") or pert.get("dose") or pert.get("concentration")):
            singular_drug = pert.get("name")
        if singular_drug:
            name = str(singular_drug).strip()
            smiles = str(
                pert.get("smiles")
                or pert.get("drug_smiles")
                or pert.get("canonical_smiles")
                or ""
            ).strip()
            if not smiles:
                smiles = lookup_fda_smiles(name)
            if not smiles:
                raise MissingSmilesError(
                    f"Missing SMILES for drug '{name}' in task {task_id} (not in payload or COMMON_FDA_SMILES)"
                )
            conc = str(pert.get("concentration") or pert.get("dose") or "0.5 uM").strip()
            lines.append(f"Drug name: {name}")
            lines.append(f"Drug SMILES: {smiles}")
            lines.append(f"Concentration: {conc}")
            return "\n".join(lines)

        # CRISPR knockdown (single or dual/multi): `targets`, `genes`, `knockdowns`, or singular `gene`
        genes_list = pert.get("targets") or pert.get("genes") or pert.get("knockdowns")
        if isinstance(genes_list, list) and genes_list:
            kg = self.kg_sentences
            for g in genes_list:
                sym = str(g).upper().strip()
                if not sym:
                    continue
                desc = kg.get(sym, sym)
                lines.append(f"Gene knockdown: {desc}")
            if lines:
                return "\n".join(lines)

        if pert.get("gene"):
            sym = str(pert["gene"]).upper().strip()
            desc = self.kg_sentences.get(sym, sym)
            return f"Gene knockdown: {desc}"

        # Cytokine stimulation
        if pert.get("cytokine"):
            sym = str(pert["cytokine"]).upper().strip()
            desc = self.kg_sentences.get(sym, sym)
            return f"{sym} {desc}"

        raise ValueError(f"Could not format perturbation from task: {task_id}")

    def build_task_turn(self, task: dict[str, Any]) -> tuple[str, list[str], dict[str, int]]:
        dataset = str(task.get("dataset", "tahoe")).lower()
        cell_index = int(task.get("cell_index", 0))
        genes, gene_to_idx, ctrl_expr, baseline = self.get_control_cell(dataset, cell_index)

        if task.get("prompt"):
            prompt = str(task["prompt"])
        else:
            pert_text = self.format_perturbation_text(task)
            prompt = build_prompt(pert_text, genes, ctrl_expr, baseline)

        full_turn = prompt if prompt.startswith("<bos><|turn>") else wrap_gemma4_turn(prompt)
        return full_turn, genes, gene_to_idx


# ---------------------------------------------------------------------------
# 100% Mathematically Lossless Sign-Token Speculative Decoder (Arbitrary Batch)
# ---------------------------------------------------------------------------

def _left_pad_batch(
    token_id_lists: list[list[int]],
    pad_token_id: int,
    device: torch.device,
) -> tuple[torch.Tensor, torch.Tensor | None]:
    """Left-pad a batch of variable-length prompt token ID lists.

    Returns `(input_ids, attention_mask)`. If all prompts already have identical
    length, `attention_mask` is `None` for zero-overhead inference.
    """
    lengths = [len(ids) for ids in token_id_lists]
    max_len = max(lengths)
    if all(l == max_len for l in lengths):
        input_ids = torch.tensor(token_id_lists, dtype=torch.long, device=device)
        return input_ids, None

    padded_ids = []
    masks = []
    for ids in token_id_lists:
        pad_n = max_len - len(ids)
        padded_ids.append([pad_token_id] * pad_n + ids)
        masks.append([0] * pad_n + [1] * len(ids))
    input_ids = torch.tensor(padded_ids, dtype=torch.long, device=device)
    attention_mask = torch.tensor(masks, dtype=torch.long, device=device)
    return input_ids, attention_mask


@torch.no_grad()
def generate_sign_spec_batch(
    model: AutoModelForCausalLM,
    tokenizer: AutoTokenizer,
    prompt_token_lists: list[list[int]],
    temps: list[float],
    max_new_tokens: int = 8192,
) -> tuple[list[list[int]], dict[str, Any]]:
    """100% mathematically lossless speculative decoding for CellGemma.

    Exploits the strict alternating `['+', GENE, ' -', GENE, ' +', GENE, ...]`
    structure of CellGemma's Stage-1 output. Supports arbitrary batch sizes and
    heterogeneous prompt lengths via left-padding + `attention_mask`.

    When a speculated sign token is rejected by any row in the batch, rolls back
    the KV cache by 1 token via `past.crop()` (with Gemma 4's
    `past.activate_past_recording()` enabled right after prefill) and draws from
    the exact residual distribution `P(x | reject)`.
    """
    B = len(prompt_token_lists)
    if B == 0:
        return [], {"forward_calls": 0, "spec_attempts": 0, "spec_accepts": 0, "accept_rate": 0.0}

    device = model.device
    pad_id = tokenizer.pad_token_id if tokenizer.pad_token_id is not None else tokenizer.eos_token_id
    eot_id = tokenizer.convert_tokens_to_ids("<turn|>")
    eos_ids = {tokenizer.eos_token_id, eot_id}

    tok_plus_init = tokenizer.encode("+", add_special_tokens=False)
    tok_space_plus = tokenizer.encode(" +", add_special_tokens=False)
    tok_space_minus = tokenizer.encode(" -", add_special_tokens=False)
    if len(tok_space_plus) != 1 or len(tok_space_minus) != 1:
        raise RuntimeError(
            f"Unexpected sign tokenization: ' +'={tok_space_plus}, ' -'={tok_space_minus}"
        )
    id_plus_init = tok_plus_init[0]
    id_sp_plus = tok_space_plus[0]
    id_sp_minus = tok_space_minus[0]
    sign_ids = (id_plus_init, id_sp_plus, id_sp_minus)

    def sample_from_logits(logits_row: torch.Tensor, temp: float) -> int:
        if temp <= 0.0:
            return int(torch.argmax(logits_row).item())
        probs = F.softmax(logits_row.float() / temp, dim=-1)
        return int(torch.multinomial(probs, num_samples=1).item())

    input_ids, attention_mask = _left_pad_batch(prompt_token_lists, pad_id, device)
    ones_1 = torch.ones((B, 1), dtype=torch.long, device=device)
    ones_2 = torch.ones((B, 2), dtype=torch.long, device=device)

    # Prefill
    prefill_kwargs: dict[str, Any] = {"input_ids": input_ids, "use_cache": True}
    if attention_mask is not None:
        prefill_kwargs["attention_mask"] = attention_mask
    out = model(**prefill_kwargs)
    past = out.past_key_values
    # Required for Gemma 4 sliding-window cache rollback on past.crop()
    if hasattr(past, "activate_past_recording"):
        past.activate_past_recording()

    next_logits = out.logits[:, -1, :]

    generated: list[list[int]] = [[] for _ in range(B)]
    finished = [False] * B
    cur_tokens: list[int] = []
    for b in range(B):
        t0 = sample_from_logits(next_logits[b], temps[b])
        generated[b].append(t0)
        if t0 in eos_ids:
            finished[b] = True
        cur_tokens.append(t0)

    last_sign = [t if t in sign_ids else None for t in cur_tokens]
    cur_len = input_ids.shape[1]

    spec_attempts = 0
    spec_accepts = 0
    forward_calls = 1

    while not all(finished) and max(len(g) for g in generated) < max_new_tokens:
        can_spec = (max(len(g) for g in generated) + 2 <= max_new_tokens) and all(
            finished[b] or (cur_tokens[b] not in sign_ids and last_sign[b] is not None)
            for b in range(B)
        )

        if can_spec:
            drafts: list[int] = []
            for b in range(B):
                if finished[b]:
                    drafts.append(id_sp_plus)
                elif last_sign[b] in (id_plus_init, id_sp_plus):
                    drafts.append(id_sp_minus)
                else:
                    drafts.append(id_sp_plus)

            step_in = torch.tensor(
                [[cur_tokens[b], drafts[b]] for b in range(B)],
                dtype=torch.long,
                device=device,
            )
            step_kwargs: dict[str, Any] = {
                "input_ids": step_in,
                "past_key_values": past,
                "use_cache": True,
            }
            if attention_mask is not None:
                step_mask = torch.cat([attention_mask, ones_2], dim=1)
                step_kwargs["attention_mask"] = step_mask
            else:
                step_mask = None

            out = model(**step_kwargs)
            past = out.past_key_values
            forward_calls += 1
            cur_len += 2

            all_accepted = True
            accepted_flags: list[bool] = []
            for b in range(B):
                if finished[b]:
                    accepted_flags.append(True)
                    continue
                spec_attempts += 1
                logits0 = out.logits[b, 0, :]
                if temps[b] <= 0.0:
                    ok = int(torch.argmax(logits0).item()) == drafts[b]
                else:
                    probs0 = F.softmax(logits0.float() / temps[b], dim=-1)
                    p_draft = float(probs0[drafts[b]].item())
                    ok = float(torch.rand(1).item()) < p_draft
                accepted_flags.append(ok)
                if ok:
                    spec_accepts += 1
                else:
                    all_accepted = False

            if all_accepted:
                if step_mask is not None:
                    attention_mask = step_mask
                new_cur: list[int] = []
                for b in range(B):
                    if finished[b]:
                        new_cur.append(cur_tokens[b])
                        continue
                    sgn = drafts[b]
                    generated[b].append(sgn)
                    last_sign[b] = sgn
                    if sgn in eos_ids or len(generated[b]) >= max_new_tokens:
                        finished[b] = True
                        new_cur.append(sgn)
                        continue
                    nxt = sample_from_logits(out.logits[b, 1, :], temps[b])
                    generated[b].append(nxt)
                    if nxt in sign_ids:
                        last_sign[b] = nxt
                    if nxt in eos_ids or len(generated[b]) >= max_new_tokens:
                        finished[b] = True
                    new_cur.append(nxt)
                cur_tokens = new_cur
            else:
                # Roll back the 1 speculated KV entry
                past.crop(-1)
                cur_len -= 1
                if step_mask is not None:
                    attention_mask = step_mask[:, :-1]
                new_cur = []
                for b in range(B):
                    if finished[b]:
                        new_cur.append(cur_tokens[b])
                        continue
                    if accepted_flags[b]:
                        tok = drafts[b]
                    else:
                        logits0 = out.logits[b, 0, :]
                        if temps[b] <= 0.0:
                            tok = int(torch.argmax(logits0).item())
                        else:
                            # Exact residual distribution P(x | reject) for q(draft)=1
                            probs0 = F.softmax(logits0.float() / temps[b], dim=-1)
                            probs0[drafts[b]] = 0.0
                            s = probs0.sum()
                            if s > 0:
                                probs0 /= s
                                tok = int(torch.multinomial(probs0, num_samples=1).item())
                            else:
                                tok = drafts[b]
                    generated[b].append(tok)
                    if tok in sign_ids:
                        last_sign[b] = tok
                    if tok in eos_ids or len(generated[b]) >= max_new_tokens:
                        finished[b] = True
                    new_cur.append(tok)
                cur_tokens = new_cur
        else:
            step_in = torch.tensor([[t] for t in cur_tokens], dtype=torch.long, device=device)
            step_kwargs = {
                "input_ids": step_in,
                "past_key_values": past,
                "use_cache": True,
            }
            if attention_mask is not None:
                attention_mask = torch.cat([attention_mask, ones_1], dim=1)
                step_kwargs["attention_mask"] = attention_mask

            out = model(**step_kwargs)
            past = out.past_key_values
            forward_calls += 1
            cur_len += 1
            new_cur = []
            for b in range(B):
                if finished[b]:
                    new_cur.append(cur_tokens[b])
                    continue
                nxt = sample_from_logits(out.logits[b, 0, :], temps[b])
                generated[b].append(nxt)
                if nxt in sign_ids:
                    last_sign[b] = nxt
                if nxt in eos_ids or len(generated[b]) >= max_new_tokens:
                    finished[b] = True
                new_cur.append(nxt)
            cur_tokens = new_cur

    stats = {
        "forward_calls": forward_calls,
        "spec_attempts": spec_attempts,
        "spec_accepts": spec_accepts,
        "accept_rate": round(spec_accepts / max(1, spec_attempts), 5),
    }
    del past, out, input_ids, attention_mask
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    return generated, stats


@torch.no_grad()
def generate_standard_batch(
    model: AutoModelForCausalLM,
    tokenizer: AutoTokenizer,
    prompt_token_lists: list[list[int]],
    temperature: float,
    max_new_tokens: int = 8192,
) -> tuple[list[list[int]], dict[str, Any]]:
    """Fallback standard HuggingFace `model.generate()` path (`--no-spec`)."""
    device = model.device
    pad_id = tokenizer.pad_token_id if tokenizer.pad_token_id is not None else tokenizer.eos_token_id
    eot_id = tokenizer.convert_tokens_to_ids("<turn|>")
    input_ids, attention_mask = _left_pad_batch(prompt_token_lists, pad_id, device)
    in_len = input_ids.shape[1]

    gen_kwargs: dict[str, Any] = {
        "input_ids": input_ids,
        "max_new_tokens": max_new_tokens,
        "pad_token_id": pad_id,
        "eos_token_id": [tokenizer.eos_token_id, eot_id],
    }
    if attention_mask is not None:
        gen_kwargs["attention_mask"] = attention_mask
    if temperature > 0.0:
        gen_kwargs["do_sample"] = True
        gen_kwargs["temperature"] = temperature
    else:
        gen_kwargs["do_sample"] = False

    outputs = model.generate(**gen_kwargs)
    generated = []
    eos_set = {tokenizer.eos_token_id, eot_id, pad_id}
    for row in outputs:
        tail = row[in_len:].tolist()
        # Trim trailing pad/eos after first stop token
        trimmed: list[int] = []
        for tid in tail:
            trimmed.append(tid)
            if tid in eos_set:
                break
        generated.append(trimmed)
    del outputs, input_ids, attention_mask
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    return generated, {"forward_calls": 0, "spec_attempts": 0, "spec_accepts": 0, "accept_rate": 0.0}


# ---------------------------------------------------------------------------
# Control Plane HTTP Client
# ---------------------------------------------------------------------------

class VirtualCellClient:
    """Minimal zero-dependency HTTP client for VirtualCellAtHome Worker API."""

    def __init__(self, api_url: str, timeout: int = 60, max_retries: int = 3):
        self.api_url = api_url.rstrip("/")
        self.timeout = timeout
        self.max_retries = max_retries

    def _post_json(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        url = f"{self.api_url}{path}"
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        headers = {
            "User-Agent": USER_AGENT,
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        last_err: Exception | None = None
        for attempt in range(1, self.max_retries + 1):
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    raw = resp.read().decode("utf-8")
                    return json.loads(raw) if raw.strip() else {}
            except urllib.error.HTTPError as e:
                err_body = e.read().decode("utf-8", errors="replace")[:500]
                if e.code < 500 and e.code != 429:
                    raise RuntimeError(f"HTTP {e.code} from {url}: {err_body}") from e
                last_err = RuntimeError(f"HTTP {e.code} from {url}: {err_body}")
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                last_err = e

            if attempt < self.max_retries:
                backoff = min(30, 2 ** attempt)
                print(f"[warn] POST {path} attempt {attempt} failed ({last_err}); retrying in {backoff}s...", flush=True)
                time.sleep(backoff)

        raise RuntimeError(f"POST {url} failed after {self.max_retries} attempts: {last_err}")

    def lease(
        self,
        worker_handle: str,
        batch_size: int,
        gpu_model: str,
        model_id: str,
        model_sha: str,
        task_id: str | None = None,
        supported_contexts: list[str] | None = None,
        supported_datasets: list[str] | None = None,
    ) -> tuple[str | None, list[dict[str, Any]]]:
        payload: dict[str, Any] = {
            "worker_handle": worker_handle,
            "batch_size": batch_size,
            "n": batch_size,
            "gpu_model": gpu_model,
            "model_id": model_id,
            "model_sha": model_sha,
            "client_version": CLIENT_VERSION,
        }
        if task_id:
            payload["task_id"] = task_id
        if supported_contexts:
            payload["supported_contexts"] = supported_contexts
        if supported_datasets:
            payload["supported_datasets"] = supported_datasets

        resp = self._post_json("/api/lease", payload)
        lease_id = resp.get("lease_id")
        tasks = resp.get("tasks")
        if tasks is None and resp.get("task"):
            tasks = [resp["task"]]
        if not isinstance(tasks, list):
            tasks = []
        return lease_id, tasks

    def submit(
        self,
        lease_id: str | None,
        worker_handle: str,
        gpu_model: str,
        model_sha: str,
        results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "lease_id": lease_id,
            "worker_handle": worker_handle,
            "gpu_model": gpu_model,
            "model_sha": model_sha,
            "client_version": CLIENT_VERSION,
            "submissions": results,
        }
        return self._post_json("/api/submit", payload)


# ---------------------------------------------------------------------------
# Worker orchestration
# ---------------------------------------------------------------------------

def detect_model_sha(model_id: str) -> str:
    """Resolve local HF snapshot revision SHA if cached, else short hash of model_id."""
    try:
        cfg_path = Path(hf_hub_download(model_id, "config.json", local_files_only=True))
        # Path is .../snapshots/<commit_sha>/config.json
        if cfg_path.parent.parent.name == "snapshots":
            return cfg_path.parent.name[:12]
    except Exception:
        pass
    return hashlib.sha256(model_id.encode("utf-8")).hexdigest()[:12]


def run_worker_loop(args: argparse.Namespace) -> None:
    if not torch.cuda.is_available():
        raise RuntimeError(
            "CUDA GPU not detected. VirtualCellAtHome volunteer worker requires a CUDA GPU with >= 16 GB VRAM."
        )

    gpu_model = torch.cuda.get_device_name(0)
    total_vram_bytes = torch.cuda.get_device_properties(0).total_memory
    total_vram_gb = total_vram_bytes / 1e9
    total_vram_gib = total_vram_bytes / (1024 ** 3)
    model_sha = detect_model_sha(args.model_id)

    # VRAM stability guard: when Gemma 4's past.activate_past_recording() is active
    # (speculative decoding ON) on <= 24 GiB GPUs (e.g. RTX 4090), cap inference sub-batch <= 2
    # so KV-cache recording never spills into Windows PCIe shared VRAM paging.
    infer_batch_size = max(1, int(args.batch_size))
    if not args.no_spec and total_vram_gib <= 24.5 and infer_batch_size > 2:
        print(
            f"[vram] Detected {total_vram_gib:.1f} GiB VRAM with activate_past_recording() active; "
            f"capping inference sub-batch to 2 (requested --batch-size={args.batch_size}) to avoid PCIe VRAM paging.",
            flush=True,
        )
        infer_batch_size = 2

    print(
        f"VirtualCellAtHome Worker v{CLIENT_VERSION} | handle={args.handle} | "
        f"GPU={gpu_model} ({total_vram_gb:.1f} GB VRAM)",
        flush=True,
    )
    print(
        f"API={args.api_url} | model={args.model_id}@{model_sha} | "
        f"batch_size={args.batch_size} (infer_chunk={infer_batch_size}) | "
        f"spec={'OFF' if args.no_spec else 'ON (lossless)'}"
        + (f" | task_id={args.task_id}" if args.task_id else ""),
        flush=True,
    )

    t_load = time.time()
    tokenizer = AutoTokenizer.from_pretrained(args.model_id)
    model = AutoModelForCausalLM.from_pretrained(
        args.model_id,
        device_map="auto",
        dtype=torch.bfloat16,
        attn_implementation="sdpa",
    ).eval()
    vram_gb = torch.cuda.memory_allocated() / 1e9
    print(f"Model loaded in {time.time() - t_load:.1f}s | Allocated VRAM={vram_gb:.2f} GB", flush=True)

    assets = DatasetAssetCache(args.model_id)
    supported_contexts = assets.get_supported_contexts()
    print(f"Supported cell contexts (from controls_sample.json): {supported_contexts}", flush=True)
    client = VirtualCellClient(args.api_url)

    stop_requested = False

    def _handle_sigint(signum: int, _frame: Any) -> None:
        nonlocal stop_requested
        if stop_requested:
            print("\nSecond interrupt received; exiting immediately.", flush=True)
            sys.exit(130)
        stop_requested = True
        print("\nGraceful shutdown requested (Ctrl-C) — finishing current batch before exiting...", flush=True)

    signal.signal(signal.SIGINT, _handle_sigint)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _handle_sigint)

    effective_max_batches = args.max_batches
    if args.task_id and effective_max_batches == 0:
        effective_max_batches = 1

    session_start = time.time()
    batches_done = 0
    tasks_done = 0
    total_tokens = 0

    while not stop_requested:
        if effective_max_batches > 0 and batches_done >= effective_max_batches:
            print(f"Reached --max-batches={effective_max_batches}; exiting cleanly.", flush=True)
            break

        try:
            lease_id, tasks = client.lease(
                worker_handle=args.handle,
                batch_size=args.batch_size,
                gpu_model=gpu_model,
                model_id=args.model_id,
                model_sha=model_sha,
                task_id=args.task_id,
                supported_contexts=None if args.task_id else supported_contexts,
            )
        except Exception as e:
            print(f"[error] Lease failed: {e}. Retrying in {args.poll_interval}s...", flush=True)
            time.sleep(args.poll_interval)
            continue

        if not tasks:
            if args.task_id:
                print(f"[idle] Requested --task-id={args.task_id} is not queued (already published or not found); exiting.", flush=True)
                break
            print(f"[idle] Queue empty; sleeping {args.poll_interval}s...", flush=True)
            for _ in range(args.poll_interval):
                if stop_requested:
                    break
                time.sleep(1)
            continue

        # Prepare prompts & sort by token length to minimize left-padding waste
        prepared = []
        for t in tasks:
            tid = t.get("task_id") or t.get("id") or "unknown"
            try:
                full_turn, genes, gene_to_idx = assets.build_task_turn(t)
            except (MissingSmilesError, ValueError, KeyError) as exc:
                print(f"[warn] Skipping task {tid}: {exc}", flush=True)
                continue
            tok_ids = tokenizer.encode(full_turn, add_special_tokens=False)
            temp = float(t.get("temperature", args.temperature))
            max_new = int(t.get("max_new_tokens", args.max_new_tokens))
            prepared.append({
                "task": t,
                "task_id": tid,
                "genes": genes,
                "gene_to_idx": gene_to_idx,
                "tok_ids": tok_ids,
                "temp": temp,
                "max_new": max_new,
            })

        if not prepared:
            print(f"[warn] All {len(tasks)} leased task(s) in lease {lease_id} were skipped; continuing.", flush=True)
            if args.task_id:
                break
            continue

        prepared.sort(key=lambda item: len(item["tok_ids"]))

        torch.cuda.synchronize()
        tb0 = time.time()
        gen_lists: list[list[int]] = []
        total_spec_attempts = 0
        total_spec_accepts = 0
        for chunk_start in range(0, len(prepared), infer_batch_size):
            chunk = prepared[chunk_start : chunk_start + infer_batch_size]
            prompt_lists = [p["tok_ids"] for p in chunk]
            temps = [p["temp"] for p in chunk]
            chunk_max_new = max(p["max_new"] for p in chunk)
            if args.no_spec:
                chunk_gen, chunk_stats = generate_standard_batch(
                    model=model,
                    tokenizer=tokenizer,
                    prompt_token_lists=prompt_lists,
                    temperature=temps[0],
                    max_new_tokens=chunk_max_new,
                )
            else:
                chunk_gen, chunk_stats = generate_sign_spec_batch(
                    model=model,
                    tokenizer=tokenizer,
                    prompt_token_lists=prompt_lists,
                    temps=temps,
                    max_new_tokens=chunk_max_new,
                )
            gen_lists.extend(chunk_gen)
            total_spec_attempts += int(chunk_stats.get("spec_attempts", 0))
            total_spec_accepts += int(chunk_stats.get("spec_accepts", 0))
            torch.cuda.empty_cache()

        torch.cuda.synchronize()
        batch_sec = time.time() - tb0
        spec_stats = {
            "spec_attempts": total_spec_attempts,
            "spec_accepts": total_spec_accepts,
            "accept_rate": round(total_spec_accepts / max(1, total_spec_attempts), 5),
        }

        batch_tokens = sum(len(g) for g in gen_lists)
        agg_tps = batch_tokens / max(batch_sec, 1e-6)

        results: list[dict[str, Any]] = []
        total_packed_bytes = 0
        for item, gids in zip(prepared, gen_lists):
            text = tokenizer.decode(gids, skip_special_tokens=True).strip()
            up, down, invalid = parse_genes(text, item["gene_to_idx"])
            stage1_b64, packed_bytes = pack_stage1_b64(up, down, item["gene_to_idx"])
            total_packed_bytes += packed_bytes
            results.append({
                "task_id": item["task_id"],
                "n_up": len(up),
                "n_down": len(down),
                "n_invalid": invalid,
                "packed_bytes": packed_bytes,
                "stage1_b64": stage1_b64,
                "top_up": up[:10],
                "top_down": down[:10],
                "n_tokens": len(gids),
                "elapsed_sec": round(batch_sec / len(prepared), 2),
                "spec_accept_rate": spec_stats["accept_rate"],
            })

        try:
            sub_resp = client.submit(
                lease_id=lease_id,
                worker_handle=args.handle,
                gpu_model=gpu_model,
                model_sha=model_sha,
                results=results,
            )
        except Exception as e:
            print(f"[error] Submit failed for lease {lease_id}: {e}", flush=True)
            continue

        batches_done += 1
        tasks_done += len(results)
        total_tokens += batch_tokens
        elapsed_total = time.time() - session_start
        tasks_per_hr = tasks_done / max(elapsed_total / 3600.0, 1e-6)

        eta_str = ""
        if args.max_batches > 0 and batches_done < args.max_batches:
            avg_batch_sec = elapsed_total / batches_done
            rem_sec = avg_batch_sec * (args.max_batches - batches_done)
            eta_str = f" | ETA={rem_sec / 60.0:.1f}m"

        accepted_msg = sub_resp.get("accepted", len(results))
        print(
            f"[batch {batches_done}] lease={lease_id} | {len(results)} tasks in {batch_sec:.1f}s "
            f"({agg_tps:.1f} agg tok/s | {tasks_per_hr:.1f} tasks/hr) | "
            f"spec_accept={spec_stats['accept_rate'] * 100:.1f}% | "
            f"packed={total_packed_bytes:,} B | accepted={accepted_msg}{eta_str}",
            flush=True,
        )

    elapsed_total = time.time() - session_start
    print(
        f"Session complete: {batches_done} batches, {tasks_done} tasks, "
        f"{total_tokens:,} tokens in {elapsed_total:.1f}s.",
        flush=True,
    )


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="VirtualCellAtHome Volunteer GPU Worker (CellGemma-e4b + lossless sign-token speculation)."
    )
    parser.add_argument("--api-url", default=DEFAULT_API_URL, help="VirtualCellAtHome control-plane API base URL.")
    parser.add_argument("--handle", default="anonymous", help="Public volunteer handle for leaderboard credit.")
    parser.add_argument("--batch-size", type=int, default=4, help="Concurrent tasks per GPU batch (default: 4).")
    parser.add_argument(
        "--task-id",
        default=None,
        help="Optional specific queued task ID to lease and run (e.g. tahoe-venetoclax-a549).",
    )
    parser.add_argument(
        "--max-batches",
        type=int,
        default=0,
        help="Stop after N batches (0 = run continuously until Ctrl-C).",
    )
    parser.add_argument(
        "--no-spec",
        action="store_true",
        help="Disable lossless sign-token speculative decoding and use standard model.generate().",
    )
    parser.add_argument("--temperature", type=float, default=0.7, help="Sampling temperature (default: 0.7).")
    parser.add_argument("--max-new-tokens", type=int, default=8192, help="Max output tokens per task (default: 8192).")
    parser.add_argument("--model-id", default=DEFAULT_MODEL_ID, help="HuggingFace model ID (default: google/cellgemma-e4b).")
    parser.add_argument("--poll-interval", type=int, default=15, help="Seconds to wait when queue is empty (default: 15).")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv)
    run_worker_loop(args)


if __name__ == "__main__":
    main()
