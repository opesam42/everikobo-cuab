from repository.baseline_repo import BaselineRepository


def test_baseline_repo_update_and_drift():
    repo = BaselineRepository()
    category = "test_cat"

    for _ in range(30):
        repo.update_baseline(category, 0.4)

    b = repo.get_baseline(category)
    assert 0.39 < b["mean"].get() < 0.41

    # Simulate a massive drift (expense inflation to 0.8)
    # ADWIN should eventually catch this and reset
    for _ in range(100):
        repo.update_baseline(category, 0.8)

    b = repo.get_baseline(category)
    # After EWMean convergence or ADWIN reset, mean should be close to 0.8
    assert b["mean"].get() > 0.75


def test_dump_and_restore_state():
    repo = BaselineRepository()
    category = "dump_test_cat"

    for _ in range(10):
        repo.update_baseline(category, 0.5)

    dumped = repo.dump_state()
    assert len(dumped) == 1
    assert dumped[0]["category"] == category
    assert "mean" in dumped[0]
    assert "variance" in dumped[0]

    new_repo = BaselineRepository()
    new_repo.restore_state(dumped)

    restored_b = new_repo.get_baseline(category)
    assert restored_b["mean"].get() == dumped[0]["mean"]

    # Should still accept updates cleanly after restore
    new_repo.update_baseline(category, 0.6)
    updated_b = new_repo.get_baseline(category)
    assert updated_b["mean"].get() != dumped[0]["mean"]
