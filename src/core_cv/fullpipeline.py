# pyrefly: ignore [missing-import]
import cv2

# pyrefly: ignore [missing-import]
import numpy as np

# pyrefly: ignore [missing-import]
import torch
import os
import urllib.request

# pyrefly: ignore [missing-import]
from facenet_pytorch import InceptionResnetV1


class PyTorchFaceNetPipeline:
    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        print(f"Using device: {self.device}")

        self.facenet = InceptionResnetV1(pretrained="vggface2").eval().to(self.device)

        current_dir = os.path.dirname(os.path.abspath(__file__))
        proto_path = os.path.join(current_dir, "weights-prototxt.txt")
        model_path = os.path.join(current_dir, "res_ssd_300Dim.caffeModel")
        self.face_detector = cv2.dnn.readNetFromCaffe(proto_path, model_path)

    def _download_dnn_models(self):
        proto_url = "https://raw.githubusercontent.com/anasbadawy/Face-Detection/master/weights-prototxt.txt"
        model_url = "https://raw.githubusercontent.com/anasbadawy/Face-Detection/master/res_ssd_300Dim.caffeModel"

        if not os.path.exists("weights-prototxt.txt"):
            print("Downloading weights-prototxt.txt...")
            urllib.request.urlretrieve(proto_url, "weights-prototxt.txt")

        if not os.path.exists("res_ssd_300Dim.caffeModel"):
            print("Downloading res_ssd_300Dim.caffeModel...")
            urllib.request.urlretrieve(model_url, "res_ssd_300Dim.caffeModel")

    def _preprocess_face(self, face_crop):
        face_resized = cv2.resize(face_crop, (160, 160))
        face_tensor = torch.tensor(face_resized, dtype=torch.float32).permute(2, 0, 1)
        face_tensor = (face_tensor - 127.5) / 128.0
        return face_tensor.unsqueeze(0).to(self.device)

    def detect_and_extract(self, frame):
        h, w, _ = frame.shape

        blob = cv2.dnn.blobFromImage(
            cv2.resize(frame, (300, 300)), 1.0, (300, 300), (104.0, 177.0, 123.0)
        )
        self.face_detector.setInput(blob)
        detections = self.face_detector.forward()

        detected_faces = []
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        for i in range(0, detections.shape[2]):
            confidence = detections[0, 0, i, 2]

            if confidence > 0.7:
                box = detections[0, 0, i, 3:7] * np.array([w, h, w, h])
                (x, y, x2, y2) = box.astype("int")

                x, y = max(0, x), max(0, y)
                x2, y2 = min(w, x2), min(h, y2)
                bbox_w, bbox_h = x2 - x, y2 - y

                face_crop = rgb_frame[y:y2, x:x2]
                if face_crop.size == 0:
                    continue

                # استخراج الـ Embedding بـ FaceNet
                input_tensor = self._preprocess_face(face_crop)
                with torch.no_grad():
                    embedding_tensor = self.facenet(input_tensor)
                    embedding = embedding_tensor.squeeze().cpu().tolist()

                detected_faces.append(
                    {"box": (x, y, bbox_w, bbox_h), "embedding": embedding}
                )

        return detected_faces


if __name__ == "__main__":
    pipeline = PyTorchFaceNetPipeline()
    cap = cv2.VideoCapture(0)

    print("System is running .. PRESS 'q' TO EXIT")
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        faces = pipeline.detect_and_extract(frame)

        for face in faces:
            x, y, bw, bh = face["box"]
            cv2.rectangle(frame, (x, y), (x + bw, y + bh), (255, 0, 0), 2)

        cv2.imshow("FaceNet OpenCV DNN Test", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
