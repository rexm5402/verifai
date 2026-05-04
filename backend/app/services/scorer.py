from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np


VERIFIED_THRESHOLD = 0.25
INCONCLUSIVE_THRESHOLD = 0.08


def score_claim(claim: str, search_results: list[dict]) -> tuple[float, str]:
    """
    Compute confidence that search results actually CONFIRM the claim.
    
    This is the critical distinction: we don't just check if a source was found
    (relevance), we check if the source's content actually supports the claim (confirmation).
    
    Returns: (confidence_score 0.0-1.0, verdict string)
    """
    if not search_results:
        return 0.0, "inconclusive"

    # Build corpus: claim + all result snippets
    snippets = [r["snippet"] for r in search_results if r.get("snippet")]
    if not snippets:
        return 0.0, "inconclusive"

    # Step 1: Relevance — did we even find related sources?
    # Step 2: Confirmation — do those sources actually support the claim?
    # We measure confirmation by semantic overlap between claim and snippets
    
    documents = [claim] + snippets

    try:
        vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", min_df=1)
        tfidf_matrix = vectorizer.fit_transform(documents)
    except ValueError:
        return 0.0, "inconclusive"

    claim_vec = tfidf_matrix[0]
    snippet_vecs = tfidf_matrix[1:]

    similarities = cosine_similarity(claim_vec, snippet_vecs).flatten()

    # Max similarity across all snippets
    max_sim = float(np.max(similarities))
    # Mean of top-2 to reduce noise
    top_k = min(2, len(similarities))
    avg_top = float(np.mean(sorted(similarities, reverse=True)[:top_k]))

    # Combined score weights max (does any source confirm?) + avg (consistent support?)
    confidence = 0.6 * max_sim + 0.4 * avg_top

    if confidence >= VERIFIED_THRESHOLD:
        verdict = "verified"
    elif confidence >= INCONCLUSIVE_THRESHOLD:
        verdict = "inconclusive"
    else:
        verdict = "unsupported"

    return round(confidence, 4), verdict
