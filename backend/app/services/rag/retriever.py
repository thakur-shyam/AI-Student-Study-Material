import math
from dataclasses import dataclass
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.entities import Document, DocumentChunk, DocumentEmbedding
from app.services.ai.providers import AIService


@dataclass
class RetrievedChunk:
    document_id: str
    document_title: str
    page_number: int
    content: str
    score: float


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


def retrieve_relevant_chunks(
    db: Session,
    ai_service: AIService,
    user_id: str,
    query: str,
    subject_id: Optional[str] = None,
    document_id: Optional[str] = None,
    top_k: int = 5,
    min_score: float = 0.15,
) -> List[RetrievedChunk]:
    query_vec = ai_service.embed_texts([query])[0]

    q = (
        db.query(DocumentEmbedding, DocumentChunk, Document)
        .join(DocumentChunk, DocumentEmbedding.chunk_id == DocumentChunk.id)
        .join(Document, DocumentChunk.document_id == Document.id)
        .filter(
            DocumentEmbedding.user_id == user_id,
            Document.user_id == user_id,
            Document.status == "completed",
        )
    )

    if subject_id:
        q = q.filter(Document.subject_id == subject_id)
    if document_id:
        q = q.filter(Document.id == document_id)

    rows = q.all()
    scored: List[RetrievedChunk] = []
    for emb, chunk, doc in rows:
        vec = list(emb.embedding) if emb.embedding is not None else []
        score = _cosine_similarity(query_vec, vec)
        if score >= min_score:
            scored.append(
                RetrievedChunk(
                    document_id=doc.id,
                    document_title=doc.title,
                    page_number=chunk.page_number,
                    content=chunk.content,
                    score=score,
                )
            )

    scored.sort(key=lambda item: item.score, reverse=True)
    return scored[:top_k]
