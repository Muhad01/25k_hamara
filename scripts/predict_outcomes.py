import json
import sys
from pathlib import Path

import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "data" / "models"

FEATURES = [
    "case_type",
    "citation_count",
    "word_count",
    "paragraph_count",
    "complexity_score",
    "adjournments_count",
]

TARGETS = {
    "settlement_probability": "settlement_model.joblib",
    "plaintiff_win_probability": "plaintiff_win_model.joblib",
    "appeal_probability": "appeal_model.joblib",
}


def main():
    payload = json.loads(sys.stdin.read())
    results = {}

    row = {k: payload.get(k) for k in FEATURES}
    df = pd.DataFrame([row])

    for target, fname in TARGETS.items():
        model_path = MODEL_DIR / fname
        if not model_path.exists():
            results[target] = None
            continue
        model = joblib.load(model_path)
        pred = model.predict(df)[0]
        results[target] = float(pred)

    print(json.dumps(results))


if __name__ == "__main__":
    main()
