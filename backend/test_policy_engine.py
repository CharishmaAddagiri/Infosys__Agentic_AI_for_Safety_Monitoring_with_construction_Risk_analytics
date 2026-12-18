
from database import SessionLocal
from db_models import Policy
from compliance.policy_engine import evaluate_policy_checklist


def test_policy_engine():
    db = SessionLocal()

    try:
        policies = (
            db.query(Policy)
            .filter(Policy.is_active.is_(True))
            .order_by(Policy.id.asc())
            .all()
        )

        print("\nACTIVE POLICIES:", len(policies))

        for policy in policies:
            print(
                policy.policy_code,
                policy.rule_name,
                policy.detection_label,
                policy.positive_detection_label
            )

        sample_observations = [
            {
                "detected_object": "no_safety_vest",
                "confidence": 0.91,
                "bounding_box": [100, 120, 250, 400],
                "risk_level": "High",
                "risk_score": 12,
            },
            {
                "detected_object": "no_head_protection",
                "confidence": 0.87,
                "bounding_box": [150, 50, 220, 130],
                "risk_level": "High",
                "risk_score": 12,
            },
        ]

        result = evaluate_policy_checklist(sample_observations, db)

        print("\nPOLICY CHECKLIST RESULT")
        print("-----------------------")

        for item in result["checklist"]:
            print(item["policy_name"], ":", item["status"])

        print("\nSUMMARY")
        print("Total policies:", result["total_policies"])
        print("Review required:", result["review_required"])
        print("Evidence detected:", result["evidence_detected"])
        print("Not evaluated:", result["not_evaluated"])

    finally:
        db.close()


if __name__ == "__main__":
    test_policy_engine()
