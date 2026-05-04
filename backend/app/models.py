from pydantic import BaseModel
from typing import Optional


class VerifyRequest(BaseModel):
    text: str


class ClaimResult(BaseModel):
    claim: str
    sentence_index: int
    confidence: float  # 0.0 to 1.0
    verdict: str       # "verified" | "unsupported" | "inconclusive"
    sources: list[str]


class SentenceResult(BaseModel):
    text: str
    index: int
    verdict: str       # "verified" | "unsupported" | "inconclusive" | "no_claims"
    confidence: float
    claims: list[ClaimResult]


class VerifyResponse(BaseModel):
    sentences: list[SentenceResult]
    total_claims: int
    verified_count: int
    unsupported_count: int
    inconclusive_count: int
