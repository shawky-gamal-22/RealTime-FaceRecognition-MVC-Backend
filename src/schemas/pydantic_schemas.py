# pyrefly: ignore [missing-import]
from pydantic import BaseModel
from typing import List


class UserRegisterRequest(BaseModel):
    name: str
    embedding: List[float]


class FaceCheckRequest(BaseModel):
    embedding: List[float]


class UserRegisterImageRequest(BaseModel):
    name: str
    image_base64: str


class FaceCheckImageRequest(BaseModel):
    image_base64: str

