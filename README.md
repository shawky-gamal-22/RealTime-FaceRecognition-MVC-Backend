# Face Recognition Attendance System

A modern, full-stack, real-time employee attendance tracking system utilizing Deep Learning (FaceNet) for face embedding extraction, OpenCV for face detection, a FastAPI Python backend, a PostgreSQL database with pgvector for high-performance similarity search, and a modern React + Vite frontend dashboard.

---

## 🚀 Overview

This system offers a robust, production-ready solution for managing employee attendance using biometric verification. By leveraging state-of-the-art face embedding models and vector databases, the system is capable of performing sub-millisecond face similarity matching directly on the database layer.

### Core Features

1. **Dual Face Registration & Verification Pipelines**:
   - **Thick/Desktop Client**: Runs local face detection and embedding extraction using PyTorch and OpenCV. Sends only the pre-computed 512-dimensional vector embedding to the backend, conserving server resources and network bandwidth.
   - **Web/Thin Client**: Captures webcam screenshots or uploads images, sending them as Base64 strings. The server decodes the image, runs face detection, extracts the face embedding, and processes the request.
2. **High-Performance Vector Matching**:
   - Stores 512-dimensional FaceNet embeddings directly in a PostgreSQL table using the `pgvector` extension.
   - Executes fast cosine similarity queries using pgvector's `<=>` operator at the database layer.
3. **Attendance Logging & Cooldown**:
   - Logs check-ins with timezone-aware timestamps (default: Egypt / UTC+3).
   - Enforces a configurable cooldown period (default: 5 minutes) to prevent accidental double-logging of attendance.
4. **Interactive Dashboard**:
   - Live server monitoring badge.
   - Onboarding form with webcam capture.
   - Smart scanner interface with instant confirmation and visual effects (confetti).
   - Interactive historical log logs with employee profile deletion capabilities.

---

## 🏗️ Architecture

The project follows a **Clean Architecture** style, decoupling the core Computer Vision pipeline, the REST API interface, database queries, and the frontend clients.

### System Architecture Diagram

```mermaid
graph TD
    subgraph Frontend [React SPA Dashboard]
        FE_D[Dashboard Overview]
        FE_R[Employee Onboarding]
        FE_A[Smart Scanner Check-in]
        FE_L[Logs & Attendees Viewer]
    end

    subgraph Client [Desktop Client]
        CL_CV[OpenCV Camera Feed]
        CL_DN[SSD Face Detector]
        CL_FN[FaceNet Embedder]
    end

    subgraph Backend [FastAPI Server]
        API_R[Router Layer]
        API_C[Controller Layer]
        BE_CV[FastAPI Core CV Pipeline]
    end

    subgraph Database [PostgreSQL + pgvector]
        DB_U[(Users Table)]
        DB_E[(Face Embeddings Table)]
        DB_L[(Attendance Logs Table)]
        DB_V{Cosine Distance Search}
    end

    %% Connections
    FE_D --> API_R
    FE_R -->|Base64 Image| API_R
    FE_A -->|Base64 Image| API_R
    FE_L --> API_R

    CL_CV --> CL_DN --> CL_FN -->|Pre-extracted Embedding| API_R

    API_R --> API_C
    API_R -->|Decode & Process| BE_CV
    BE_CV -->|Extracted Embedding| API_C

    API_C --> DB_U
    API_C --> DB_E
    API_C --> DB_L
    API_C -->|pgvector <=> Query| DB_V
```

### Folder Structure

```
├── docker/
│   ├── env/
│   │   └── .env.postgres       # Database environment variables
│   └── docker-compose.yml      # Containerized pgvector/postgres stack
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LogsList.jsx       # Attendance record viewer & employee management
│   │   │   ├── Overview.jsx       # Dashboard summary stats
│   │   │   ├── RegisterUser.jsx   # User onboarding with webcam
│   │   │   └── TakeAttendance.jsx # Check-in portal with real-time recognition
│   │   ├── App.jsx             # Shell layout and navigation state
│   │   ├── index.css           # Modern theme styling rules
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── src/
│   ├── controllers/
│   │   ├── attendance_controller.py # Logic for matching faces & logging attendance
│   │   └── user_controller.py       # Logic for onboarding and deleting profiles
│   ├── core_cv/
│   │   ├── deploy.prototxt          # OpenCV ResNet-10 SSD prototxt
│   │   ├── res_ssd_300Dim.caffeModel # ResNet-10 SSD weight file for face detection
│   │   ├── fullpipeline.py          # PyTorch FaceNet Pipeline
│   │   ├── image_utils.py           # Base64 image decoding and conversion utilities
│   │   └── pipeline_singleton.py    # Thread-safe pipeline instantiation
│   ├── models/
│   │   ├── db_schemas/
│   │   │   └── models.py            # SQLAlchemy database tables (User, FaceEmbedding, AttendanceLog)
│   │   ├── crud_face.py             # Vector insert & raw pgvector similarity queries
│   │   ├── crud_log.py              # Log persistence and cooldown checks
│   │   ├── crud_user.py             # User CRUD helper functions
│   │   └── database.py              # Engine initialization & session factories
│   ├── routers/
│   │   ├── attendance_router.py     # HTTP route endpoints for verification
│   │   └── user_router.py           # HTTP route endpoints for users
│   ├── schemas/
│   │   └── pydantic_schemas.py      # Request validation schemas
│   ├── main.py                      # FastAPI application bootstrap
│   └── app_runner.py                # Desktop Python camera client
└── README.md
```

