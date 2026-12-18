"""
Scikit-learn Random Forest training script for AgriSmart AI.
Loads ../data/crop_recommendation_dataset.csv, validates & cleans records,
performs a stratified 80/20 split, trains a RandomForestClassifier,
computes evaluation metrics, and serializes the model artifact.
"""

from pathlib import Path
import json
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import train_test_split

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
MODEL_VERSION = "rf-sklearn-1.0.0"


def train_model(csv_path: Path, artifact_dir: Path) -> dict:
    df = pd.read_csv(csv_path)
    df = df.dropna(subset=FEATURES + ["label"]).drop_duplicates()
    df = df[(df["ph"] >= 3.5) & (df["ph"] <= 9.5)]

    X = df[FEATURES]
    y = df["label"].astype(str)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        random_state=42,
    )
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)
    labels = sorted(y.unique().tolist())
    acc = float(accuracy_score(y_test, y_pred))
    prec, rec, f1, _ = precision_recall_fscore_support(
        y_test, y_pred, average="macro", zero_division=0
    )
    cm = confusion_matrix(y_test, y_pred, labels=labels).tolist()

    artifact_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(clf, artifact_dir / "rf_model.joblib")

    metrics = {
        "modelVersion": MODEL_VERSION,
        "datasetRows": int(len(df)),
        "trainRows": int(len(X_train)),
        "testRows": int(len(X_test)),
        "accuracy": round(acc, 4),
        "macroPrecision": round(float(prec), 4),
        "macroRecall": round(float(rec), 4),
        "macroF1": round(float(f1), 4),
        "labels": labels,
        "confusionMatrix": cm,
        "featureImportances": {
            feat: round(float(imp), 4)
            for feat, imp in zip(FEATURES, clf.feature_importances_)
        },
        "classificationReport": classification_report(y_test, y_pred, output_dict=True),
    }

    (artifact_dir / "metrics.json").write_text(json.dumps(metrics, indent=2))
    return metrics


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    report = train_model(
        root / "data" / "crop_recommendation_dataset.csv",
        root / "backend" / "app" / "ml" / "artifacts",
    )
    print(f"Trained {MODEL_VERSION}: test accuracy = {report['accuracy']:.2%}")
