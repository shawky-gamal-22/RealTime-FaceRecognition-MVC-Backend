# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from src.models import crud_user, crud_face


def register_new_user_with_face(db: Session, name: str, embedding: list[float]):
    new_user = crud_user.create_user(db, name=name)

    crud_face.save_face_embedding(db, user_id=new_user.id, embedding=embedding)

    return {"message": f"User {name} registered successfully with ID: {new_user.id}"}


def get_all_users(db: Session):
    users = crud_user.get_all_users(db)
    return [
        {
            "id": u.id,
            "name": u.name,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


def delete_user(db: Session, user_id: int) -> bool:
    return crud_user.delete_user(db, user_id)


