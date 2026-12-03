"""
VirtualCellAtHome — CC BY 4.0 Importer for @TheMemeticist's CellGemma Open Repurposing Dataset
Public Identity: @advancedsuperintelligence | License: 0BSD (code) / CC0-1.0 (VCAH data)

Imports all public fast-screen tables from github.com/TheMemeticist/cellgemma-open-repurposing
into a compact, zero-egress, explicitly attributed `external_fast_screen` tier asset:
  worker/public/assets/data/external_memeticist_v1.json

Preserves full CC BY 4.0 attribution, pinned commit SHA, file SHA-256 digests, and explicit
separation from VirtualCellAtHome's full 8,192-token ExpressionDecoder runs and wet-lab ground truth.
"""
import csv
import hashlib
import io
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO = "TheMemeticist/cellgemma-open-repurposing"
HEADERS = {"User-Agent": "VirtualCellAtHome-ExternalImporter/1.0"}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def parse_csv_bytes(raw: bytes) -> list[dict[str, str]]:
    text = raw.decode("utf-8", errors="replace")
    return list(csv.DictReader(io.StringIO(text)))


def to_num(val: str | None) -> float | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("nan", "none", "null", ""):
        return None
    try:
        return round(float(s), 3)
    except ValueError:
        return None


def main() -> None:
    # 1. Pin exact HEAD commit SHA of upstream repo
    commit_info = json.loads(fetch_bytes(f"https://api.github.com/repos/{REPO}/commits/main").decode("utf-8"))
    commit_sha = commit_info["sha"]
    commit_date = commit_info["commit"]["committer"]["date"]
    raw_base = f"https://raw.githubusercontent.com/{REPO}/{commit_sha}/data"
    print(f"Pinned {REPO} @ {commit_sha[:12]} ({commit_date})", flush=True)

    files_to_fetch = [
        "screened_offpatent_library.csv",
        "generics_pan_oncology_192subtypes.csv",
        "generics_pan_oncology_18dimensions.csv",
        "generics_longcovid_primary_9endotypes.csv",
        "cell_lines_435_depmap_192subtypes_reference.csv",
        "cell_lines_36_reference.csv",
        "disease_signatures_reference.csv",
    ]

    raw_blobs: dict[str, bytes] = {}
    file_hashes: dict[str, str] = {}
    for fname in files_to_fetch:
        blob = fetch_bytes(f"{raw_base}/{fname}")
        raw_blobs[fname] = blob
        file_hashes[fname] = hashlib.sha256(blob).hexdigest()
        print(f"  Fetched {fname} ({len(blob):,} B, sha256={file_hashes[fname][:12]})", flush=True)

    # 2. Parse screened_offpatent_library.csv (compounds × 12 cancer programs)
    screened_rows = parse_csv_bytes(raw_blobs["screened_offpatent_library.csv"])
    cancer_cols = [c for c in (screened_rows[0].keys() if screened_rows else []) if c.startswith("cancer_")]
    screened_compact = []
    for r in screened_rows:
        name = (r.get("generic_name") or r.get("drug") or r.get("drug_name") or r.get("name") or "").strip()
        if not name:
            continue
        scores = {}
        for col in cancer_cols:
            v = to_num(r.get(col))
            if v is not None:
                scores[col.replace("cancer_", "")] = v
        best_prog = max(scores.items(), key=lambda kv: kv[1]) if scores else (None, None)
        screened_compact.append({
            "drug": name,
            "smiles": (r.get("canonical_smiles") or "").strip(),
            "best_program": best_prog[0],
            "best_score": best_prog[1],
            "scores": scores,
        })
    screened_compact.sort(key=lambda x: -(x["best_score"] if x["best_score"] is not None else -9999.0))

    # 3. Parse 192-subtype pan-oncology generics
    subtypes_rows = parse_csv_bytes(raw_blobs["generics_pan_oncology_192subtypes.csv"])
    subtypes_compact = []
    for r in subtypes_rows[:250]:
        subtypes_compact.append({k: (to_num(v) if to_num(v) is not None else v) for k, v in r.items() if v is not None and str(v).strip() != ""})

    # 4. Parse 18-dimension pan-oncology generics
    dim18_rows = parse_csv_bytes(raw_blobs["generics_pan_oncology_18dimensions.csv"])
    dim18_compact = []
    for r in dim18_rows[:250]:
        dim18_compact.append({k: (to_num(v) if to_num(v) is not None else v) for k, v in r.items() if v is not None and str(v).strip() != ""})

    # 5. Parse Long-COVID 9-endotype primary cells
    lc_rows = parse_csv_bytes(raw_blobs["generics_longcovid_primary_9endotypes.csv"])
    lc_compact = []
    for r in lc_rows[:200]:
        lc_compact.append({k: (to_num(v) if to_num(v) is not None else v) for k, v in r.items() if v is not None and str(v).strip() != ""})

    # 6. Parse 435 DepMap cell lines across 192 subtypes
    cells435_rows = parse_csv_bytes(raw_blobs["cell_lines_435_depmap_192subtypes_reference.csv"])
    subtypes_set = sorted({(r.get("subtype_name") or r.get("primary_disease") or "").strip() for r in cells435_rows if (r.get("subtype_name") or r.get("primary_disease"))})

    # 7. Parse 12-cancer disease signatures
    sigs_rows = parse_csv_bytes(raw_blobs["disease_signatures_reference.csv"])

    payload = {
        "schema": "vcah-external-fast-screen-v1",
        "evidence_tier": "external_fast_screen",
        "tier_description": "High-speed approximate logit-screen predictions imported from an external CC BY 4.0 source (DepMap 24Q4 bulk baseline). Probabilistic leads only — NOT full CellGemma 8,192-token verification, NOT wet-lab ground truth, and NOT clinical safety evidence.",
        "imported_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "attribution": {
            "creator": "@TheMemeticist",
            "work": "CellGemma Open Repurposing",
            "repo_url": f"https://github.com/{REPO}",
            "commit_sha": commit_sha,
            "commit_date": commit_date,
            "license": "CC BY 4.0",
            "license_url": "https://creativecommons.org/licenses/by/4.0/",
            "file_sha256": file_hashes,
        },
        "counts": {
            "screened_offpatent_compounds": len(screened_compact),
            "cancer_programs_12": len(cancer_cols),
            "pan_oncology_192subtype_rows": len(subtypes_rows),
            "pan_oncology_18dim_rows": len(dim18_rows),
            "longcovid_9endotype_rows": len(lc_rows),
            "cell_lines_435": len(cells435_rows),
            "unique_subtypes": len(subtypes_set),
            "disease_signatures": len(sigs_rows),
        },
        "cancer_programs": [c.replace("cancer_", "") for c in cancer_cols],
        "screened_offpatent_library": screened_compact,
        "top_pan_oncology_192subtypes": subtypes_compact[:100],
        "top_pan_oncology_18dimensions": dim18_compact[:100],
        "top_longcovid_9endotypes": lc_compact[:80],
    }

    out_path = Path(__file__).resolve().parent.parent / "worker" / "public" / "assets" / "data" / "external_memeticist_v1.json"
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"\nWrote {out_path} ({out_path.stat().st_size:,} B)", flush=True)
    print(json.dumps(payload["counts"], indent=2), flush=True)


if __name__ == "__main__":
    main()
