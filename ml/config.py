import os
from pydantic_settings import BaseSettings, SettingsConfigDict

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))

# ROOT_DIR = os.path.dirname(CURRENT_DIR)
# print(ROOT_DIR)

ENV_FILE_PATH = os.path.join(CURRENT_DIR, ".env")

class Settings(BaseSettings):
    EVERIKOBO_API_KEY: str = ""
    MIN_BASELINE_COUNT: int = 10
    REDIS_URL: str = "redis://localhost:6379/0"
    UPSTASH_REDIS_REST_URL: str = ""
    UPSTASH_REDIS_REST_TOKEN: str = ""
    REDIS_DRIVER: str = "default"

    # 4. Feed the absolute path directly to Pydantic
    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH, 
        env_file_encoding='utf-8', 
        extra='ignore'
    )

# Instantiate the settings object
settings = Settings()