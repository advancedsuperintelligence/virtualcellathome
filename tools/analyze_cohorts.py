"""
VirtualCellAtHome — Deterministic CPU Cohort Analyzer ("What We Learned")
Public Identity: @advancedsuperintelligence
License: 0BSD (code) / CC0-1.0 (data)

Fetches all live published A549 receipts from the VirtualCellAtHome API,
unpacks their lossless Stage-1 int16 gene rankings on CPU (< 2s), and computes:
  1. Panel-wide background gene frequencies (e.g., FTH1 down in >=50% of runs)
  2. Pairwise signed-gene overlap distributions (median, p90, max) across
     multiple ranking depths (K = 10, 20, 40 genes per direction), both raw
     and background-filtered (excluding signed genes appearing in >= 50% of runs)
  3. Exact supporting receipt IDs, cohort denominators, and shared genes for
     every distinctive pair so visitors can inspect & stress-test findings live.
"""
import base64
import gzip
import json
import re
import statistics
import struct
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from itertools import combinations
from pathlib import Path

API_BASE = "https://virtualcellathome.advancedsuperintelligence.workers.dev"
HEADERS = {"User-Agent": "VirtualCellAtHome-CohortAnalyzer/1.0"}
CUTOFFS = (10, 20, 40)
BG_THRESHOLD = 0.50


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def unpack_stage1_int16_gz(b64_str: str, genes: list[str]) -> tuple[list[str], list[str]]:
    raw_bytes = base64.b64decode(b64_str)
    if len(raw_bytes) >= 2 and raw_bytes[0] == 0x1F and raw_bytes[1] == 0x8B:
        raw = gzip.decompress(raw_bytes)
        vals = struct.unpack(f"<{len(raw)//2}h", raw)
        up = [genes[v - 1] for v in vals if v > 0 and (v - 1) < len(genes)]
        dn = [genes[(-v) - 1] for v in vals if v < 0 and ((-v) - 1) < len(genes)]
        return up, dn
    return [], []


def extract_dose_um(pert: dict, label: str) -> str:
    doses = pert.get("doses")
    if isinstance(doses, list) and doses:
        return str(doses[0]).strip()
    if pert.get("dose"):
        return str(pert["dose"]).strip()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(?:uM|µM)", label, re.I)
    return f"{m.group(1)} uM" if m else "unknown"


