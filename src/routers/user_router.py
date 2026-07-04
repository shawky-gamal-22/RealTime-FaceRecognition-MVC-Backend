# pyrefly: ignore [missing-import]
from fastapi import APIRouter, Depends, status, HTTPException

# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from src.models.database import get_db
from src.controllers import user_controller

# pyrefly: ignore [missing-import]
from src.schemas.pydantic_schemas import UserRegisterRequest, UserRegisterImageRequest
from src.core_cv.image_utils import decode_base64_image
from src.core_cv.pipeline_singleton import get_pipeline

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(request: UserRegisterRequest, db: Session = Depends(get_db)):
    return user_controller.register_new_user_with_face(
        db=db, name=request.name, embedding=request.embedding
    )


@router.post("/register-image", status_code=status.HTTP_201_CREATED)
def register_user_image(request: UserRegisterImageRequest, db: Session = Depends(get_db)):
    try:
        img = decode_base64_image(request.image_base64)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid base64 image: {str(e)}"
        )
    
    pipeline = get_pipeline()
    faces = pipeline.detect_and_extract(img)
    
    if not faces:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No face detected in the image. Please try again."
        )
    if len(faces) > 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Multiple faces detected. Please make sure only one person is in the frame."
        )
        
    embedding = faces[0]["embedding"]
    return user_controller.register_new_user_with_face(
        db=db, name=request.name, embedding=embedding
    )


@router.get("", status_code=status.HTTP_200_OK)
def list_users(db: Session = Depends(get_db)):
    return user_controller.get_all_users(db)


@router.delete("", status_code=status.HTTP_200_OK)
def delete_user(user_id: int, db: Session = Depends(get_db)):
    success = user_controller.delete_user(db, user_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
    return {"message": "User and associated face data deleted successfully."}


