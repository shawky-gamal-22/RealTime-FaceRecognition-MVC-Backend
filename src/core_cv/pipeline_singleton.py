# pyrefly: ignore [missing-import]
from src.core_cv.fullpipeline import PyTorchFaceNetPipeline

_pipeline = None

def get_pipeline() -> PyTorchFaceNetPipeline:
    """
    Lazy loads and returns the PyTorchFaceNetPipeline singleton instance.
    """
    global _pipeline
    if _pipeline is None:
        print("[INFO] Initializing PyTorch FaceNet Pipeline...")
        _pipeline = PyTorchFaceNetPipeline()
        print("[INFO] PyTorch FaceNet Pipeline Initialized Successfully.")
    return _pipeline
