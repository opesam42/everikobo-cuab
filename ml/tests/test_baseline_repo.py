import asyncio
import json
from unittest.mock import AsyncMock, MagicMock

from repository.baseline_repo import BaselineRepository, REDIS_KEY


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


def test_save_and_load_to_redis():
    repo = BaselineRepository()
    category = "redis_test_cat"

    for _ in range(10):
        repo.update_baseline(category, 0.55)

    dumped = repo.dump_state()
    mock_redis = MagicMock()
    mock_redis.set = AsyncMock()
    mock_redis.get = AsyncMock(return_value=json.dumps(dumped))
    repo._redis = mock_redis

    asyncio.run(repo.save_to_redis())
    mock_redis.set.assert_awaited_once_with(REDIS_KEY, json.dumps(dumped))

    repo.category_baselines.clear()
    asyncio.run(repo.load_from_redis())

    restored = repo.get_baseline(category)
    assert restored["mean"].get() == dumped[0]["mean"]
