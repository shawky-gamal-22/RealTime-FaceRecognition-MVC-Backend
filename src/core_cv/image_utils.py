# pyrefly: ignore [missing-import]
import base64

# pyrefly: ignore [missing-import]
import numpy as np

# pyrefly: ignore [missing-import]
import cv2


def decode_base64_image(image_base64: str) -> np.ndarray:
    """
    Decodes a base64 string (optionally containing metadata prefix like data:image/jpeg;base64,)
    into a CV2 BGR image (numpy array).
    """
    if "," in image_base64:
        image_base64 = image_base64.split(",")[1]

    img_bytes = base64.b64decode(image_base64)
    np_arr = np.frombuffer(img_bytes, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    if image is None:
        raise ValueError("Failed to decode base64 image.")

    return image
