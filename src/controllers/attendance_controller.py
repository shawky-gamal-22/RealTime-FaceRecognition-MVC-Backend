# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from src.models import crud_face, crud_log, crud_user

# pyrefly: ignore [missing-import]
from fastapi import HTTPException, status


def process_face_attendance(
    db: Session, embedding: list[float], threshold: float = 0.4
):
    match = crud_face.search_nearest_face(db, embedding, threshold)

    if not match:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Face not recognized."
        )

    user_id, distance = match
    user = crud_user.get_user_by_id(db, user_id)

    recent_log = crud_log.check_recent_log(db, user_id, minutes_cooldown=5)

    if recent_log:
        return {
            "status": "already_logged",
            "user_name": user.name,
            "message": "Attendance already logged recently.",
        }

    new_log = crud_log.create_attendance_log(db, user_id)

    time_str = f"{new_log.checked_in_at.isoformat()}+03:00" if new_log.checked_in_at else None
    return {"status": "success", "user_name": user.name, "time": time_str}


def get_attendance_logs(db: Session):
    from src.models.db_schemas.models import AttendanceLog
    logs = db.query(AttendanceLog).order_by(AttendanceLog.checked_in_at.desc()).all()
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "user_name": log.user.name if log.user else "Unknown",
            "checked_in_at": f"{log.checked_in_at.isoformat()}+03:00" if log.checked_in_at else None
        }
        for log in logs
    ]


