
from sqlalchemy.orm import Session

from db_models import Policy


# ==================================================
# NORMALIZE DETECTION LABELS
# ==================================================

def normalize_label(label: str) -> str:
    return (
        str(label or "")
        .strip()
        .lower()
        .replace(" ", "_")
        .replace("-", "_")
    )


# ==================================================
# BUILD PPE EVIDENCE
# ==================================================

def build_evidence(
    observations: list[dict],
    expected_label: str
) -> list[dict]:

    evidence = []

    expected_label = normalize_label(expected_label)

    for observation in observations:

        detected_label = normalize_label(
            observation.get("detected_object")
        )

        if detected_label != expected_label:
            continue

        evidence.append({
            "detected_object": observation.get("detected_object"),
            "confidence": observation.get("confidence"),
            "bounding_box": observation.get("bounding_box"),
            "risk_level": observation.get("risk_level"),
            "risk_score": observation.get("risk_score"),
            "assessment_status": "Preliminary model observation",
        })

    return evidence


# ==================================================
# EVALUATE PPE COMPLIANCE CHECKLIST
# ==================================================

def evaluate_policy_checklist(
    observations: list[dict],
    db: Session
) -> dict:

    print("\n========== COMPLIANCE INPUT ==========")
    print("Observations received:", observations)
    print("======================================\n")

    # Retrieve active policies from PostgreSQL
    policies = (
        db.query(Policy)
        .filter(Policy.is_active.is_(True))
        .order_by(Policy.id.asc())
        .all()
    )

    checklist = []

    for policy in policies:

        # Find missing PPE evidence
        missing_evidence = build_evidence(
            observations,
            policy.detection_label
        )

        # Find positive PPE evidence
        positive_evidence = build_evidence(
            observations,
            policy.positive_detection_label
        )

        # Determine policy status
        if missing_evidence:

            status = "Review Required"
            evidence = missing_evidence

        elif positive_evidence:

            status = "Evidence Detected"
            evidence = positive_evidence

        else:

            status = "Not Evaluated"
            evidence = []

        print(
            f"Policy: {policy.rule_name} | "
            f"Missing evidence: {len(missing_evidence)} | "
            f"Positive evidence: {len(positive_evidence)} | "
            f"Status: {status}"
        )

        checklist.append({

            "policy_id": policy.policy_code,

            "policy_name": policy.rule_name,

            "category": policy.category,

            "requirement": policy.rule_requirement,

            "severity": policy.severity,

            "status": status,

            "evidence_count": len(evidence),

            "evidence": evidence,

            "human_verification_required": True,
        })

    # Calculate summary
    review_required = sum(
        item["status"] == "Review Required"
        for item in checklist
    )

    evidence_detected = sum(
        item["status"] == "Evidence Detected"
        for item in checklist
    )

    not_evaluated = sum(
        item["status"] == "Not Evaluated"
        for item in checklist
    )

    result = {

        "total_policies": len(checklist),

        "review_required": review_required,

        "evidence_detected": evidence_detected,

        "not_evaluated": not_evaluated,

        "checklist": checklist,

        "disclaimer": (
            "Checklist results are preliminary model-based findings. "
            "Evidence detected does not establish compliance, and "
            "missing PPE observations do not independently establish "
            "legal non-compliance. A qualified safety supervisor "
            "must verify each finding."
        ),
    }

    print("\n========== COMPLIANCE SUMMARY ==========")
    print("Total policies:", result["total_policies"])
    print("Review required:", review_required)
    print("Evidence detected:", evidence_detected)
    print("Not evaluated:", not_evaluated)
    print("========================================\n")

    return result
