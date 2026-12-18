
from hazard_analyzer import analyze_detections


sample_detections = [
    {
        "label": "person",
        "confidence": 0.874,
        "bounding_box": {
            "x1": 100,
            "y1": 80,
            "x2": 260,
            "y2": 400,
        },
    },
    {
        "label": "umbrella",
        "confidence": 0.617,
        "bounding_box": {
            "x1": 300,
            "y1": 50,
            "x2": 390,
            "y2": 180,
        },
    },
]

result = analyze_detections(sample_detections)

print("\n--- HAZARD ANALYSIS TEST ---")
print("Observations:", result["observation_count"])

for observation in result["observations"]:
    print(observation)

print("\nNote:", result["note"])
