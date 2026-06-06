from fastapi.testclient import TestClient
from main import app
from auth.auth import verify_api_key

client = TestClient(app)
app.dependency_overrides[verify_api_key] = lambda: "test_key"


def test_fraud_endpoint_no_anomaly():
    payload = {
        "trader_id": "T200",
        "daily_revenues": [100.0] * 14,
        "total_revenue": 1000.0,
        "total_expenses": 200.0,
        "upload_history": [
            {
                "transaction_date": "2026-06-01T00:00:00Z",
                "uploaded_at": "2026-06-01T00:05:00Z"
            }
        ],
        "notebook_revenue_daily_avg": 20000.0,
        "digital_payment_sources": [
            {
                "provider": "mono",
                "daily_avg": 10000.0,
                "days_with_data": 10
            }
        ]
    }

    response = client.post("/fraud-check", json=payload)
    assert response.status_code == 200

    data = response.json()
    assert data["trader_id"] == "T200"
    assert data["expense_anomaly"] is False
    assert data["expense_flag"] == "ok"
    assert data["integrity_score"] == 1.0
    assert data["penalty_multiplier"] == 1.0
    assert data["flag_count"] == 0
    assert data["fraud_flags"] == []


def test_fraud_endpoint_detects_velocity_anomaly():
    payload = {
        "trader_id": "T201",
        "daily_revenues": [100.0] * 14,
        "total_revenue": 1200.0,
        "total_expenses": 300.0,
        "upload_history": [
            {
                "transaction_date": "2026-06-01T00:00:00Z",
                "uploaded_at": "2026-06-01T00:05:00Z"
            }
        ],
        "notebook_revenue_daily_avg": 20000.0,
        "digital_payment_sources": [
            {
                "provider": "mono",
                "daily_avg": 1000.0,
                "days_with_data": 10
            }
        ]
    }

    response = client.post("/fraud-check", json=payload)
    assert response.status_code == 200

    data = response.json()
    assert data["trader_id"] == "T201"
    assert data["expense_anomaly"] is False
    assert data["penalty_multiplier"] == 0.7
    assert data["flag_count"] == 1
    assert any(flag["type"] == "digital_inflation" for flag in data["fraud_flags"])
