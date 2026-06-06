from services.fraud_service import check_velocity_triangulation
from models import DigitalPaymentSource


def test_velocity_triangulation_no_sources():
    result = check_velocity_triangulation(10000, [])
    assert result["checked"] is False
    assert result["reason"] == "no_digital_sources_provided"
    assert result["penalty"] == 1.0


def test_velocity_triangulation_insufficient_history():
    # max(days_with_data) = 5 < 7 → insufficient_digital_history
    sources = [DigitalPaymentSource(provider="squad", daily_avg=5000, days_with_data=5)]
    result = check_velocity_triangulation(10000, sources)
    assert result["checked"] is False
    assert result["reason"] == "insufficient_digital_history"
    assert result["penalty"] == 1.0


def test_velocity_triangulation_zero_notebook():
    sources = [DigitalPaymentSource(provider="squad", daily_avg=5000, days_with_data=10)]
    result = check_velocity_triangulation(0, sources)
    assert result["checked"] is False
    assert result["reason"] == "zero_notebook_revenue"
    assert result["penalty"] == 1.0


def test_velocity_triangulation_high_deviation():
    # notebook=20000, digital=2000 → deviation = (20000-2000)/20000 = 0.90 → HIGH
    sources = [DigitalPaymentSource(provider="squad", daily_avg=2000, days_with_data=10)]
    result = check_velocity_triangulation(20000, sources)
    assert result["checked"] is True
    assert result["anomaly"] is True
    assert result["severity"] == "HIGH"
    assert result["penalty"] == 0.70
    assert result["deviation"] == 0.9


def test_velocity_triangulation_medium_deviation():
    # notebook=20000, digital=4000 → deviation = 0.80 → MEDIUM
    sources = [DigitalPaymentSource(provider="squad", daily_avg=4000, days_with_data=10)]
    result = check_velocity_triangulation(20000, sources)
    assert result["checked"] is True
    assert result["anomaly"] is True
    assert result["severity"] == "MEDIUM"
    assert result["penalty"] == 0.85
    assert result["deviation"] == 0.8


def test_velocity_triangulation_no_anomaly():
    # notebook=20000, digital=10000 → deviation = 0.50 → no flag
    sources = [DigitalPaymentSource(provider="squad", daily_avg=10000, days_with_data=10)]
    result = check_velocity_triangulation(20000, sources)
    assert result["checked"] is True
    assert result["anomaly"] is False
    assert result["penalty"] == 1.0
    assert result["deviation"] == 0.5


def test_velocity_triangulation_combined_sources():
    # notebook=20000, squad=1000 + mono=3000 → combined=4000 → deviation=0.80 → MEDIUM
    sources = [
        DigitalPaymentSource(provider="squad", daily_avg=1000, days_with_data=10),
        DigitalPaymentSource(provider="mono", daily_avg=3000, days_with_data=8),
    ]
    result = check_velocity_triangulation(20000, sources)
    assert result["checked"] is True
    assert result["anomaly"] is True
    assert result["severity"] == "MEDIUM"
    assert result["penalty"] == 0.85
    assert result["deviation"] == 0.8
    assert result["combined_digital_avg"] == 4000
    assert result["sources_used"]["squad"] == 1000
    assert result["sources_used"]["mono"] == 3000
