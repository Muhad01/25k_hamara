import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "synthetic_cases.json"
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
    "hearing_duration_minutes": "hearing_duration_model.joblib",
    "num_hearings": "num_hearings_model.joblib",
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

    model = RandomForestRegressor(random_state=42)

    pipeline = Pipeline([
        ("preprocess", preprocess),
        ("model", model),
    ])

    param_grid = {
        "model__n_estimators": [200, 400],
        "model__max_depth": [6, 10, None],
        "model__min_samples_split": [2, 5],
        "model__min_samples_leaf": [1, 2],
    }

    return pipeline, param_grid


def train_target(df, target, out_name):
    X = df[FEATURES].copy()
    y = df[target].copy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    pipeline, param_grid = build_pipeline()

    grid = GridSearchCV(
        pipeline,
        param_grid=param_grid,
        scoring="neg_mean_absolute_error",
        cv=5,
        n_jobs=-1,
    )

    grid.fit(X_train, y_train)

    best_model = grid.best_estimator_
    pred = best_model.predict(X_test)
    mae = mean_absolute_error(y_test, pred)

    out_path = MODEL_DIR / out_name
    joblib.dump(best_model, out_path)

    return {
        "target": target,
        "model_path": str(out_path),
        "mae": mae,
        "best_params": grid.best_params_,
    }


def main():
    if not DATA_PATH.exists():
        raise SystemExit(f"Missing data: {DATA_PATH}")

    df = pd.DataFrame(json.loads(DATA_PATH.read_text()))

    reports = []
    for target, filename in TARGETS.items():
        out_path = MODEL_DIR / filename
        if out_path.exists():
            reports.append({
                "target": target,
                "model_path": str(out_path),
                "skipped": True,
            })
            continue
        reports.append(train_target(df, target, filename))

    report_path = MODEL_DIR / "training_report.json"
    report_path.write_text(json.dumps(reports, indent=2))
    print(f"Wrote {report_path}")


if __name__ == "__main__":
    main()
