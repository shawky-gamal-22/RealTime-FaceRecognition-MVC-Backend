# pyrefly: ignore [missing-import]
import cv2
import requests

from src.core_cv.fullpipeline import PyTorchFaceNetPipeline

BASE_URL = "http://127.0.0.1:8000"


def main():
    pipeline = PyTorchFaceNetPipeline()
    cap = cv2.VideoCapture(0)

    print("\n--- Smart Attendance System Ready ---")
    print("Press 'r' to register a new employee")
    print("Press 'q' to exit\n")

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        faces = pipeline.detect_and_extract(frame)
        key = cv2.waitKey(1) & 0xFF

        for face in faces:
            x, y, bw, bh = face["box"]
            embedding = face["embedding"]

            if key == ord("r"):
                name = input("Please enter the employee name: ")
                if name.strip():
                    payload = {"name": name, "embedding": embedding}
                    try:
                        response = requests.post(
                            f"{BASE_URL}/users/register", json=payload
                        )
                        if response.status_code == 201:
                            print(f"[SUCCESS] {response.json()['message']}")
                        else:
                            print(f"[ERROR] {response.json()['detail']}")
                    except Exception as e:
                        print(f"Error connecting to Backend: {e}")
                continue

            else:
                payload = {"embedding": embedding}
                display_name = "Unknown"
                color = (0, 0, 255)

                try:
                    res = requests.post(
                        f"{BASE_URL}/attendance/check-face", json=payload
                    )
                    if res.status_code == 200:
                        data = res.json()
                        if data["status"] == "success":
                            display_name = f"{data['user_name']} (Checked In)"
                            color = (0, 255, 0)
                        elif data["status"] == "already_logged":
                            display_name = f"{data['user_name']} (Logged)"
                            color = (255, 255, 0)
                except Exception:
                    pass

                cv2.rectangle(frame, (x, y), (x + bw, y + bh), color, 2)
                cv2.putText(
                    frame,
                    display_name,
                    (x, y - 10),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    color,
                    2,
                )

        cv2.imshow("Face Recognition - Production Client", frame)
        if key == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
