
from risk_engine import calculate_risk_score


# ==================================================
# SUPPORTED PPE OBSERVATIONS
# ==================================================

SUPPORTED_OBSERVATIONS = {
    "no_safety_vest": {
        "description": "Possible missing safety vest",
        "category": "PPE Compliance",
        "severity": 4,
        "likelihood": 3,
        "is_concern": True,
    },
    "no_head_protection": {
        "description": "Possible missing head protection",
        "category": "PPE Compliance",
        "severity": 4,
        "likelihood": 3,
        "is_concern": True,
    },
    "no_eye_protection": {
        "description": "Possible missing eye protection",
        "category": "PPE Compliance",
        "severity": 3,
        "likelihood": 3,
        "is_concern": True,
    },
    "no_foot_protection": {
        "description": "Possible missing foot protection",
        "category": "PPE Compliance",
        "severity": 3,
        "likelihood": 3,
        "is_concern": True,
    },
    "no_hand_protection": {
        "description": "Possible missing hand protection",
        "category": "PPE Compliance",
        "severity": 3,
        "likelihood": 3,
        "is_concern": True,
    },
    "no_respiratory_protection": {
        "description": "Possible missing respiratory protection",
        "category": "PPE Compliance",
        "severity": 4,
        "likelihood": 3,
        "is_concern": True,
    },
    "safety_vest": {
        "description": "Safety vest detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
    "head_protection": {
        "description": "Head protection detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
    "eye_protection": {
        "description": "Eye protection detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
    "foot_protection": {
        "description": "Foot protection detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
    "hand_protection": {
        "description": "Hand protection detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
    "respiratory_protection": {
        "description": "Respiratory protection detected",
        "category": "PPE Detection",
        "severity": 1,
        "likelihood": 1,
        "is_concern": False,
    },
}


# ==================================================
# CONFIDENCE CONFIGURATION
# ==================================================

# Lower threshold for missing-PPE candidate observations.
# These findings must be verified by a human supervisor.

MISSING_PPE_CONFIDENCE_THRESHOLD = 0.10

# Higher threshold for positive PPE detections.

POSITIVE_PPE_CONFIDENCE_THRESHOLD = 0.30

DUPLICATE_IOU_THRESHOLD = 0.50


# ==================================================
# GET BOUNDING BOX
# ==================================================

def _get_box(detection):
    """Read a bounding box in dictionary or list format."""

    box = detection.get("bounding_box")

    if box is None:
        box = detection.get("bbox")

    if isinstance(box, dict):
        try:
            return (
                float(box["x1"]),
                float(box["y1"]),
                float(box["x2"]),
                float(box["y2"]),
            )
        except (KeyError, TypeError, ValueError):
            return None

    if isinstance(box, (list, tuple)) and len(box) >= 4:
        try:
            return tuple(
                float(value) for value in box[:4]
            )
        except (TypeError, ValueError):
            return None

    return None


# ==================================================
# CALCULATE IOU
# ==================================================

def _calculate_iou(box_a, box_b):
    """Calculate intersection over union."""

    if box_a is None or box_b is None:
        return 0.0

    ax1, ay1, ax2, ay2 = box_a
    bx1, by1, bx2, by2 = box_b

    intersection_x1 = max(ax1, bx1)
    intersection_y1 = max(ay1, by1)
    intersection_x2 = min(ax2, bx2)
    intersection_y2 = min(ay2, by2)

    intersection_width = max(
        0.0, intersection_x2 - intersection_x1
    )

    intersection_height = max(
        0.0, intersection_y2 - intersection_y1
    )

    intersection = (
        intersection_width * intersection_height
    )

    area_a = (
        max(0.0, ax2 - ax1)
        * max(0.0, ay2 - ay1)
    )

    area_b = (
        max(0.0, bx2 - bx1)
        * max(0.0, by2 - by1)
    )

    union = area_a + area_b - intersection

    return intersection / union if union > 0 else 0.0


# ==================================================
# REMOVE DUPLICATE DETECTIONS
# ==================================================

def _remove_duplicate_detections(detections):
    """
    Filter low-confidence detections and suppress
    highly overlapping boxes of the same class.
    """

    grouped = {}

    for detection in detections:

        label = str(
            detection.get("label", "")
        ).strip().lower()

        if label not in SUPPORTED_OBSERVATIONS:
            continue

        try:
            confidence = float(
                detection.get("confidence", 0)
            )
        except (TypeError, ValueError):
            continue

        # Choose threshold according to PPE class.

        if SUPPORTED_OBSERVATIONS[label]["is_concern"]:
            threshold = MISSING_PPE_CONFIDENCE_THRESHOLD
        else:
            threshold = POSITIVE_PPE_CONFIDENCE_THRESHOLD

        # Filter using class-specific threshold.

        if confidence < threshold:
            print(
                f"FILTERED: {label} | "
                f"Confidence: {confidence:.4f} | "
                f"Required: {threshold:.2f}"
            )
            continue

        print(
            f"ACCEPTED: {label} | "
            f"Confidence: {confidence:.4f}"
        )

        item = {
            **detection,
            "label": label,
            "confidence": confidence,
            "_box": _get_box(detection),
        }

        grouped.setdefault(label, []).append(item)

    kept = []

    # Suppress duplicate boxes of the same class.

    for label_detections in grouped.values():

        label_detections.sort(
            key=lambda item: item["confidence"],
            reverse=True,
        )

        selected = []

        for candidate in label_detections:

            box = candidate["_box"]

            is_duplicate = False

            if box is not None:

                for previous in selected:

                    previous_box = previous["_box"]

                    if (
                        previous_box is not None
                        and _calculate_iou(
                            box, previous_box
                        ) > DUPLICATE_IOU_THRESHOLD
                    ):
                        is_duplicate = True
                        break

            if not is_duplicate:
                selected.append(candidate)

        kept.extend(selected)

    return kept


# ==================================================
# ANALYZE DETECTIONS
# ==================================================

def analyze_detections(detections: list[dict]) -> dict:

    observations = []

    filtered_detections = (
        _remove_duplicate_detections(detections)
    )

    for detection in filtered_detections:

        label = detection["label"]
        confidence = detection["confidence"]

        rule = SUPPORTED_OBSERVATIONS[label]

        risk = calculate_risk_score(
            severity=rule["severity"],
            likelihood=rule["likelihood"],
        )

        observations.append({
            "description": rule["description"],
            "category": rule["category"],
            "detected_object": label,
            "confidence": round(confidence, 3),
            "bounding_box": (
                detection.get("bounding_box")
                or detection.get("bbox")
            ),
            "assessment_status": "Preliminary observation",
            "is_safety_concern": rule["is_concern"],
            **risk,
        })

    concern_count = sum(
        item["is_safety_concern"]
        for item in observations
    )

    print("\n========== ANALYZER RESULTS ==========")

    for observation in observations:
        print(
            observation["detected_object"],
            observation["confidence"]
        )

    print("======================================\n")

    return {
        "observation_count": len(observations),
        "safety_concern_count": concern_count,
        "observations": observations,
        "note": (
            "These are preliminary model-based observations. "
            "Missing-PPE predictions require human verification. "
            "Detected PPE does not prove that a worker is fully compliant."
        ),
    }
