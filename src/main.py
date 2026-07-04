# pyrefly: ignore [missing-import]
from fastapi import FastAPI

# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
from src.models.database import init_db
from src.routers import user_router, attendance_router

app = FastAPI(title="Face Recognition Attendance System - Clean Architecture")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(user_router.router)
app.include_router(attendance_router.router)
