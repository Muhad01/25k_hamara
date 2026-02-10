import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestRegressor

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "synthetic_outcomes.json"
MODEL_DIR = ROOT / "data" / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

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


def build_pipeline():
    cat_features = ["case_type"]
    num_features = [c for c in FEATURES if c not in cat_features]

    preprocess = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features),
            ("num", "passthrough", num_features),
        ]
    )

    model = RandomForestRegressor(random_state=42, n_estimators=300, max_depth=8)

    return Pipeline([
        ("preprocess", preprocess),
        ("model", model),
    ])


def train_target(df, target, out_name):
    X = df[FEATURES].copy()
    y = df[target].copy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    pipeline = build_pipeline()
    pipeline.fit(X_train, y_train)

    pred = pipeline.predict(X_test)
    mae = mean_absolute_error(y_test, pred)

    out_path = MODEL_DIR / out_name
    joblib.dump(pipeline, out_path)
    return {"target": target, "model_path": str(out_path), "mae": mae}


def main():
    if not DATA_PATH.exists():
        raise SystemExit(f"Missing data: {DATA_PATH}")

    df = pd.DataFrame(json.loads(DATA_PATH.read_text()))

    reports = []
    for target, filename in TARGETS.items():
        out_path = MODEL_DIR / filename
        if out_path.exists():
            reports.append({"target": target, "model_path": str(out_path), "skipped": True})
            continue
        reports.append(train_target(df, target, filename))

    report_path = MODEL_DIR / "outcome_training_report.json"
    report_path.write_text(json.dumps(reports, indent=2))
    print(f"Wrote {report_path}")


if __name__ == "__main__":
    main()
