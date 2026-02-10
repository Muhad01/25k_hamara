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
    "hearing_duration_minutes": "hearing_duration_model.joblib",
    "num_hearings": "num_hearings_model.joblib",
}


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/predict_model.py <target>", file=sys.stderr)
        sys.exit(1)

    target = sys.argv[1]
    if target not in TARGETS:
        print(f"Unknown target: {target}", file=sys.stderr)
        sys.exit(1)

    payload = json.loads(sys.stdin.read())

    model_path = MODEL_DIR / TARGETS[target]
    if not model_path.exists():
        print(f"Missing model file: {model_path}", file=sys.stderr)
        sys.exit(1)

    model = joblib.load(model_path)

    row = {k: payload.get(k) for k in FEATURES}
    df = pd.DataFrame([row])
    pred = model.predict(df)[0]

    print(json.dumps({"target": target, "prediction": float(pred)}))


if __name__ == "__main__":
    main()
