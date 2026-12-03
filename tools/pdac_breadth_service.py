"""
VirtualCellAtHome — Persistent Local RTX 4090 Service for PDAC-BREADTH-001 & Short Research Jobs
Public Identity: @advancedsuperintelligence | License: 0BSD (code) / CC0-1.0 (data)

Features:
- Keeps ONE google/cellgemma-e4b@6212145e0131 model warm on the local RTX 4090.
- Singleton lockfile (client/.vcah_worker.lock) prevents duplicate GPU launches.
- Operator pause/resume flag (client/.vcah_worker.pause).
- Live heartbeat JSON (client/.vcah_worker_heartbeat.json) updated on startup and every sub-batch.
- Durable local outbox (client/.vcah_outbox/*.json) written BEFORE HTTP upload; pending outbox
  payloads are retried before rescoring or leasing new work.
- Leases PDAC-BREADTH-001 Speedrun chunks (prioritizing /run Speedrun requests first, then
  rotating #3 PANC-1 -> #4 MIA PaCa-2 -> #5 AsPC-1), checkpoints every sub-batch (28 drugs),
  and checks for 1 eligible short full-decoder job at each chunk boundary.
"""
import argparse
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

REPO_ROOT = Path(__file__).resolve().parent.parent
CLIENT_DIR = REPO_ROOT / "client"
sys.path.insert(0, str(CLIENT_DIR))

import pack_screen_block  # noqa: E402
import virtualcell_worker as vw  # noqa: E402

API_BASE = "https://virtualcellathome.advancedsuperintelligence.workers.dev"
MODEL_ID = "google/cellgemma-e4b"
HANDLE = "advancedsuperintelligence"

LOCK_PATH = CLIENT_DIR / ".vcah_worker.lock"
PAUSE_PATH = CLIENT_DIR / ".vcah_worker.pause"
HEARTBEAT_PATH = CLIENT_DIR / ".vcah_worker_heartbeat.json"
OUTBOX_DIR = CLIENT_DIR / ".vcah_outbox"


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def http_json(url: str, payload: dict[str, Any] | None = None, timeout: int = 45) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"User-Agent": "VirtualCellAtHome-PersistentService/1.0"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method="POST" if data is not None else "GET", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} {url}: {body[:300]}") from exc


def write_heartbeat(state: dict[str, Any]) -> None:
    payload = {"updated_at": utc_now(), "pid": os.getpid(), **state}
    tmp = HEARTBEAT_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    tmp.replace(HEARTBEAT_PATH)


def flush_outbox(api_base: str) -> tuple[int, int]:
    """Retry any pending local outbox payloads BEFORE rescoring or leasing new work."""
    OUTBOX_DIR.mkdir(parents=True, exist_ok=True)
    flushed = 0
    failed = 0
    for fpath in sorted(OUTBOX_DIR.glob("*.json")):
        try:
            item = json.loads(fpath.read_text(encoding="utf-8"))
            endpoint = item["endpoint"]
            body = item["payload"]
            resp = http_json(f"{api_base}{endpoint}", body)
            if resp.get("ok"):
                fpath.unlink(missing_ok=True)
                flushed += 1
                print(f"[outbox] Flushed {fpath.name} -> accepted_new={resp.get('accepted_new')} dup={resp.get('duplicate_replays')}", flush=True)
            else:
                failed += 1
        except Exception as exc:
            failed += 1
            print(f"[outbox] Deferred {fpath.name}: {exc}", flush=True)
    return flushed, failed


def enqueue_and_submit(api_base: str, endpoint: str, payload: dict[str, Any], tag: str) -> dict[str, Any] | None:
    """Persist payload to local durable outbox BEFORE uploading; delete only on HTTP 200 ok."""
    OUTBOX_DIR.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode("utf-8")).hexdigest()[:12]
    fname = f"{int(time.time()*1000)}_{tag}_{digest}.json"
    fpath = OUTBOX_DIR / fname
    fpath.write_text(json.dumps({"endpoint": endpoint, "payload": payload}), encoding="utf-8")
    try:
        resp = http_json(f"{api_base}{endpoint}", payload)
        if resp.get("ok"):
            fpath.unlink(missing_ok=True)
            return resp
    except Exception as exc:
        print(f"[outbox] Upload failed (preserved in {fpath.name}): {exc}", flush=True)
    return None


