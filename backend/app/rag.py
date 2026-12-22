"""Retrieval over the learning-resource catalog.

With VOYAGE_API_KEY set (and the `voyageai` package installed) resources are embedded with Voyage
and ranked by cosine similarity, the same flow pgvector runs in production. Without a key it falls
back to keyword overlap so the prototype still works offline.
"""
import math
import os
import re

from . import catalog

DOCS = [
    {"skill": skill, "title": title, "url": url, "hours": hours, "text": f"{skill}: {title}"}
    for skill, items in catalog.RESOURCES.items()
    for title, url, hours in items
]
_vectors: list[list[float]] | None = None


def mode() -> str:
    return "voyage" if _voyage_client() else "keyword (offline)"


def _voyage_client():
    if not os.getenv("VOYAGE_API_KEY"):
        return None
    try:
        import voyageai  # optional dependency
    except ImportError:
        return None
    return voyageai.Client()


def _cos(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)) or 1)


def search(query: str, k: int = 3) -> list[dict]:
    global _vectors
    client = _voyage_client()
    if client:
        try:
            model = os.getenv("VOYAGE_MODEL", "voyage-3.5")
            if _vectors is None:
                _vectors = client.embed([d["text"] for d in DOCS], model=model, input_type="document").embeddings
            q = client.embed([query], model=model, input_type="query").embeddings[0]
            ranked = sorted(zip(DOCS, _vectors), key=lambda dv: -_cos(q, dv[1]))
            return [d for d, _ in ranked[:k]]
        except Exception:  # network or key problem: fall through to keyword search
            pass
    skills = catalog.skills_in_text(query)
    words = set(re.findall(r"[a-z]+", query.lower()))
    scored = []
    for d in DOCS:
        s = 3 if d["skill"] in skills else 0
        s += len(words & set(re.findall(r"[a-z]+", d["text"].lower())))
        if s:
            scored.append((s, d))
    scored.sort(key=lambda x: -x[0])
    return [d for _, d in scored[:k]]
