# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session

# pyrefly: ignore [missing-import]
import datetime
from src.models.db_schemas.models import AttendanceLog, get_egypt_time

# pyrefly: ignore [missing-import]
from typing import Optional


def check_recent_log(
    db: Session, user_id: int, minutes_cooldown: int = 5
) -> Optional[AttendanceLog]:
    """
    Checks if the user has a recent attendance log within the specified cooldown period.

    Args:
        db: The database session.
        user_id: The ID of the user to check.
        minutes_cooldown: The cooldown period in minutes.

    Returns:
        The attendance log if a recent log is found, otherwise None.
    """
    time_threshold = get_egypt_time() - datetime.timedelta(
        minutes=minutes_cooldown
    )
    return (
        db.query(AttendanceLog)
        .filter(
            AttendanceLog.user_id == user_id,
            AttendanceLog.checked_in_at >= time_threshold,
        )
        .first()
    )



def create_attendance_log(db: Session, user_id: int) -> AttendanceLog:
    """
    Creates a new attendance log for the specified user.

    Args:
        db: The database session.
        user_id: The ID of the user to create the attendance log for.

    Returns:
        The created attendance log.
    """
    db_log = AttendanceLog(user_id=user_id)
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return db_log


def get_user_attendance_history(db: Session, user_id: int):
    return (
        db.query(AttendanceLog)
        .filter(AttendanceLog.user_id == user_id)
        .order_by(AttendanceLog.checked_in_at.desc())
        .all()
    )
