# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session

# pyrefly: ignore [missing-import]
from sqlalchemy import text
from src.models.db_schemas.models import FaceEmbedding
from typing import List, Optional, Tuple


def save_face_embedding(
    db: Session, user_id: int, embedding: List[float]
) -> FaceEmbedding:
    db_face = FaceEmbedding(user_id=user_id, embedding=embedding)
    db.add(db_face)
    db.commit()
    db.refresh(db_face)
    return db_face


def search_nearest_face(
    db: Session, current_embedding: List[float], threshold: float = 0.4
) -> Optional[Tuple[int, float]]:
    """
    Search for the nearest face embedding to the current embedding.

    Args:
        db: The database session.
        current_embedding: The current embedding to search for.
        threshold: The maximum distance to consider a match.

    Returns:
        The user_id and distance if a match is found, otherwise None.
    """

    query = text(
        """
        SELECT user_id, (embedding <=> :current_emb) AS distance 
        FROM face_embeddings 
        WHERE (embedding <=> :current_emb) < :threshold
        ORDER BY distance ASC 
        LIMIT 1;
    """
    )

    result = db.execute(
        query, {"current_emb": str(current_embedding), "threshold": threshold}
    ).fetchone()

    return result
