"""
PhishDetect - Random Forest Training & Evaluation Script (scikit-learn)
Trains on dataset/phishing_urls.csv using the exact same feature extraction
used by app.py during inference. Saves model.joblib and metrics.json.
"""

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split

from feature_extraction import FEATURE_ORDER, extract_features, features_to_vector

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset" / "phishing_urls.csv"
MODEL_PATH = BASE_DIR / "model.joblib"
METRICS_PATH = BASE_DIR / "metrics.json"
MODEL_VERSION = "rf-phishdetect-v1.0"


def main() -> None:
    df = pd.read_csv(DATASET_PATH)
    df = df.dropna(subset=["url", "label"]).drop_duplicates(subset=["url"])

    feature_rows = [features_to_vector(extract_features(str(u))) for u in df["url"]]
    X = np.array(feature_rows, dtype=float)
    y = df["label"].astype(int).to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()

    metrics = {
        "modelVersion": MODEL_VERSION,
        "algorithm": "RandomForestClassifier (scikit-learn)",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "datasetSize": int(len(df)),
        "trainSize": int(len(X_train)),
        "testSize": int(len(X_test)),
        "numTrees": 100,
        "maxDepth": 10,
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
        "f1Score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
        "confusionMatrix": {
            "trueNegative": int(tn),
            "falsePositive": int(fp),
            "falseNegative": int(fn),
            "truePositive": int(tp),
        },
        "featureImportance": sorted(
            [
                {"feature": feat, "importance": round(float(imp), 4)}
                for feat, imp in zip(FEATURE_ORDER, model.feature_importances_)
            ],
            key=lambda item: item["importance"],
            reverse=True,
        ),
    }

    joblib.dump(model, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print(f"Saved model to {MODEL_PATH}")
    print(f"Accuracy: {metrics['accuracy']:.4f} | F1: {metrics['f1Score']:.4f}")
    print(f"Confusion Matrix -> TN={tn}, FP={fp}, FN={fn}, TP={tp}")


if __name__ == "__main__":
    main()