def resolve_gene_tokens(tokenizer: Any, genes: list[str]) -> tuple[list[str], list[int]]:
    unk_id = getattr(tokenizer, "unk_token_id", None)
    valid_genes: list[str] = []
    valid_ids: list[int] = []
    for g in genes:
        tid = None
        if hasattr(tokenizer, "convert_tokens_to_ids"):
            cand = tokenizer.convert_tokens_to_ids(g)
            if isinstance(cand, int) and cand >= 0 and cand != unk_id:
                tid = cand
        if tid is None:
            enc = tokenizer.encode(g, add_special_tokens=False)
            if len(enc) == 1 and enc[0] != unk_id:
                tid = int(enc[0])
        if tid is not None:
            valid_genes.append(g)
            valid_ids.append(tid)
    return valid_genes, valid_ids


def check_and_run_short_job(
    api_base: str,
    handle: str,
    gpu_model: str,
    model_sha: str,
    model: Any,
    tokenizer: Any,
    assets: vw.DatasetAssetCache,
) -> bool:
    """At chunk boundaries, run at most 1 pending short full-decoder request if queued."""
    try:
        lease = http_json(f"{api_base}/api/lease", {"worker_handle": handle, "gpu_model": gpu_model, "batch_size": 1})
    except Exception as exc:
        print(f"[short-job] Lease check skipped: {exc}", flush=True)
        return False
    tasks = lease.get("tasks") or []
    if not tasks:
        return False
    task = tasks[0]
    tid = task.get("id")
    print(f"[short-job] Executing 1 pending full-decoder task: {tid} ({task.get('cell_context')})", flush=True)
    t0 = time.time()
    try:
        full_turn, genes, gene_to_idx = assets.build_task_turn(task, api_base_url=api_base)
        tok_ids = tokenizer.encode(full_turn, add_special_tokens=False)
        gen_text, _ = vw.generate_single_or_batch(
            model=model,
            tokenizer=tokenizer,
            prompt_token_lists=[tok_ids],
            max_new_tokens=8192,
            temperature=0.7,
        )
        raw_out = gen_text[0] if isinstance(gen_text, list) else str(gen_text)
        packed = vw.pack_stage1_from_generation(raw_out, genes, gene_to_idx)
        submit_body = {
            "worker_handle": handle,
            "gpu_model": gpu_model,
            "runtime_precision": "pytorch-bf16",
            "model_id": MODEL_ID,
            "model_sha": model_sha,
            "items": [{
                "task_id": tid,
                "lease_id": lease.get("lease_id"),
                "stage1_int16_gz_b64": packed["stage1_int16_gz_b64"],
                "top_up_preview": packed["top_up_preview"],
                "top_down_preview": packed["top_down_preview"],
                "elapsed_sec": round(time.time() - t0, 2),
            }],
        }
        resp = enqueue_and_submit(api_base, "/api/submit", submit_body, f"full_{tid}")
        print(f"[short-job] Finished {tid} in {time.time()-t0:.1f}s -> {resp}", flush=True)
        return True
    except Exception as exc:
        print(f"[short-job] Failed {tid}: {exc}", flush=True)
        return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Persistent local RTX 4090 service for PDAC-BREADTH-001")
    parser.add_argument("--api-url", default=API_BASE)
    parser.add_argument("--handle", default=HANDLE)
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--sub-batch", type=int, default=28, help="Checkpoint sub-batch size inside each chunk")
    parser.add_argument("--max-chunks", type=int, default=0, help="0 = run continuously until exhausted/paused")
    parser.add_argument("--idle-sleep", type=int, default=30)
    args = parser.parse_args()

    # Singleton lockfile check
    if LOCK_PATH.exists():
        try:
            old_pid = int(LOCK_PATH.read_text(encoding="utf-8").strip())
            os.kill(old_pid, 0)
            raise SystemExit(f"[singleton] Another persistent worker is already running (PID {old_pid}). Exiting.")
        except (ValueError, OSError):
            LOCK_PATH.unlink(missing_ok=True)
    LOCK_PATH.write_text(str(os.getpid()), encoding="utf-8")

    try:
        if not torch.cuda.is_available():
            raise RuntimeError("CUDA GPU required for persistent RTX 4090 service.")
        gpu_model = torch.cuda.get_device_name(0)
        model_sha = vw.detect_model_sha(MODEL_ID)
        started_at = utc_now()

        # 1. Flush any pending outbox items before loading/leasing
        flush_outbox(args.api_url)

        # 2. Load ONE warm model on RTX 4090
        t_load0 = time.time()
        tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, trust_remote_code=True)
        vw.run_startup_integrity_canary(tokenizer, MODEL_ID)
        model = AutoModelForCausalLM.from_pretrained(
            MODEL_ID,
            torch_dtype=torch.bfloat16,
            device_map="cuda:0",
            trust_remote_code=True,
            use_kernels=False,
        )
        model.eval()
        load_sec = round(time.time() - t_load0, 2)
        print(f"[service] Loaded {MODEL_ID}@{model_sha} on {gpu_model} in {load_sec}s", flush=True)

        assets = vw.DatasetAssetCache()
        gene_tok_cache: dict[str, tuple[list[str], list[int]]] = {}

        chunks_done = 0
        total_accepted_new = 0
        total_replays = 0
        first_claimed_block_id: str | None = None
        last_receipt_url: str | None = None

        write_heartbeat({
            "status": "running",
            "started_at": started_at,
            "gpu_model": gpu_model,
            "model_sha": model_sha,
            "model_load_sec": load_sec,
            "chunks_done": 0,
            "total_accepted_new": 0,
            "active_block_id": None,
        })

        while True:
            if args.max_chunks > 0 and chunks_done >= args.max_chunks:
                print(f"[service] Reached --max-chunks={args.max_chunks}. Exiting cleanly.", flush=True)
                break

            if PAUSE_PATH.exists():
                write_heartbeat({
                    "status": "paused",
                    "started_at": started_at,
                    "chunks_done": chunks_done,
                    "total_accepted_new": total_accepted_new,
                    "first_claimed_block_id": first_claimed_block_id,
                    "last_receipt_url": last_receipt_url,
                })
                time.sleep(10)
                continue

            flush_outbox(args.api_url)

            # Lease 1 runnable Speedrun block (prioritizes /run Speedrun requests, then PDAC-BREADTH-001)
            lease_resp = http_json(
                f"{args.api_url}/api/blocks/lease",
                {
                    "worker_handle": args.handle,
                    "count": 1,
                    "duration": "10m",
                    "campaign_id": "PDAC-BREADTH-001",
                },
            )
            blocks = lease_resp.get("blocks") or []
            if not blocks:
                write_heartbeat({
                    "status": "idle_exhausted",
                    "started_at": started_at,
                    "chunks_done": chunks_done,
                    "total_accepted_new": total_accepted_new,
                    "first_claimed_block_id": first_claimed_block_id,
                    "last_receipt_url": last_receipt_url,
                })
                # Check short research job lane while idle
                ran_short = check_and_run_short_job(args.api_url, args.handle, gpu_model, model_sha, model, tokenizer, assets)
                if not ran_short:
                    print(f"[service] No runnable Speedrun blocks; sleeping {args.idle_sleep}s...", flush=True)
                    time.sleep(args.idle_sleep)
                continue

            blk = blocks[0]
            block_id = blk["block_id"]
            drugs = blk.get("drugs") or []
            if not drugs:
                print(f"[service] Skipping empty block {block_id}", flush=True)
                continue

            if first_claimed_block_id is None:
                first_claimed_block_id = block_id

            blk_t0 = time.time()
            blk_accepted = 0
            blk_replays = 0
            blk_baseline_id = blk.get("baseline_id")
            blk_baseline_sha = blk.get("baseline_sha256")
            blk_baseline_file_sha = blk.get("baseline_file_sha256")
            blk_campaign = blk.get("campaign_id") or "PDAC-BREADTH-001"
            blk_ds = (blk.get("dataset") or "tahoe").lower()
            blk_cell = blk.get("cell_name") or "PANC-1"
            blk_depmap = blk.get("cell_depmap_id") or "ACH-000164"

            print(f"[chunk] Claimed {block_id} | {blk_cell} ({blk_depmap}) | {len(drugs)} drugs | baseline={blk_baseline_id}", flush=True)
            write_heartbeat({
                "status": "running",
                "started_at": started_at,
                "active_block_id": block_id,
                "active_cell": blk_cell,
                "active_block_drugs": len(drugs),
                "chunks_done": chunks_done,
                "total_accepted_new": total_accepted_new,
                "first_claimed_block_id": first_claimed_block_id,
                "last_receipt_url": last_receipt_url,
            })

            # Process in durable checkpoint sub-batches
            sub_size = max(1, int(args.sub_batch))
            for sub_start in range(0, len(drugs), sub_size):
                sub_drugs = drugs[sub_start : sub_start + sub_size]
                is_final_sub = (sub_start + sub_size) >= len(drugs)

                prepared = []
                for raw_d in sub_drugs:
                    task_obj = vw._normalize_drug_task(raw_d, blk_ds, blk_cell)
                    # Ensure block-level provenance is always present
                    task_obj.setdefault("baseline_id", blk_baseline_id)
                    task_obj.setdefault("baseline_asset", blk.get("baseline_asset"))
                    task_obj.setdefault("baseline_sha256", blk_baseline_sha)
                    task_obj.setdefault("baseline_file_sha256", blk_baseline_file_sha)
                    task_obj.setdefault("cell_depmap_id", blk_depmap)
                    full_turn, genes, _ = assets.build_task_turn(task_obj, api_base_url=args.api_url)
                    if blk_ds not in gene_tok_cache:
                        gene_tok_cache[blk_ds] = resolve_gene_tokens(tokenizer, genes)
                    tok_ids = tokenizer.encode(full_turn, add_special_tokens=False)
                    prepared.append({"task": task_obj, "tok_ids": tok_ids})

                valid_genes, valid_gene_ids = gene_tok_cache[blk_ds]
                packed_records: list[dict[str, Any]] = []
                idx = 0
                while idx < len(prepared):
                    chunk = prepared[idx : idx + max(1, int(args.batch_size))]
                    idx += len(chunk)
                    scores_list, _ = vw.score_logit_screen_single_or_batch(
                        model=model,
                        tokenizer=tokenizer,
                        prompt_token_lists=[c["tok_ids"] for c in chunk],
                        gene_names=valid_genes,
                        gene_token_ids=valid_gene_ids,
                    )
                    for item, g_scores in zip(chunk, scores_list):
                        t = item["task"]
                        packed_records.append(
                            pack_screen_block.pack_drug_record(
                                drug=t["drug"],
                                gene_scores=g_scores,
                                smiles=t.get("smiles", ""),
                                dose=t.get("dose", "0.5 uM"),
                                cell_context=t.get("cell_context", blk_cell),
                                cell_depmap_id=t.get("cell_depmap_id") or blk_depmap,
                                pubchem_cid=t.get("pubchem_cid"),
                                dataset=t.get("dataset", blk_ds),
                                drug_id=str(t.get("id", t["drug"])),
                            )
                        )

                submit_payload = {
                    "schema": "vcah-logit-screen-v1",
                    "worker_handle": args.handle,
                    "gpu_model": gpu_model,
                    "block_id": block_id,
                    "partial": not is_final_sub,
                    "model_id": MODEL_ID,
                    "model_sha": model_sha,
                    "baseline_id": blk_baseline_id,
                    "baseline_sha256": blk_baseline_sha,
                    "baseline_file_sha256": blk_baseline_file_sha,
                    "campaign_id": blk_campaign,
                    "source_credit": args.handle,
                    "source_license": "CC0-1.0",
                    "entries": packed_records,
                }
                resp = enqueue_and_submit(args.api_url, "/api/blocks/submit", submit_payload, f"{block_id}_{sub_start}")
                if resp:
                    acc = int(resp.get("accepted_new", 0))
                    dup = int(resp.get("duplicate_replays", 0))
                    blk_accepted += acc
                    blk_replays += dup
                    total_accepted_new += acc
                    total_replays += dup
                    r_urls = resp.get("receipt_urls") or []
                    if r_urls:
                        last_receipt_url = f"{args.api_url}{r_urls[0]}"
                    print(
                        f"[sub-batch] {block_id} [{sub_start+len(sub_drugs)}/{len(drugs)}] "
                        f"accepted_new={acc} dup={dup} block_status={resp.get('block_status')} "
                        f"elapsed={time.time()-blk_t0:.1f}s",
                        flush=True,
                    )
                write_heartbeat({
                    "status": "running",
                    "started_at": started_at,
                    "active_block_id": None if is_final_sub else block_id,
                    "chunks_done": chunks_done + (1 if is_final_sub else 0),
                    "last_block_id": block_id,
                    "last_block_wall_sec": round(time.time() - blk_t0, 2),
                    "last_block_accepted_new": blk_accepted,
                    "total_accepted_new": total_accepted_new,
                    "total_replays": total_replays,
                    "first_claimed_block_id": first_claimed_block_id,
                    "last_receipt_url": last_receipt_url,
                })

            chunks_done += 1
            blk_wall = round(time.time() - blk_t0, 2)
            print(
                f"[chunk] DONE {block_id} | accepted_new={blk_accepted} dup={blk_replays} | wall={blk_wall}s "
                f"| rate={blk_accepted/(blk_wall/3600.0) if blk_wall > 0 else 0:.0f}/hr | receipt={last_receipt_url}",
                flush=True,
            )

            # Chunk boundary: execute 1 eligible pending short research job if present, then return to breadth
            check_and_run_short_job(args.api_url, args.handle, gpu_model, model_sha, model, tokenizer, assets)

    finally:
        LOCK_PATH.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
