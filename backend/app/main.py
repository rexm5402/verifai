import re
import asyncio
import nltk
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import VerifyRequest, VerifyResponse, SentenceResult, ClaimResult
from app.services.claim_extractor import extract_claims
from app.services.web_verifier import search_claim
from app.services.scorer import score_claim
from app.services.cache import get_cached, set_cached

# Download NLTK sentence tokenizer on startup
nltk.download("punkt", quiet=True)
nltk.download("punkt_tab", quiet=True)

app = FastAPI(title="VerifAI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def split_sentences(text: str) -> list[str]:
    """Split text into sentences using NLTK."""
    try:
        from nltk.tokenize import sent_tokenize
        sentences = sent_tokenize(text)
    except Exception:
        # Fallback: split on period/exclamation/question
        sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    return [s.strip() for s in sentences if s.strip()]


async def verify_single_claim(claim_data: dict) -> ClaimResult:
    """Verify one claim: search + score."""
    claim = claim_data["claim"]
    sentence_index = claim_data["sentence_index"]

    # Run web search in thread pool (duckduckgo is sync)
    loop = asyncio.get_event_loop()
    results = await loop.run_in_executor(None, search_claim, claim)

    confidence, verdict = score_claim(claim, results)
    sources = [r["url"] for r in results if r.get("url")][:3]

    return ClaimResult(
        claim=claim,
        sentence_index=sentence_index,
        confidence=confidence,
        verdict=verdict,
        sources=sources,
    )


@app.post("/verify", response_model=VerifyResponse)
async def verify_text(req: VerifyRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")
    if len(text) > 5000:
        raise HTTPException(status_code=400, detail="Text too long. Max 5000 characters.")

    # Check cache
    cached = get_cached(text)
    if cached:
        return VerifyResponse(**cached)

    # Split into sentences
    sentences = split_sentences(text)
    if not sentences:
        raise HTTPException(status_code=400, detail="Could not parse sentences.")

    # Extract claims via Claude
    try:
        raw_claims = extract_claims(sentences)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Claim extraction failed: {str(e)}")

    if not raw_claims:
        # No claims found — return all sentences as no_claims
        sentence_results = [
            SentenceResult(text=s, index=i, verdict="no_claims", confidence=0.0, claims=[])
            for i, s in enumerate(sentences)
        ]
        return VerifyResponse(
            sentences=sentence_results,
            total_claims=0,
            verified_count=0,
            unsupported_count=0,
            inconclusive_count=0,
        )

    # Verify all claims concurrently
    tasks = [verify_single_claim(c) for c in raw_claims]
    claim_results: list[ClaimResult] = await asyncio.gather(*tasks)

    # Group claims by sentence index
    claims_by_sentence: dict[int, list[ClaimResult]] = {}
    for cr in claim_results:
        claims_by_sentence.setdefault(cr.sentence_index, []).append(cr)

    # Build sentence-level results
    sentence_results = []
    verified_count = unsupported_count = inconclusive_count = 0

    for i, sent in enumerate(sentences):
        sent_claims = claims_by_sentence.get(i, [])

        if not sent_claims:
            verdict = "no_claims"
            confidence = 0.0
        else:
            confidences = [c.confidence for c in sent_claims]
            verdicts = [c.verdict for c in sent_claims]

            # Sentence verdict: worst case drives the color
            if "unsupported" in verdicts:
                verdict = "unsupported"
            elif "inconclusive" in verdicts:
                verdict = "inconclusive"
            else:
                verdict = "verified"

            confidence = round(sum(confidences) / len(confidences), 4)

        sentence_results.append(
            SentenceResult(text=sent, index=i, verdict=verdict, confidence=confidence, claims=sent_claims)
        )

        if verdict == "verified":
            verified_count += 1
        elif verdict == "unsupported":
            unsupported_count += 1
        elif verdict == "inconclusive":
            inconclusive_count += 1

    response = VerifyResponse(
        sentences=sentence_results,
        total_claims=len(claim_results),
        verified_count=verified_count,
        unsupported_count=unsupported_count,
        inconclusive_count=inconclusive_count,
    )

    # Cache result
    set_cached(text, response.model_dump())

    return response


@app.get("/health")
def health():
    return {"status": "ok"}
