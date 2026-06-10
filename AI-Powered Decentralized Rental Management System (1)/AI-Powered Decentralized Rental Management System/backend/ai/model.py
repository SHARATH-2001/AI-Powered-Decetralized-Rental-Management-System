"""
ai/model.py — Tenant scoring model for ResiRent.

Uses a weighted scoring formula (with optional scikit-learn pipeline)
to produce a 0–100 score indicating rental reliability.

Scoring factors:
  - Monthly income    (40% weight)
  - Credit score      (40% weight)
  - Rental history    (20% weight)

Recommendation thresholds:
  - 70–100  → Approved
  - 45–69   → Risky
  - 0–44    → Reject
"""

import numpy as np
from sklearn.preprocessing import MinMaxScaler


# ─── Normalisation ranges (min, max per feature) ─────────────────────────────
INCOME_RANGE = (0, 20000)          # Monthly income USD
CREDIT_RANGE = (300, 850)          # FICO score range
HISTORY_RANGE = (0, 10)            # Years of rental history (capped at 10)

WEIGHTS = {
    "income": 0.40,
    "credit_score": 0.40,
    "rental_history": 0.20,
}


def _normalise(value: float, min_val: float, max_val: float) -> float:
    """Linearly normalise a value to [0, 1] range, clamped."""
    clamped = max(min_val, min(max_val, value))
    return (clamped - min_val) / (max_val - min_val)


def predict_tenant_score(data: dict) -> dict:
    """
    Predict a tenant's reliability score.

    Parameters
    ----------
    data : dict
        Keys: income (float), credit_score (int), rental_history_years (int)

    Returns
    -------
    dict with keys:
        score           (float, 0–100)
        recommendation  (str: "Approved" | "Risky" | "Reject")
        details         (dict with per-feature normalised scores)
    """
    income = float(data.get("income", 0))
    credit_score = float(data.get("credit_score", 300))
    rental_history = float(data.get("rental_history_years", 0))

    # Normalise each feature to [0, 1]
    norm_income = _normalise(income, *INCOME_RANGE)
    norm_credit = _normalise(credit_score, *CREDIT_RANGE)
    norm_history = _normalise(rental_history, *HISTORY_RANGE)

    # Weighted composite score (0–1), then scale to 0–100
    raw_score = (
        norm_income * WEIGHTS["income"]
        + norm_credit * WEIGHTS["credit_score"]
        + norm_history * WEIGHTS["rental_history"]
    )
    score = round(raw_score * 100, 2)

    # Recommendation thresholds
    if score >= 70:
        recommendation = "Approved"
    elif score >= 45:
        recommendation = "Risky"
    else:
        recommendation = "Reject"

    return {
        "score": score,
        "recommendation": recommendation,
        "details": {
            "income_score": round(norm_income * 100, 2),
            "credit_score_normalised": round(norm_credit * 100, 2),
            "history_score": round(norm_history * 100, 2),
        },
    }


# ─── Optional: scikit-learn pipeline (for future ML expansion) ────────────────
def build_mock_training_data():
    """
    Generate mock training data for demonstrating scikit-learn integration.
    In production, replace with real historical rental data.
    """
    np.random.seed(42)
    n = 500
    income = np.random.uniform(1000, 15000, n)
    credit = np.random.randint(300, 850, n)
    history = np.random.randint(0, 10, n)

    # Synthetic label: good tenant if score >= 60
    labels = []
    for i in range(n):
        s = predict_tenant_score({
            "income": income[i],
            "credit_score": credit[i],
            "rental_history_years": history[i],
        })["score"]
        labels.append(1 if s >= 60 else 0)

    X = np.column_stack([income, credit, history])
    y = np.array(labels)
    return X, y


if __name__ == "__main__":
    # Quick smoke test
    test_cases = [
        {"income": 8000, "credit_score": 720, "rental_history_years": 5},
        {"income": 2000, "credit_score": 480, "rental_history_years": 1},
        {"income": 500,  "credit_score": 310, "rental_history_years": 0},
    ]
    for tc in test_cases:
        result = predict_tenant_score(tc)
        print(f"Input: {tc}")
        print(f"  Score: {result['score']}  ->  {result['recommendation']}")
        print(f"  Details: {result['details']}\n")
