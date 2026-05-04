import json
import hashlib
import redis
from app.config import settings


_client = None


def get_client():
    global _client
    if _client is None:
        try:
            _client = redis.from_url(settings.redis_url, decode_responses=True)
            _client.ping()
        except Exception:
            _client = None
    return _client


def cache_key(text: str) -> str:
    return "verifai:" + hashlib.sha256(text.encode()).hexdigest()


def get_cached(text: str):
    client = get_client()
    if not client:
        return None
    try:
        data = client.get(cache_key(text))
        return json.loads(data) if data else None
    except Exception:
        return None


def set_cached(text: str, result: dict):
    client = get_client()
    if not client:
        return
    try:
        client.setex(cache_key(text), settings.cache_ttl, json.dumps(result))
    except Exception:
        pass
