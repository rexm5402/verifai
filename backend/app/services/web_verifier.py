from duckduckgo_search import DDGS
import time


def search_claim(claim: str, max_results: int = 5) -> list[dict]:
    """
    Search DuckDuckGo for evidence related to a claim.
    Returns list of {title, snippet, url} dicts.
    """
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(claim, max_results=max_results))
        
        formatted = []
        for r in results:
            formatted.append({
                "title": r.get("title", ""),
                "snippet": r.get("body", ""),
                "url": r.get("href", "")
            })
        return formatted

    except Exception as e:
        print(f"[web_verifier] Search failed for claim '{claim[:50]}': {e}")
        return []