def analyze_cohort(cohort_id: str, title: str, description: str, records: list[dict]) -> dict:
    n = len(records)
    n_pairs = n * (n - 1) // 2

    # Background frequency at K=20 (primary) and per-K
    bg_by_k = {}
    bg_table_k20 = []
    bg_lookup_k20 = {}

    for k in CUTOFFS:
        counts = Counter()
        for r in records:
            for g in r["up"][:k]:
                counts[f"+{g}"] += 1
            for g in r["dn"][:k]:
                counts[f"-{g}"] += 1
        bg_set = {sg for sg, c in counts.items() if (c / max(1, n)) >= BG_THRESHOLD}
        bg_by_k[k] = bg_set

        if k == 20:
            for sg, c in counts.most_common(40):
                pct = round(100.0 * c / max(1, n), 1)
                if pct >= 25.0:
                    bg_table_k20.append({
                        "signed_gene": sg,
                        "gene": sg[1:],
                        "direction": "up" if sg.startswith("+") else "down",
                        "count": c,
                        "total": n,
                        "pct": pct,
                        "is_high_bg": (c / max(1, n)) >= BG_THRESHOLD,
                    })
                    bg_lookup_k20[sg] = {"count": c, "total": n, "pct": pct}

    cutoffs_out = {}
    for k in CUTOFFS:
        bg_set = bg_by_k[k]
        for filtered in (False, True):
            key = f"k{k}_{'filtered' if filtered else 'raw'}"
            sets = []
            for r in records:
                s = {f"+{g}" for g in r["up"][:k]} | {f"-{g}" for g in r["dn"][:k]}
                if filtered:
                    s -= bg_set
                sets.append(s)

            overlaps = []
            pair_rows = []
            for i, j in combinations(range(n), 2):
                shared = sets[i] & sets[j]
                cnt = len(shared)
                overlaps.append(cnt)
                pair_rows.append((cnt, i, j, shared))

            if overlaps:
                overlaps_sorted = sorted(overlaps)
                med = float(statistics.median(overlaps_sorted))
                mean_val = round(float(statistics.mean(overlaps_sorted)), 2)
                p90 = overlaps_sorted[int(0.90 * (len(overlaps_sorted) - 1))]
                p99 = overlaps_sorted[int(0.99 * (len(overlaps_sorted) - 1))]
                max_val = overlaps_sorted[-1]
            else:
                med = mean_val = p90 = p99 = max_val = 0

            pair_rows.sort(key=lambda x: (-x[0], records[x[1]]["label"], records[x[2]]["label"]))
            top_pairs = []
            for cnt, i, j, shared in pair_rows[:15]:
                ra, rb = records[i], records[j]
                # Order shared genes by average rank across A and B
                def avg_rank(sg: str) -> float:
                    g = sg[1:]
                    lst_a = ra["up"] if sg.startswith("+") else ra["dn"]
                    lst_b = rb["up"] if sg.startswith("+") else rb["dn"]
                    ia = lst_a.index(g) + 1 if g in lst_a else k + 1
                    ib = lst_b.index(g) + 1 if g in lst_b else k + 1
                    return 0.5 * (ia + ib)

                shared_up = sorted([sg[1:] for sg in shared if sg.startswith("+")], key=lambda g: avg_rank(f"+{g}"))
                shared_dn = sorted([sg[1:] for sg in shared if sg.startswith("-")], key=lambda g: avg_rank(f"-{g}"))
                top_pairs.append({
                    "task_a": ra["id"],
                    "label_a": ra["label"],
                    "drug_a": ra["drug"],
                    "task_b": rb["id"],
                    "label_b": rb["label"],
                    "drug_b": rb["drug"],
                    "shared_count": cnt,
                    "possible_max": 2 * k,
                    "ratio_vs_median": round(cnt / max(med, 0.5), 2),
                    "shared_up": shared_up,
                    "shared_down": shared_dn,
                })

            cutoffs_out[key] = {
                "k_per_direction": k,
                "filtered_bg_50pct": filtered,
                "bg_genes_removed": len(bg_set) if filtered else 0,
                "median": med,
                "mean": mean_val,
                "p90": p90,
                "p99": p99,
                "max": max_val,
                "top_pairs": top_pairs,
            }

    return {
        "cohort_id": cohort_id,
        "title": title,
        "description": description,
        "n_runs": n,
        "n_pairs": n_pairs,
        "receipt_ids": [r["id"] for r in records],
        "background_k20": bg_table_k20,
        "background_lookup_k20": bg_lookup_k20,
        "cutoffs": cutoffs_out,
    }


