
def calculate_risk_score(severity: int, likelihood: int) -> dict:
    """
    Calculate a simple risk score using:
    Risk Score = Severity × Likelihood

    Both values must be between 1 and 5.
    """
    if not 1 <= severity <= 5:
        raise ValueError("Severity must be between 1 and 5")

    if not 1 <= likelihood <= 5:
        raise ValueError("Likelihood must be between 1 and 5")

    score = severity * likelihood

    if score <= 4:
        level = "Low"
    elif score <= 9:
        level = "Medium"
    elif score <= 16:
        level = "High"
    else:
        level = "Critical"

    return {
        "severity": severity,
        "likelihood": likelihood,
        "risk_score": score,
        "risk_level": level,
    }
