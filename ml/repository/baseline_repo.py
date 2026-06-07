from river import stats, drift
import redis.asyncio as aioredis
import json
import asyncio
from logger import logger
from config import settings
from upstash_redis import Redis

REDIS_KEY = "baseline:state"

class BaselineRepository:
    def __init__(self):
        self.category_baselines = {}
        self._redis = None
        self._is_upstash = False

    async def connect(self, redis_url: str = settings.REDIS_URL):
        if settings.REDIS_DRIVER == "upstash_driver":
            self._redis = Redis(
                url=settings.UPSTASH_REDIS_REST_URL,
                token=settings.UPSTASH_REDIS_REST_TOKEN
            )
            self._is_upstash = True
            logger.info("Connected to Upstash Redis via REST")
        else:
            self._redis = aioredis.from_url(
                redis_url, ssl_cert_reqs=None, decode_responses=True
            )
            self._is_upstash = False
            logger.info("Connected to Redis via TCP")

    async def close(self):
        if self._redis and not self._is_upstash:
            await self._redis.aclose()

    async def save_to_redis(self):
        if not self._redis:
            return
        state = self.dump_state()
        try:
            if self._is_upstash:
                # Upstash REST client is synchronous
                self._redis.set(REDIS_KEY, json.dumps(state))
            else:
                await asyncio.wait_for(
                    self._redis.set(REDIS_KEY, json.dumps(state)),
                    timeout=2.0
                )
            logger.info(f"Saved {len(state)} baseline categories to Redis")
        except asyncio.TimeoutError:
            logger.warning("Timeout saving baseline state — skipping")
        except Exception as e:
            logger.exception(f"Failed to save baseline state: {e}")

    async def load_from_redis(self):
        if not self._redis:
            return
        try:
            if self._is_upstash:
                # Upstash REST client is synchronous
                raw = self._redis.get(REDIS_KEY)
            else:
                raw = await self._redis.get(REDIS_KEY)

            if raw:
                self.restore_state(json.loads(raw))
                logger.info(f"Restored {len(self.category_baselines)} baseline categories from Redis")
            else:
                logger.info("No saved baseline state found — starting fresh")
        except Exception as e:
            logger.exception(f"Failed to load baseline state: {e}")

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

        detector = b["detector"]
        detector.update(expense_ratio)
        if detector.drift_detected:
            last_known_mean = b["mean"].get() or 0.0
            logger.info(f"Market drift in {category} — resetting baseline. Last mean: {last_known_mean:.3f}")
            self.category_baselines[category] = {
                "mean": stats.EWMean(fading_factor=0.1),
                "var": stats.EWVar(fading_factor=0.1),
                "detector": drift.ADWIN(),
                "count": 0
            }
            self.category_baselines[category]["mean"].update(last_known_mean)

    def dump_state(self) -> list:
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
        self.category_baselines.clear()
        for s in state_list:
            cat = s["category"]
            self._init_category(cat)
            b = self.category_baselines[cat]
            mean_val = s.get("mean", 0.0)
            b["mean"] = stats.EWMean(fading_factor=0.1)
            b["var"] = stats.EWVar(fading_factor=0.1)
            b["mean"].update(mean_val)
            b["var"].update(mean_val)
            b["count"] = s.get("count", 0)

repo = BaselineRepository()