# pyrefly: ignore [missing-import]
from fastapi import APIRouter, Depends, HTTPException

# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from src.models.database import get_db
from src.controllers import attendance_controller

# pyrefly: ignore [missing-import]
from src.schemas.pydantic_schemas import FaceCheckRequest, FaceCheckImageRequest
from src.core_cv.image_utils import decode_base64_image
from src.core_cv.pipeline_singleton import get_pipeline

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/check-face")
def check_face(request: FaceCheckRequest, db: Session = Depends(get_db)):
    return attendance_controller.process_face_attendance(
        db=db, embedding=request.embedding
    )


@router.post("/check-image")
def check_image(request: FaceCheckImageRequest, db: Session = Depends(get_db)):
    try:
        img = decode_base64_image(request.image_base64)
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid base64 image: {str(e)}"
        )
        
    pipeline = get_pipeline()
    faces = pipeline.detect_and_extract(img)
    
    if not faces:
        raise HTTPException(
            status_code=400,
            detail="No face detected in the image."
        )
        
    # We take the first face detected
    embedding = faces[0]["embedding"]
    return attendance_controller.process_face_attendance(
        db=db, embedding=embedding
    )


@router.get("/logs")
def list_logs(db: Session = Depends(get_db)):
    return attendance_controller.get_attendance_logs(db)

