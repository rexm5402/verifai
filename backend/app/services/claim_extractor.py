import json
import re
import anthropic
from app.config import settings


def extract_claims(sentences: list[str]) -> list[dict]:
    """
    Use Claude to extract factual claims from text sentences.
    Returns list of {claim, sentence_index} dicts.
    """
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    numbered = "\n".join(f"[{i}] {s}" for i, s in enumerate(sentences))

    prompt = f"""You are a fact-checking assistant. Extract every distinct factual claim from the numbered sentences below.

For each claim:
- Write the claim as a short, self-contained, verifiable statement
- Include the sentence index it came from (the number in brackets)
- Skip opinions, predictions, and subjective statements
- Skip sentences with no checkable facts

Return ONLY valid JSON in this exact format, no explanation, no markdown:
{{
  "claims": [
    {{"claim": "...", "sentence_index": 0}},
    ...
  ]
}}

Sentences:
{numbered}"""

    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1500,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = response.content[0].text.strip()
    # Strip markdown fences if present
    raw = re.sub(r"```(?:json)?", "", raw).strip().rstrip("```").strip()

    data = json.loads(raw)
    claims = data.get("claims", [])

    # Cap to max_claims
    return claims[:settings.max_claims]