---

## 🛠️ Technology Stack

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Deep Learning & CV** | PyTorch, FaceNet (`facenet-pytorch`), OpenCV (`opencv-python` DNN) |
| **Backend API** | FastAPI, Uvicorn, Pydantic |
| **Database** | PostgreSQL 16, pgvector (Vector database extension) |
| **ORM & Database Driver** | SQLAlchemy, psycopg2-binary |
| **Frontend UI** | React 19, Vite, Lucide React, Canvas Confetti |
| **Styling** | Modern CSS (responsive grid, variables, animations) |
| **DevOps / Container** | Docker, Docker Compose |

---

## 🗄️ Database & Vector Matching

At startup, the FastAPI server checks for and ensures the presence of the `vector` extension.
The face embeddings are stored as a **512-dimensional vector** (`Vector(512)`) in the database.

Matching is executed using a **raw SQL query** using SQLAlchemy's `text()` selector, executing the cosine distance operation:

```sql
SELECT user_id, (embedding <=> :current_emb) AS distance 
FROM face_embeddings 
WHERE (embedding <=> :current_emb) < :threshold
ORDER BY distance ASC 
LIMIT 1;
```

- `<=>` calculates the **Cosine Distance** (1 - Cosine Similarity) between the saved embedding and the incoming face.
- A configurable distance `threshold` (default is `0.4`) determines if the face belongs to a registered user.
- Ordering by distance allows selecting the absolute closest match.

---

## 🔌 API Endpoints Reference

### 🧑‍💼 Users

* **`POST /users/register`**: Register a new user by sending a pre-calculated 512-dimensional face embedding.
  ```json
  {
    "name": "Jane Doe",
    "embedding": [0.012, -0.054, ..., 0.119]
  }
  ```
* **`POST /users/register-image`**: Upload a Base64 encoded image to register a user. The backend will detect the face and extract the embedding.
  ```json
  {
    "name": "Jane Doe",
    "image_base64": "data:image/jpeg;base64,..."
  }
  ```
* **`GET /users`**: Get a list of all registered employees and their information.
* **`DELETE /users?user_id={id}`**: Delete a user, including their registered face embeddings and logs.

### 📝 Attendance

* **`POST /attendance/check-face`**: Logs attendance using a pre-calculated face embedding.
  ```json
  {
    "embedding": [0.012, -0.054, ..., 0.119]
  }
  ```
* **`POST /attendance/check-image`**: Logs attendance using a Base64 image. The backend handles face extraction and matching.
  ```json
  {
    "image_base64": "data:image/jpeg;base64,..."
  }
  ```
* **`GET /attendance/logs`**: Fetch attendance logs with user associations, sorted newest to oldest.

---

## ⚙️ Setup and Installation

### 1. Database Setup
Start the containerized PostgreSQL engine containing the `pgvector` library:
```bash
docker-compose -f docker/docker-compose.yml up -d
```
The database will be exposed on port `5400` with the password configured in `docker/env/.env.postgres`.

### 2. Backend Setup
1. Move to the workspace root and create a Python virtual environment:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate   # On Windows
   source venv/bin/activate  # On Linux/macOS
   ```
2. Install Python requirements:
   ```bash
   pip install torch torchvision torchaudio --index-url https://download.pytorch.org/ml/cpu # For CPU-only execution
   pip install fastapi uvicorn sqlalchemy pgvector psycopg2-binary opencv-python facenet-pytorch requests pydantic
   ```
3. Run the FastAPI development server:
   ```bash
   uvicorn src.main:app --reload
   ```
   The backend API will start at `http://127.0.0.1:8000`. The interactive docs can be accessed at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup
1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

### 4. Desktop Client (Optional)
If you want to run the hardware-based desktop client that performs face detection and embedding calculations locally on your webcam feed:
1. Ensure the backend FastAPI server is running.
2. Run the desktop application script:
   ```bash
   python -m src.app_runner
   ```
3. Use the following keyboard actions inside the camera window:
   - **`r`**: Triggers registration. You will be prompted in the terminal to enter the user's name.
   - **`q`**: Safely terminates the OpenCV stream and exits the program.
