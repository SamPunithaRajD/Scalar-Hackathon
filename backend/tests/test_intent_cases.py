import json
import pathlib
import sys

import pytest

EVALUATION = pathlib.Path(__file__).resolve().parents[1] / "evaluation"
sys.path.insert(0, str(EVALUATION))

from score_intent import check

CASES = json.loads((EVALUATION / "intent_heldout.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", CASES, ids=[case["input"] for case in CASES])
def test_labelled_case(client, case):
    response = client.post("/api/intent/suggest", json={"transcript": case["input"]})
    assert response.status_code == 200
    body = response.json()
    assert check(case, body) == []
    assert body["confirmed"] is False
    assert all(item["requires_user_confirmation"] is True for item in body["suggestions"])
