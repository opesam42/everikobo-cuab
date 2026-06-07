from river import stats, drift
import redis.asyncio as redis
import json
import asyncio
from logger import logger
from config import settings

REDIS_KEY = "baseline:state"

class BaselineRepository:
    def __init__(self):
        # In-memory store for running statistics
        self.category_baselines = {}
        self._redis: redis.Redis | None = None

    async def connect(self, redis_url: str = settings.REDIS_URL):
        try:
            client = redis.from_url(redis_url, ssl_cert_reqs=None, decode_responses=True)
            await client.ping()
            self._redis = client
            logger.info("Redis connected.")
        except Exception as e:
            logger.warning(f"Redis unavailable ({e}). Running without persistence.")
            self._redis = None

    async def close(self):
        if self._redis:
            await self._redis.aclose()

    # ---------- persistence ----------

    async def save_to_redis(self):
        """Persist current in-memory state to Redis."""
        if not self._redis:
            return
        state = self.dump_state()
        # Use a short timeout when writing on shutdown so a flaky/slow
        # Redis connection doesn't block the application from exiting.
        try:
            await asyncio.wait_for(
                self._redis.set(REDIS_KEY, json.dumps(state)),
                timeout=2.0
            )
        except asyncio.TimeoutError:
            logger.warning("Timeout while saving baseline state to Redis; skipping save.")
        except Exception as e:
            logger.exception(f"Failed to save baseline state to Redis: {e}")

    async def load_from_redis(self):
        """Restore state from Redis on startup."""
        if not self._redis:
            return
        try:
            raw = await self._redis.get(REDIS_KEY)
            if raw:
                self.restore_state(json.loads(raw))
        except Exception as e:
            logger.warning(f"Could not load state from Redis ({e}). Starting fresh.")
        
    def _init_category(self, category: str):
        if category not in self.category_baselines:
            self.category_baselines[category] = {
                "mean": stats.EWMean(fading_factor=0.1),
                "var": stats.EWVar(fading_factor=0.1),
                "detector": drift.ADWIN(),
                "count": 0
            }
            
    def get_baseline(self, category: str):
        self._init_category(category)
        return self.category_baselines[category]
        
    def update_baseline(self, category: str, expense_ratio: float):
        self._init_category(category)
        b = self.category_baselines[category]
        
        b["mean"].update(expense_ratio)
        b["var"].update(expense_ratio)
        b["count"] += 1

        # Check for market drift
        detector = b["detector"]
        detector.update(expense_ratio)
        if detector.drift_detected:
            print(f"Market drift detected in {category} — resetting baseline")
            # Reset the baseline because market conditions have fundamentally changed
            self.category_baselines[category] = {
                "mean": stats.EWMean(fading_factor=0.1),
                "var": stats.EWVar(fading_factor=0.1),
                "detector": drift.ADWIN(),
                "count": 0
            }

    def dump_state(self) -> list:
        """
        Dumps the current state so Node.js can save it to PostgreSQL.
        """
        state = []
        for cat, b in self.category_baselines.items():
            mean_val = b["mean"].get()
            var_val = b["var"].get()
            
            state.append({
                "category": cat,
                "mean": mean_val if mean_val is not None else 0.0,
                "variance": var_val if var_val is not None else 0.0,
                "count": b["count"]
            })
        return state

    def restore_state(self, state_list: list):
        """
        Restores state from a Node.js payload on startup.
        """
        self.category_baselines.clear()
        for s in state_list:
            cat = s["category"]
            self._init_category(cat)
            b = self.category_baselines[cat]
            
            mean_val = s.get("mean", 0.0)
            
            # Re-initialize to clear any existing state
            b["mean"] = stats.EWMean(fading_factor=0.1)
            b["var"] = stats.EWVar(fading_factor=0.1)
            
            # The first update to an EW stat sets its initial value exactly.
            # We use the public API instead of reflection since River internals vary.
            b["mean"].update(mean_val)
            b["var"].update(mean_val)
            b["count"] = s.get("count", 0)

# Singleton instance for the app to use
repo = BaselineRepository()
