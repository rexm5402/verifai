from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    redis_url: str = "redis://redis:6379"
    cache_ttl: int = 3600
    max_claims: int = 15

    class Config:
        env_file = ".env"


settings = Settings()
