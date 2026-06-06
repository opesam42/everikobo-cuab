from ml.logger import logger
from sklearn.ensemble import IsolationForest
import numpy as np

def detect_revenue_anomaly(daily_revenues: list) -> dict:
    if len(daily_revenues) < 14:
        arr = np.array(daily_revenues)
        # Avoid slicing if only 1 item
        if len(arr) <= 1:
            return {"anomaly": False, "method": "zscore_fallback", "z_score": 0.0}
            
        mean_baseline = np.mean(arr[:-1])
        std_baseline = np.std(arr[:-1])

        if std_baseline == 0:
            return {
                "anomaly": float(daily_revenues[-1]) != float(mean_baseline),
                "method": "zscore_fallback"
            }

        z_score = (arr[-1] - mean_baseline) / std_baseline
        return {
            "anomaly": bool(z_score > 3.0),
            "z_score": round(float(z_score), 2),
            "method": "zscore_fallback"
        }

    try:
        arr = np.array(daily_revenues).reshape(-1, 1)
        model = IsolationForest(contamination=0.05, random_state=42)
        model.fit(arr)

        predictions = model.predict(arr)
        scores = model.decision_function(arr)

        latest_anomaly = predictions[-1] == -1

        return {
            "anomaly": bool(latest_anomaly),
            "anomaly_score": round(float(scores[-1]), 3),
            "severity": "HIGH" if scores[-1] < -0.15 else "MEDIUM",
            "method": "isolation_forest"
        }
    except Exception as e:
        # if Isolation Forest doesn't work, fall back to Z-Score
        logger.error(f"IsolationForest error, falling back to zscore: {e}")
        arr = np.array(daily_revenues)
        mean_baseline = np.mean(arr[:-1])
        std_baseline = np.std(arr[:-1])
        if std_baseline == 0:
            return {"anomaly": False, "method": "zscore_fallback_after_if_error"}
        z_score = (arr[-1] - mean_baseline) / std_baseline
        return {
            "anomaly": bool(z_score > 3.0),
            "z_score": round(float(z_score), 2),
            "method": "zscore_fallback_after_if_error"
        }