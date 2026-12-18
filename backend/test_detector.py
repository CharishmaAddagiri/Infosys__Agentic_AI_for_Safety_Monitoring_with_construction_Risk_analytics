
from hazard_detector import detect_objects

if __name__ == "__main__":
    result = detect_objects("construction_site.jpg")

    print("\n--- HAZARD DETECTION TEST ---")
    print("Image:", result["image"])
    print("Objects detected:", result["detection_count"])

    for item in result["detections"]:
        print(
            f'{item["label"]} | '
            f'Confidence: {item["confidence"]} | '
            f'Box: {item["bounding_box"]}'
        )
