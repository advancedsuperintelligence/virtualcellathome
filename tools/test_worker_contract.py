"""
Client/Server Contract CI Test for VirtualCellAtHome Worker:
  1. Plural `blocks[]` and singular `block` lease normalization (`POST /api/blocks/lease`)
  2. `dose_um` -> `"<dose> uM"` normalization
  3. Durable `LocalOutbox` enqueue, deduplication, replay, and `mark_sent`
  4. Deterministic `make_attempt_id` idempotency keys
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "client"))
import virtualcell_worker as vw  # noqa: E402


def main() -> None:
    # 1. Plural blocks[] response (without top-level singular `block`)
    plural_resp = {
        "ok": True,
        "lease_id": "blklease_ci_01",
        "catalog_sha256": "deadbeef12345678",
        "blocks": [
            {
                "block_id": "logit-ACH-000681-b001",
                "cell_name": "A549",
                "drugs": [{"drug_name": "Metformin", "smiles": "CN(C)C(=N)NC(=N)N", "dose_um": 0.5, "pubchem_cid": 4091}],
            },
            {
                "block_id": "logit-ACH-000551-b001",
                "cell_name": "K562",
                "drugs": [{"drug_name": "Baclofen", "smiles": "NCC(CC(=O)O)C1=CC=C(Cl)C=C1", "dose_um": 5.0, "pubchem_cid": 2284}],
            },
        ],
    }
    parsed = vw._extract_all_leased_blocks(plural_resp)
    assert len(parsed) == 2, f"Expected 2 leased blocks, got {len(parsed)}"
    assert parsed[0][1] == "logit-ACH-000681-b001" and parsed[0][3] == "A549" and len(parsed[0][4]) == 1
    assert parsed[1][1] == "logit-ACH-000551-b001" and parsed[1][3] == "K562" and len(parsed[1][4]) == 1

    # 2. dose_um normalization
    norm = vw._normalize_drug_task(parsed[1][4][0], "tahoe", "K562")
    assert norm["drug"] == "Baclofen" and norm["dose"] == "5.0 uM", f"Unexpected normalized task: {norm}"

    # 3. Deterministic attempt_id + durable LocalOutbox lifecycle
    att1 = vw.make_attempt_id("gpu-scout", "task-1", "H4sIAAAA")
    att2 = vw.make_attempt_id("gpu-scout", "task-1", "H4sIAAAA")
    att3 = vw.make_attempt_id("gpu-scout", "task-2", "H4sIAAAA")
    assert att1 == att2 and att1 != att3 and att1.startswith("att_")

    with tempfile.TemporaryDirectory() as tmpdir:
        outbox = vw.LocalOutbox(Path(tmpdir) / "outbox.jsonl")
        outbox.enqueue({"attempt_id": att1, "task_id": "task-1", "stage1_b64": "H4sIAAAA"})
        outbox.enqueue({"attempt_id": att1, "task_id": "task-1", "stage1_b64": "H4sIAAAA"})  # dedup
        outbox.enqueue({"attempt_id": att3, "task_id": "task-2", "stage1_b64": "H4sIAAAA"})
        assert len(outbox.pending()) == 2
        outbox.mark_sent({att1})
        rem = outbox.pending()
        assert len(rem) == 1 and rem[0]["attempt_id"] == att3
        outbox.mark_sent({att3})
        assert len(outbox.pending()) == 0

    print("[PASS] Client/Server Block Contract (plural blocks[], dose_um) & LocalOutbox / attempt_id Idempotency")


if __name__ == "__main__":
    main()
