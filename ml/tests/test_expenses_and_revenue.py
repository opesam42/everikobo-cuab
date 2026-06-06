import types
from repository.baseline_repo import repo
import services.fraud_service as fraud_service
from services.fraud_service import (
    check_expense_anomaly,
    detect_revenue_anomaly,
    group_into_sessions,
)


def setup_function():
    # Clear in-memory baselines before each test
    repo.category_baselines.clear()


def test_insufficient_baseline_count():
    fraud_service.MIN_BASELINE_COUNT = 5
    repo.category_baselines.clear()

    res = check_expense_anomaly(1000, 200, category="test_cat")
    assert res["anomaly"] is False
    assert res["reason"] == "insufficient_baseline_data"


def test_non_anomalous_updates_increment_count():
    fraud_service.MIN_BASELINE_COUNT = 1
    repo.category_baselines.clear()

    # Seed baseline to have an existing mean and count
    for _ in range(5):
        repo.update_baseline("cat", 0.5)

    b_before = repo.get_baseline("cat")
    before_count = b_before["count"]

    # supply a non-anomalous ratio close to 0.5 (0.4)
    res = check_expense_anomaly(1000, 400, category="cat")
    assert res["anomaly"] is False

    b_after = repo.get_baseline("cat")
    assert b_after["count"] == before_count + 1


def test_anomalous_expense_flagged():
    fraud_service.MIN_BASELINE_COUNT = 1
    repo.category_baselines.clear()
    for _ in range(10):
        repo.update_baseline("cat2", 0.2)

    res = check_expense_anomaly(1000, 900, category="cat2")
    assert res["anomaly"] is True
    assert res["flag"] == "expense_inflation"


def test_detect_revenue_zscore_fallback_single_and_two():
    r = detect_revenue_anomaly([100])
    assert r["anomaly"] is False
    assert r["method"].startswith("zscore")

    r2 = detect_revenue_anomaly([100, 100])
    assert r2["method"].startswith("zscore")


def test_group_into_sessions_splits_on_gap():
    Record = types.SimpleNamespace
    a = Record(uploaded_at="2026-01-01T00:00:00Z", transaction_date="2026-01-01T00:00:00Z")
    b = Record(uploaded_at="2026-01-01T00:05:00Z", transaction_date="2026-01-01T00:05:00Z")
    c = Record(uploaded_at="2026-01-01T00:40:00Z", transaction_date="2026-01-01T00:40:00Z")

    sessions = group_into_sessions([c, b, a], gap_minutes=10)
    assert len(sessions) == 2
    # one session should contain the two close records
    sizes = sorted([len(s) for s in sessions])
    assert sizes == [1, 2]
