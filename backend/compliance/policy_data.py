
"""
Configurable construction-site PPE policy definitions.

These are initial sample policies for the prototype.
They must be reviewed against the site's applicable
safety requirements before being treated as regulations.
"""

SAFETY_POLICIES = [
    {
        "policy_id": "PPE-001",
        "name": "Helmet Protection",
        "category": "Personal Protective Equipment",
        "detection_label": "no_head_protection",
        "positive_detection_label": "head_protection",
        "requirement": "Required head protection should be worn.",
        "severity": "High",
        "active": True,
    },
    {
        "policy_id": "PPE-002",
        "name": "Safety Vest",
        "category": "Personal Protective Equipment",
        "detection_label": "no_safety_vest",
        "positive_detection_label": "safety_vest",
        "requirement": "Required high-visibility clothing should be worn.",
        "severity": "High",
        "active": True,
    },
    {
        "policy_id": "PPE-003",
        "name": "Eye Protection",
        "category": "Personal Protective Equipment",
        "detection_label": "no_eye_protection",
        "positive_detection_label": "eye_protection",
        "requirement": "Required eye protection should be worn.",
        "severity": "Medium",
        "active": True,
    },
    {
        "policy_id": "PPE-004",
        "name": "Hand Protection",
        "category": "Personal Protective Equipment",
        "detection_label": "no_hand_protection",
        "positive_detection_label": "hand_protection",
        "requirement": "Required hand protection should be worn.",
        "severity": "Medium",
        "active": True,
    },
    {
        "policy_id": "PPE-005",
        "name": "Foot Protection",
        "category": "Personal Protective Equipment",
        "detection_label": "no_foot_protection",
        "positive_detection_label": "foot_protection",
        "requirement": "Required protective footwear should be worn.",
        "severity": "Medium",
        "active": True,
    },
    {
        "policy_id": "PPE-006",
        "name": "Respiratory Protection",
        "category": "Personal Protective Equipment",
        "detection_label": "no_respiratory_protection",
        "positive_detection_label": "respiratory_protection",
        "requirement": "Required respiratory protection should be worn.",
        "severity": "High",
        "active": True,
    },
]
