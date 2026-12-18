
from pathlib import Path

import cv2
from ultralytics import YOLO


# ==================================================
# YOLO MODEL CONFIGURATION
# ==================================================

MODEL_PATH = Path(__file__).resolve().parent / "models" / "best.pt"
MODEL_NAME = str(MODEL_PATH)

_model = None


# ==================================================
# LOAD MODEL
# ==================================================

def get_model():
    """Load the YOLO model once and reuse it."""

    global _model

    if _model is None:

        if not MODEL_PATH.is_file():
            raise FileNotFoundError(
                f"YOLO model not found: {MODEL_PATH}"
            )

        _model = YOLO(MODEL_NAME)

        print("\n========== YOLO MODEL LOADED ==========")
        print("Model path:", MODEL_PATH)
        print("Model classes:", _model.names)
        print("=======================================\n")

    return _model


# ==================================================
# OBJECT DETECTION
# ==================================================

def detect_objects(image_path: str) -> dict:
    """Detect construction-site PPE objects."""

    path = Path(image_path)

    if not path.is_file():
        raise FileNotFoundError(
            f"Image not found: {path}"
        )

    # Read image
    image = cv2.imread(str(path))

    if image is None:
        raise ValueError(
            "OpenCV could not read this image."
        )

    # Load YOLO model
    model = get_model()

    # ==================================================
    # PRINT MODEL CLASS NAMES
    # ==================================================

    print("\n========== CLASS CHECK ==========")

    for class_id, class_name in model.names.items():
        print(class_id, class_name)

    print("=================================\n")

    # ==================================================
    # RUN YOLO PREDICTION
    # ==================================================

    results = model.predict(
        source=image,
        conf=0.05,
        imgsz=1024,
        verbose=False,
    )

    detections = []

    # ==================================================
    # PRINT ALL MODEL PREDICTIONS
    # ==================================================

    print("\n========== YOLO DETECTIONS ==========")

    for result in results:

        for box in result.boxes:

            class_id = int(box.cls[0].item())

            confidence = float(
                box.conf[0].item()
            )

            label = model.names[class_id]

            x1, y1, x2, y2 = map(
                int,
                box.xyxy[0].tolist()
            )

            print(
                f"Class: {label} | "
                f"Confidence: {confidence:.4f}"
            )

            detections.append({
                "class_id": class_id,
                "label": label,
                "confidence": round(confidence, 3),

                "bounding_box": {
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2,
                },
            })

    print("=====================================\n")

    # ==================================================
    # CHECK MISSING PPE DETECTIONS
    # ==================================================

    missing_ppe_labels = [
        "No_head_protection",
        "No_safety_vest",
        "No_eye_protection",
        "No_hand_protection",
        "No_foot_protection",
        "No_respiratory_protection",
    ]

    detected_missing_ppe = [
        item for item in detections
        if item["label"] in missing_ppe_labels
    ]

    if detected_missing_ppe:

        print("MISSING PPE DETECTED:")

        for item in detected_missing_ppe:
            print(
                f'{item["label"]}: '
                f'{item["confidence"]}'
            )

    else:

        print(
            "WARNING: No missing-PPE classes "
            "were detected in this image."
        )

    # ==================================================
    # ANNOTATE IMAGE
    # ==================================================

    annotated_image = results[0].plot()

    # ==================================================
    # SAVE ANNOTATED IMAGE
    # ==================================================

    output_dir = (
        Path(__file__).resolve().parent / "outputs"
    )

    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    output_path = (
        output_dir / "construction_site_annotated.jpg"
    )

    saved = cv2.imwrite(
        str(output_path),
        annotated_image
    )

    if not saved:
        raise ValueError(
            "Could not save the annotated image."
        )

    print(
        "Annotated image saved to:",
        output_path.resolve()
    )

    # ==================================================
    # RETURN DETECTION RESULTS
    # ==================================================

    return {
        "image": path.name,

        "image_width": int(image.shape[1]),

        "image_height": int(image.shape[0]),

        "detections": detections,

        "detection_count": len(detections),

        "missing_ppe_count": len(
            detected_missing_ppe
        ),

        "missing_ppe_detections": detected_missing_ppe,

        "annotated_image": str(output_path),
    }
