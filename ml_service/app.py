"""
PhishDetect - Python Flask ML Prediction Service
Exposes:
  GET  /health
  POST /predict
Loads the trained Random Forest model once on startup (never retrains per request).
"""

import json
from pathlib import Path
from urllib.parse import urlparse

import joblib
import numpy as np
from flask import Flask, jsonify, request

from feature_extraction import extract_features, features_to_vector, normalize_url

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.joblib"
METRICS_PATH = BASE_DIR / "metrics.json"
MODEL_VERSION = "rf-phishdetect-v1.0"

app = Flask(__name__)

model = None
metrics = None
if MODEL_PATH.exists():
    model = joblib.load(MODEL_PATH)
if METRICS_PATH.exists():
    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))


@app.get("/health")
def health():
    return jsonify({
        "status": "ok" if model is not None else "model_missing",
        "modelVersion": MODEL_VERSION,
        "modelLoaded": model is not None,
    })


@app.post("/predict")
def predict():
    if model is None:
        return jsonify({
            "error": "Trained model file (model.joblib) not found. Run train_model.py first."
        }), 503

    payload = request.get_json(silent=True) or {}
    raw_url = payload.get("url", "")
    if not isinstance(raw_url, str) or not raw_url.strip():
        return jsonify({"error": "A non-empty URL string is required."}), 400

    normalized = normalize_url(raw_url)
    parsed = urlparse(normalized)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return jsonify({"error": "Only valid http:// or https:// URLs are allowed."}), 400

    features = extract_features(normalized)
    vector = np.array([features_to_vector(features)], dtype=float)

    probabilities = model.predict_proba(vector)[0]
    phishing_prob = float(probabilities[1])
    pred_class = 1 if phishing_prob >= 0.5 else 0

    if phishing_prob >= 0.72:
        risk_level = "High Risk"
    elif phishing_prob >= 0.42:
        risk_level = "Moderate Risk"
    else:
        risk_level = "Low Risk"

    return jsonify({
        "url": raw_url.strip(),
        "normalizedUrl": normalized,
        "domain": parsed.hostname.lower(),
        "prediction": (
            "Potentially Phishing" if pred_class == 1 else "Potentially Legitimate"
        ),
        "riskLevel": risk_level,
        "phishingProbability": round(phishing_prob, 4),
        "extractedFeatures": features,
        "modelVersion": MODEL_VERSION,
        "inferenceEngine": "python-flask",
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