def main():
    tahoe_genes = json.loads(
        Path(r"C:\Users\harle\virtualcellathome\worker\public\assets\data\tahoe_genes.json").read_text(encoding="utf-8")
    )
    print(f"Fetching live published tasks from {API_BASE}/api/atlas ...")
    atlas = fetch_json(f"{API_BASE}/api/atlas?limit=500")
    tasks = atlas.get("tasks") or atlas.get("results") or []
    print(f"Fetched {len(tasks)} published tasks. Fetching A549 single-drug receipts in parallel...")

    a549_candidates = [
        t for t in tasks
        if str(t.get("cell_context", "")).upper() == "A549"
        and str(t.get("perturbation_type", "")).lower() == "drug"
    ]

    from concurrent.futures import ThreadPoolExecutor

    def fetch_detail(t_summary: dict):
        try:
            return fetch_json(f"{API_BASE}/api/atlas/{urllib.request.quote(t_summary['id'])}")
        except Exception:
            return None

    with ThreadPoolExecutor(max_workers=12) as ex:
        details = [d for d in ex.map(fetch_detail, a549_candidates) if d]

    a549_all = []
    a549_5um = []
    for t in details:
        b64 = t.get("consensus_stage1_b64") or t.get("stage1_b64")
        if not b64:
            continue
        up, dn = unpack_stage1_int16_gz(b64, tahoe_genes)
        if len(up) < 10 or len(dn) < 10:
            continue
        pert = t.get("perturbation") or {}
        if isinstance(pert, str):
            try:
                pert = json.loads(pert)
            except Exception:
                pert = {}
        label = t.get("label") or pert.get("label") or t["id"]
        drugs = pert.get("drugs") or ([pert["drug"]] if pert.get("drug") else [])
        drug = drugs[0] if drugs else label.split("(")[0].strip()
        dose = extract_dose_um(pert, label)
        rec = {
            "id": t["id"],
            "label": label,
            "drug": drug,
            "dose": dose,
            "up": up,
            "dn": dn,
        }
        a549_all.append(rec)
        if dose.lower().replace(" ", "") in ("5um", "5.0um", "5µm"):
            a549_5um.append(rec)

    print(f"Parsed {len(a549_all)} A549 single-drug runs ({len(a549_5um)} at 5 uM).")

    cohorts = []
    if len(a549_5um) >= 5:
        cohorts.append(
            analyze_cohort(
                "a549-5um",
                f"A549 Lung Cancer · 5 uM Single-Drug Panel ({len(a549_5um)} Runs)",
                "Comparable single-drug runs in A549 at uniform 5 uM concentration using the same cached Tahoe control baseline.",
                a549_5um,
            )
        )
    if len(a549_all) >= 5:
        cohorts.append(
            analyze_cohort(
                "a549-all",
                f"A549 Lung Cancer · All Single-Drug Doses ({len(a549_all)} Runs)",
                "All published A549 single-drug runs across concentrations (0.5 uM, 1 uM, 2 uM, 5 uM, etc.) on the cached Tahoe control baseline.",
                a549_all,
            )
        )

    out = {
        "schema": "vcah-cohort-findings-v1",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_api": f"{API_BASE}/api/atlas",
        "method": "Deterministic signed-gene top-K overlap (K=10, 20, 40 per direction) with >=50% panel-background sensitivity filtering",
        "cohorts": cohorts,
    }
    out_path = Path(r"C:\Users\harle\virtualcellathome\worker\public\assets\data\cohort_findings.json")
    out_path.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")

    # Print crisp verification summary
    for c in cohorts:
        k20_raw = c["cutoffs"]["k20_raw"]
        k20_flt = c["cutoffs"]["k20_filtered"]
        k10_flt = c["cutoffs"]["k10_filtered"]
        k40_flt = c["cutoffs"]["k40_filtered"]
        print(f"\n=== {c['title']} ({c['n_pairs']} pairs) ===")
        if c["background_k20"]:
            top_bg = c["background_k20"][0]
            print(f"  Top background gene (K=20): {top_bg['signed_gene']} in {top_bg['count']}/{top_bg['total']} ({top_bg['pct']}%)")
        if k20_raw["top_pairs"]:
            p = k20_raw["top_pairs"][0]
            print(f"  K=20 RAW top pair:      {p['drug_a']} / {p['drug_b']} -> {p['shared_count']}/40 (median={k20_raw['median']})")
        if k20_flt["top_pairs"]:
            p = k20_flt["top_pairs"][0]
            print(f"  K=20 FILTERED top pair: {p['drug_a']} / {p['drug_b']} -> {p['shared_count']}/40 (median={k20_flt['median']})")
        if k10_flt["top_pairs"]:
            p = k10_flt["top_pairs"][0]
            print(f"  K=10 FILTERED top pair: {p['drug_a']} / {p['drug_b']} -> {p['shared_count']}/20 (median={k10_flt['median']})")
        if k40_flt["top_pairs"]:
            p = k40_flt["top_pairs"][0]
            print(f"  K=40 FILTERED top pair: {p['drug_a']} / {p['drug_b']} -> {p['shared_count']}/80 (median={k40_flt['median']})")


if __name__ == "__main__":
    main()
