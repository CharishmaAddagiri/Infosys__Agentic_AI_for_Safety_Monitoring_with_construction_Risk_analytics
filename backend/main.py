
from pathlib import Path
import tempfile
from datetime import datetime, timezone
from typing import Literal
import os
from decimal import Decimal, ROUND_HALF_UP
from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordRequestForm

from pydantic import BaseModel, EmailStr, Field

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from compliance.policy_engine import evaluate_policy_checklist
from safety_file import run_safety_workflow
from risk_engine import calculate_risk_score
from hazard_detector import detect_objects

from auth import (
    create_access_token,
    get_current_user,
    get_password_hash,
    verify_password,
    require_admin,
)

from db_models import User
import db_models

from database import Base, engine, get_db


# --------------------------------------------------
# CONSTRUCTION SITE ZONES
# --------------------------------------------------

ALLOWED_ZONES = {
    "Zone A - Excavation",
    "Zone B - Material Storage",
    "Zone C - Main Building",
    "Zone D - Scaffolding",
}

# --------------------------------------------------
# PRELIMINARY INSURANCE COST ESTIMATION
# --------------------------------------------------

INSURANCE_RATES = {
    "low": Decimal(os.getenv("INSURANCE_LOW_RATE", "500")),
    "medium": Decimal(os.getenv("INSURANCE_MEDIUM_RATE", "1000")),
    "high": Decimal(os.getenv("INSURANCE_HIGH_RATE", "1500")),
    "critical": Decimal(os.getenv("INSURANCE_CRITICAL_RATE", "2000")),
}


def estimate_insurance_cost(risk_score, risk_level):
    """
    Calculate a preliminary risk-based financial estimate.
    This is not a confirmed insurance claim amount.
    """

    if risk_score is None or risk_level is None:
        return None

    try:
        score = Decimal(str(risk_score))
    except Exception:
        return None

    if not score.is_finite() or score < 1 or score > 25:
        return None

    level = str(risk_level).strip().lower()
    rate = INSURANCE_RATES.get(level)

    if rate is None:
        return None

    return (score * rate).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Construction Risk Intelligence Platform",
    description="Site Risk Monitoring and Hazard Detection",
    version="0.4.0",
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# AUTHENTICATION SCHEMAS
# --------------------------------------------------

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminRoleUpdate(BaseModel):
    role: Literal["user", "admin"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --------------------------------------------------
# ALERT HISTORY SCHEMAS
# --------------------------------------------------

class AlertStatusUpdate(BaseModel):
    status: Literal["Open", "Acknowledged", "Resolved"]


class ComplianceVerificationRequest(BaseModel):
    status: Literal["Verified", "Action Required"]
    remarks: str | None = Field(
        default=None,
        max_length=2000
    )


# --------------------------------------------------
# GENERAL ROUTES
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Construction Risk Intelligence Platform API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "milestone": 3,
        "module": "Safety Intelligence, Policy Checklist and Conditional Routing",
    }


@app.get("/incidents")
def get_safety_incidents(
    db: Session = Depends(get_db),
):
    incidents = (
        db.query(db_models.Incident)
        .order_by(db_models.Incident.created_at.desc())
        .all()
    )

    results = []

    for incident in incidents:
        event = (
            db.query(db_models.SafetyEvent)
            .filter(db_models.SafetyEvent.id == incident.event_id)
            .first()
        ) if incident.event_id else None

        results.append({
            "incident_id": incident.id,
            "event_id": incident.event_id,
            "analysis_id": event.image_analysis_id if event else None,
            "zone_name": event.zone_name if event else None,
            "event_type": event.event_type if event else incident.incident_type,
            "detected_object": event.detected_object if event else None,
            "description": incident.incident_description,
            "severity": event.severity if event else None,
            "likelihood": event.likelihood if event else None,
            "risk_score": event.risk_score if event else None,
            "risk_level": event.risk_level if event else None,
            "status": incident.status,
            "created_at": incident.created_at,
        })

    return {
        "total_incidents": len(results),
        "incidents": results,
    }


class ProjectCreate(BaseModel):
    project_name: str = Field(min_length=2, max_length=150)
    location: str | None = None


class ProjectUpdate(BaseModel):
    project_name: str = Field(min_length=2, max_length=150)
    location: str | None = None


@app.get("/projects")
def get_projects(db: Session = Depends(get_db)):
    projects = (
        db.query(db_models.Project)
        .order_by(db_models.Project.created_at.desc())
        .all()
    )

    result = []

    for project in projects:
        incident_count = (
            db.query(func.count(db_models.Incident.id))
            .filter(db_models.Incident.project_id == project.id)
            .scalar() or 0
        )

        result.append({
            "id": project.id,
            "project_name": project.project_name,
            "location": project.location,
            "manager_id": project.manager_id,
            "incident_count": incident_count,
            "created_at": project.created_at,
        })

    return {"total_projects": len(result), "projects": result}


@app.post("/projects", status_code=201)
def create_project(
    request: ProjectCreate,
    db: Session = Depends(get_db)
):
    project = db_models.Project(
        project_name=request.project_name,
        location=request.location,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return {
        "message": "Project created successfully",
        "project": {
            "id": project.id,
            "project_name": project.project_name,
            "location": project.location,
        }
    }


@app.put("/projects/{project_id}")
def update_project(
    project_id: int,
    request: ProjectUpdate,
    db: Session = Depends(get_db)
):
    project = db.query(db_models.Project).filter(
        db_models.Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    project.project_name = request.project_name
    project.location = request.location

    db.commit()
    db.refresh(project)

    return {"message": "Project updated successfully"}


@app.delete("/projects/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = db.query(db_models.Project).filter(
        db_models.Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    linked_events = db.query(db_models.SafetyEvent).filter(
        db_models.SafetyEvent.project_id == project_id
    ).count()

    linked_incidents = db.query(db_models.Incident).filter(
        db_models.Incident.project_id == project_id
    ).count()

    if linked_events or linked_incidents:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a project with linked safety records."
        )

    db.delete(project)
    db.commit()

    return {"message": "Project deleted successfully"}


@app.get("/projects/{project_id}/analytics")
def get_project_analytics(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = db.query(db_models.Project).filter(
        db_models.Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    events = db.query(db_models.SafetyEvent).filter(
        db_models.SafetyEvent.project_id == project_id
    ).all()

    incidents = db.query(db_models.Incident).filter(
        db_models.Incident.project_id == project_id
    ).all()

    risk_breakdown = {}
    zone_breakdown = {}

    for event in events:
        level = event.risk_level or "Unclassified"
        zone = event.zone_name or "Unknown"

        risk_breakdown[level] = risk_breakdown.get(level, 0) + 1
        zone_breakdown[zone] = zone_breakdown.get(zone, 0) + 1

    return {
        "project_id": project.id,
        "project_name": project.project_name,
        "location": project.location,
        "total_events": len(events),
        "total_incidents": len(incidents),
        "risk_breakdown": risk_breakdown,
        "zone_breakdown": zone_breakdown,
    }


# --------------------------------------------------
# AUTHENTICATION ROUTES
# --------------------------------------------------

@app.post(
    "/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    request: RegisterRequest,
    db: Session = Depends(get_db),
):
    email = str(request.email).lower()

    existing_user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=email,
        password_hash=get_password_hash(request.password),
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    return user


@app.post(
    "/auth/login",
    response_model=TokenResponse,
)
def login_user(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    # OAuth2PasswordRequestForm uses username for the login field.
    # Here, the username value represents the user's email.

    email = form_data.username.strip().lower()

    user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    if user is None or not verify_password(
        form_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(user_id=user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
    }

# --------------------------------------------------
# CURRENT USER PROFILE
# --------------------------------------------------


@app.get(
    "/auth/me",
    response_model=UserResponse,
)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


# --------------------------------------------------
# ADMIN ROUTES
# --------------------------------------------------

@app.get("/admin/users")
def get_all_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    users = db.query(User).order_by(User.id.asc()).all()

    return {
        "total_users": len(users),
        "users": [
            {
                "id": user.id,
                "email": user.email,
                "role": user.role,
                "created_at": user.created_at,
            }
            for user in users
        ],
    }


@app.put("/admin/users/{user_id}/role")
def update_user_role(
    user_id: int,
    request: AdminRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if user.id == admin.id and request.role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own admin role.",
        )

    user.role = request.role
    db.commit()
    db.refresh(user)

    return {
        "message": "User role updated successfully.",
        "user_id": user.id,
        "role": user.role,
    }


# --------------------------------------------------
# ADMIN DASHBOARD
# --------------------------------------------------

@app.get("/admin/overview")
def get_admin_overview(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    total_users = db.query(func.count(User.id)).scalar() or 0

    total_projects = (
        db.query(func.count(db_models.Project.id)).scalar() or 0
    )

    total_incidents = (
        db.query(func.count(db_models.Incident.id)).scalar() or 0
    )

    total_violations = (
        db.query(
            func.count(db_models.PPEViolationEvent.id)
        ).scalar() or 0
    )

    total_alerts = (
        db.query(func.count(db_models.SafetyAlert.id)).scalar() or 0
    )

    recent_users = (
        db.query(User)
        .order_by(User.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "statistics": {
            "total_users": total_users,
            "total_projects": total_projects,
            "total_incidents": total_incidents,
            "total_violations": total_violations,
            "total_alerts": total_alerts,
        },
        "recent_users": [
            {
                "id": user.id,
                "email": user.email,
                "role": user.role,
                "created_at": user.created_at,
            }
            for user in recent_users
        ],
    }


@app.patch("/admin/users/{user_id}/role")
def patch_user_role(
    user_id: int,
    request: AdminRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    target_user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if target_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if target_user.id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own administrator role.",
        )

    target_user.role = request.role
    db.commit()
    db.refresh(target_user)

    return {
        "message": "User role updated successfully.",
        "user": {
            "id": target_user.id,
            "email": target_user.email,
            "role": target_user.role,
        },
    }


# --------------------------------------------------
# RISK ANALYSIS
# --------------------------------------------------

class HazardRequest(BaseModel):
    site_name: str
    hazard_description: str
    category: str
    severity: int = Field(ge=1, le=5)
    likelihood: int = Field(ge=1, le=5)


@app.post("/risks/analyze")
def analyze_risk(hazard: HazardRequest):

    risk = calculate_risk_score(
        severity=hazard.severity,
        likelihood=hazard.likelihood,
    )

    return {
        "site_name": hazard.site_name,
        "hazard_description": hazard.hazard_description,
        "category": hazard.category,
        **risk,
    }


# --------------------------------------------------
# HAZARD DETECTION + LANGGRAPH
# + POLICY CHECKLIST + DATABASE STORAGE
# + SAFETY ALERTS
# --------------------------------------------------

@app.post("/hazards/detect")
async def detect_hazards(
    file: UploadFile = File(...),
    zone_name: str = Form(...),
    project_id: int = Form(...),
    db: Session = Depends(get_db),
):
    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/webp",
    }

    temp_path = None

    try:
        # 1. Validate selected construction zone
        zone_name = zone_name.strip()

        # 1.1 Validate selected project
        project = (
            db.query(db_models.Project)
            .filter(db_models.Project.id == project_id)
            .first()
        )

        if project is None:
            raise HTTPException(
                status_code=404,
                detail="Selected project not found."
            )

        if zone_name not in ALLOWED_ZONES:
            raise HTTPException(
                status_code=400,
                detail="Please select a valid construction zone.",
            )

        # 2. Validate image type
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail="Please upload a JPG, PNG, or WEBP image.",
            )

        # 3. Read uploaded image
        contents = await file.read()

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="The uploaded image is empty.",
            )

        # 4. Validate image size
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Image must be smaller than 10 MB.",
            )

        # 5. Get image extension
        suffix = Path(file.filename or "").suffix.lower()

        if suffix not in {".jpg", ".jpeg", ".png", ".webp"}:
            suffix = ".jpg"

        # 6. Create temporary image
        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False,
        ) as temp_file:
            temp_file.write(contents)
            temp_path = Path(temp_file.name)

        # 7. Run YOLO detection
        result = detect_objects(str(temp_path))
        detections = result.get("detections", [])

        # 8. Execute LangGraph workflow
        workflow_result = run_safety_workflow(detections)
        analysis = workflow_result["risk_analysis"]

        # 8.1 Evaluate policies using PostgreSQL
        policy_checklist = evaluate_policy_checklist(
            analysis.get("observations", []),
            db,
        )

        saved_events = []
        saved_alerts = []

        # 9. Save image analysis
        image_analysis = db_models.ImageAnalysis(
            user_id=None,
            image_filename=Path(
                file.filename or "uploaded_image"
            ).name,
            zone_name=zone_name,
            detection_count=result.get(
                "detection_count",
                len(detections),
            ),
            detections=detections,
            risk_analysis=analysis,
            workflow_status=workflow_result["workflow_status"],
            recommended_action=workflow_result["recommended_action"],
        )

        db.add(image_analysis)
        db.flush()

        # 9.1 Save compliance checklist
        compliance_record = db_models.ComplianceChecklist(
            image_analysis_id=image_analysis.id,
            user_id=None,
            zone_name=zone_name,
            total_policies=policy_checklist["total_policies"],
            review_required=policy_checklist["review_required"],
            not_evaluated=policy_checklist["not_evaluated"],
            checklist_data=policy_checklist,
            disclaimer=policy_checklist["disclaimer"],
        )

        db.add(compliance_record)
        db.flush()

        # 9.2 Save individual compliance checks
        for item in policy_checklist["checklist"]:

            policy = (
                db.query(db_models.Policy)
                .filter(
                    db_models.Policy.policy_code == item["policy_id"]
                )
                .first()
            )

            if policy is None:
                raise ValueError(
                    f"Policy not found: {item['policy_id']}"
                )

            compliance_check = db_models.ComplianceCheck(
                rule_id=policy.id,
                checklist_id=compliance_record.id,
                policy_code=policy.policy_code,
                policy_name=item["policy_name"],
                category=item["category"],
                requirement=item["requirement"],
                severity=item["severity"],
                status=item["status"],
                evidence_count=item["evidence_count"],
                evidence=item["evidence"],
                human_verification_required=item[
                    "human_verification_required"
                ],
                remarks=None,
            )

            db.add(compliance_check)

        db.flush()

        # Lists to store created records
        saved_events = []
        saved_alerts = []
        saved_assessments = []

        # 10. Save PPE violations, SafetyEvents, Incidents and Alerts
        for observation in analysis.get("observations", []):

            if not observation.get("is_safety_concern"):
                continue

            # 10.1 Save legacy PPE violation event
            event = db_models.PPEViolationEvent(
                user_id=None,
                site_name="Construction Site",
                zone_name=zone_name,
                event_type="PPE Violation",
                detected_object=observation["detected_object"],
                description=observation["description"],
                category=observation["category"],
                confidence=observation["confidence"],
                severity=observation["severity"],
                likelihood=observation["likelihood"],
                risk_score=observation["risk_score"],
                risk_level=observation["risk_level"],
                assessment_status="Pending Review",
            )

            db.add(event)
            db.flush()

            # 10.2 Create main SafetyEvent linked to ImageAnalysis
            safety_event = db_models.SafetyEvent(
                project_id=project_id,
                user_id=None,
                image_analysis_id=image_analysis.id,
                event_type="PPE Violation",
                detected_object=observation["detected_object"],
                description=observation["description"],
                confidence=observation["confidence"],
                severity=observation["severity"],
                likelihood=observation["likelihood"],
                risk_score=observation["risk_score"],
                risk_level=observation["risk_level"],
                assessment_status="Pending Review",
                site_name="Construction Site",
                zone_name=zone_name,
            )

            db.add(safety_event)
            db.flush()

            # 10.3 Create Incident linked to SafetyEvent
            incident = db_models.Incident(
                project_id=project_id,
                event_id=safety_event.id,
                incident_description=observation["description"],
                incident_type="PPE Violation",
                status="reported",
            )

            db.add(incident)
            db.flush()

            # 10.4 Create Insurance Assessment
            severity = safety_event.risk_level or "Pending Review"

            estimated_cost = estimate_insurance_cost(
                safety_event.risk_score,
                severity,
            )

            financial_exposure = (
                f"₹{estimated_cost:,.2f}"
                if estimated_cost is not None
                else "Unavailable - insufficient risk data"
            )

            report = (
                f"Insurance Risk Assessment\n"
                f"Incident ID: {incident.id}\n"
                f"Safety Event ID: {safety_event.id}\n"
                f"Incident Type: {incident.incident_type}\n"
                f"Detected Violation: {safety_event.detected_object}\n"
                f"Severity: {safety_event.severity}\n"
                f"Likelihood: {safety_event.likelihood}\n"
                f"Risk Score: {safety_event.risk_score}\n"
                f"Risk Level: {severity}\n"
                f"Preliminary Financial Exposure: {financial_exposure}\n"
                f"Estimation Basis: Risk score multiplied by configurable "
                f"risk-level rate.\n"
                f"Status: Requires human verification.\n"
                f"Recommendation: Supervisor and insurance review required."
            )

            assessment = db_models.InsuranceAssessment(
                incident_id=incident.id,
                severity=severity,
                estimated_cost=estimated_cost,
                assessment_report=report,
                assessment_status="review_required",
            )

            db.add(assessment)
            db.flush()

            saved_assessments.append({
                "assessment_id": assessment.id,
                "incident_id": assessment.incident_id,
                "severity": assessment.severity,
                "assessment_status": assessment.assessment_status,
            })

            # 10.4 Generate safety alert
            alert = db_models.SafetyAlert(
                event_id=event.id,
                user_id=None,
                title=f"{observation['risk_level']} PPE Violation",
                message=(
                    f"{observation['description']}. "
                    f"Confidence: {observation['confidence']}. "
                    f"Risk score: {observation['risk_score']}/25."
                ),
                risk_level=observation["risk_level"],
                status="Open",
            )

            db.add(alert)
            db.flush()

            # 10.5 Store generated IDs
            saved_events.append({
                "event_id": event.id,
                "safety_event_id": safety_event.id,
                "incident_id": incident.id,
                "analysis_id": image_analysis.id,
                "zone_name": zone_name,
                "detected_object": event.detected_object,
                "risk_score": event.risk_score,
                "risk_level": event.risk_level,
            })

            saved_alerts.append({
                "alert_id": alert.id,
                "event_id": alert.event_id,
                "title": alert.title,
                "status": alert.status,
            })

        # 11. Commit all database records together
        db.commit()
        db.refresh(image_analysis)
        db.refresh(compliance_record)

        return {
            "message": "Image analyzed successfully.",
            "analysis_id": image_analysis.id,
            "zone_name": zone_name,
            "detection_count": image_analysis.detection_count,
            "workflow_status": image_analysis.workflow_status,
            "recommended_action": image_analysis.recommended_action,
            "risk_analysis": analysis,
            "compliance_checklist_id": compliance_record.id,
            "compliance_checklist": policy_checklist,
            "saved_events": saved_events,
            "saved_alerts": saved_alerts,
            "saved_assessments": saved_assessments,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Hazard analysis failed: {str(exc)}",
        ) from exc

    finally:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)

# --------------------------------------------------
# COMPLIANCE CHECKLIST HISTORY
# --------------------------------------------------


@app.get("/compliance/checklists")
def get_compliance_checklists(
    db: Session = Depends(get_db),
):
    records = (
        db.query(db_models.ComplianceChecklist)
        .order_by(
            db_models.ComplianceChecklist.created_at.desc(),
            db_models.ComplianceChecklist.id.desc(),
        )
        .all()
    )

    return {
        "total_checklists": len(records),
        "checklists": [
            {
                "id": record.id,
                "image_analysis_id": record.image_analysis_id,
                "zone_name": record.zone_name,
                "total_policies": record.total_policies,
                "review_required": record.review_required,
                "not_evaluated": record.not_evaluated,
                "checklist_data": record.checklist_data,
                "disclaimer": record.disclaimer,
                "created_at": record.created_at,
            }
            for record in records
        ],
    }


@app.patch("/compliance/checks/{check_id}/verify")
def verify_compliance_check(
    check_id: int,
    request: ComplianceVerificationRequest,
    db: Session = Depends(get_db),
):
    check = (
        db.query(db_models.ComplianceCheck)
        .filter(db_models.ComplianceCheck.id == check_id)
        .first()
    )

    if check is None:
        raise HTTPException(
            status_code=404,
            detail="Compliance check not found.",
        )

    try:
        # Update verification status
        check.status = request.status
        check.remarks = request.remarks
        check.human_verification_required = (
            request.status == "Action Required"
        )

        # Record the verification in the audit log
        audit = db_models.AuditLog(
            event_id=check.event_id,
            user_id=None,
            action="Compliance Check Verified",
            details=(
                f"Check ID: {check.id}; "
                f"Policy: {check.policy_name}; "
                f"Status: {request.status}; "
                f"Remarks: {request.remarks or 'None'}"
            ),
        )

        db.add(audit)
        db.commit()
        db.refresh(check)

        return {
            "message": "Compliance check updated successfully.",
            "check_id": check.id,
            "policy_name": check.policy_name,
            "status": check.status,
            "remarks": check.remarks,
            "human_verification_required": (
                check.human_verification_required
            ),
        }

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Unable to update compliance check: {str(exc)}",
        ) from exc


# --------------------------------------------------
# GET ONE COMPLIANCE CHECKLIST
# --------------------------------------------------

@app.get("/compliance/checklists/{checklist_id}")
def get_compliance_checklist(
    checklist_id: int,
    db: Session = Depends(get_db),
):
    record = (
        db.query(db_models.ComplianceChecklist)
        .filter(
            db_models.ComplianceChecklist.id == checklist_id
        )
        .first()
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Compliance checklist not found.",
        )

    return {
        "id": record.id,
        "image_analysis_id": record.image_analysis_id,
        "zone_name": record.zone_name,
        "total_policies": record.total_policies,
        "review_required": record.review_required,
        "not_evaluated": record.not_evaluated,
        "checklist_data": record.checklist_data,
        "disclaimer": record.disclaimer,
        "created_at": record.created_at,
    }


# --------------------------------------------------
# ANNOTATED IMAGE
# --------------------------------------------------

@app.get("/hazards/annotated-image")
def get_annotated_image():

    image_path = (
        Path(__file__).resolve().parent
        / "outputs"
        / "construction_site_annotated.jpg"
    )

    if not image_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="No annotated image is available. Upload an image first.",
        )

    return FileResponse(
        path=image_path,
        media_type="image/jpeg",
        content_disposition_type="inline",
    )


# --------------------------------------------------
# ALERT HISTORY AND STATUS MANAGEMENT
# --------------------------------------------------

@app.get("/alerts/history")
def get_alert_history(
    db: Session = Depends(get_db),
):

    records = (
        db.query(
            db_models.SafetyAlert,
            db_models.PPEViolationEvent,
        )
        .join(
            db_models.PPEViolationEvent,
            db_models.SafetyAlert.event_id
            == db_models.PPEViolationEvent.id,
        )
        .order_by(db_models.SafetyAlert.created_at.desc())
        .all()
    )

    alerts = []

    for alert, event in records:
        alerts.append({
            "alert_id": alert.id,
            "event_id": alert.event_id,
            "title": alert.title,
            "message": alert.message,
            "risk_level": alert.risk_level,
            "status": alert.status,
            "detected_object": event.detected_object,
            "description": event.description,
            "risk_score": event.risk_score,
            "site_name": event.site_name,
            "zone_name": event.zone_name,
            "created_at": alert.created_at,
            "updated_at": alert.updated_at,
            "acknowledged_at": alert.acknowledged_at,
            "resolved_at": alert.resolved_at,
        })

    return {
        "total_alerts": len(alerts),
        "alerts": alerts,
    }


@app.patch("/alerts/{alert_id}/status")
def update_alert_status(
    alert_id: int,
    request: AlertStatusUpdate,
    db: Session = Depends(get_db),
):

    alert = (
        db.query(db_models.SafetyAlert)
        .filter(db_models.SafetyAlert.id == alert_id)
        .first()
    )

    if alert is None:
        raise HTTPException(
            status_code=404,
            detail="Alert not found.",
        )

    alert.status = request.status
    current_time = datetime.now(timezone.utc)

    if request.status == "Acknowledged":
        alert.acknowledged_at = current_time
        alert.resolved_at = None

    elif request.status == "Resolved":
        if alert.acknowledged_at is None:
            alert.acknowledged_at = current_time

        alert.resolved_at = current_time

    elif request.status == "Open":
        alert.acknowledged_at = None
        alert.resolved_at = None

    try:
        db.commit()
        db.refresh(alert)

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update alert status.",
        )

    return {
        "message": "Alert status updated successfully.",
        "alert_id": alert.id,
        "status": alert.status,
        "updated_at": alert.updated_at,
        "acknowledged_at": alert.acknowledged_at,
        "resolved_at": alert.resolved_at,
    }


# --------------------------------------------------
# ZONE-LEVEL SAFETY ANALYTICS
# --------------------------------------------------

@app.get("/analytics/zone-safety")
def get_zone_safety_analytics(
    db: Session = Depends(get_db),
):

    zone_statistics = {
        zone: {
            "zone_name": zone,
            "analyzed_images": 0,
            "violation_count": 0,
            "average_risk_score": None,
            "high_risk_count": 0,
            "critical_risk_count": 0,
        }
        for zone in sorted(ALLOWED_ZONES)
    }

    # 1. Count analyzed images for each zone
    image_rows = (
        db.query(
            db_models.ImageAnalysis.zone_name,
            func.count(db_models.ImageAnalysis.id),
        )
        .filter(
            db_models.ImageAnalysis.zone_name.isnot(None)
        )
        .group_by(db_models.ImageAnalysis.zone_name)
        .all()
    )

    for zone_name, count in image_rows:
        if zone_name in zone_statistics:
            zone_statistics[zone_name]["analyzed_images"] = count

    # 2. Retrieve violation records
    events = (
        db.query(
            db_models.PPEViolationEvent.zone_name,
            db_models.PPEViolationEvent.risk_score,
            db_models.PPEViolationEvent.risk_level,
        )
        .filter(
            db_models.PPEViolationEvent.zone_name.isnot(None)
        )
        .all()
    )

    # 3. Calculate zone-wise statistics
    risk_totals = {
        zone: 0 for zone in ALLOWED_ZONES
    }

    for zone_name, risk_score, risk_level in events:

        if zone_name not in zone_statistics:
            continue

        zone = zone_statistics[zone_name]

        zone["violation_count"] += 1
        risk_totals[zone_name] += risk_score

        if risk_level == "High":
            zone["high_risk_count"] += 1

        elif risk_level == "Critical":
            zone["critical_risk_count"] += 1

    # 4. Calculate average risk score
    for zone_name, zone in zone_statistics.items():

        count = zone["violation_count"]

        if count > 0:
            zone["average_risk_score"] = round(
                risk_totals[zone_name] / count,
                2,
            )

    return {
        "total_configured_zones": len(ALLOWED_ZONES),
        "zones_with_analyzed_images": sum(
            1
            for zone in zone_statistics.values()
            if zone["analyzed_images"] > 0
        ),
        "zones": list(zone_statistics.values()),
    }

# --------------------------------------------------
# WORKER SAFETY ANALYTICS
# --------------------------------------------------


@app.get("/analytics/worker-safety")
def get_worker_safety_analytics(
    db: Session = Depends(get_db),
):

    # 1. Total PPE violation events
    total_events = (
        db.query(func.count(db_models.PPEViolationEvent.id))
        .scalar() or 0
    )

    # 2. Total safety alerts
    total_alerts = (
        db.query(func.count(db_models.SafetyAlert.id))
        .scalar() or 0
    )

    # 3. Risk level breakdown
    risk_rows = (
        db.query(
            db_models.PPEViolationEvent.risk_level,
            func.count(db_models.PPEViolationEvent.id),
        )
        .group_by(db_models.PPEViolationEvent.risk_level)
        .all()
    )

    risk_breakdown = {
        level: count for level, count in risk_rows
    }

    # 4. Alert status breakdown
    status_rows = (
        db.query(
            db_models.SafetyAlert.status,
            func.count(db_models.SafetyAlert.id),
        )
        .group_by(db_models.SafetyAlert.status)
        .all()
    )

    status_breakdown = {
        alert_status: count
        for alert_status, count in status_rows
    }

    # 5. PPE violation category breakdown
    category_rows = (
        db.query(
            db_models.PPEViolationEvent.category,
            func.count(db_models.PPEViolationEvent.id),
        )
        .group_by(db_models.PPEViolationEvent.category)
        .all()
    )

    category_breakdown = {
        category: count for category, count in category_rows
    }

    # 6. Average risk score
    average_risk = (
        db.query(
            func.avg(db_models.PPEViolationEvent.risk_score)
        )
        .scalar()
    )

    # 7. High and critical risk event counts
    high_risk_events = (
        db.query(func.count(db_models.PPEViolationEvent.id))
        .filter(
            db_models.PPEViolationEvent.risk_level == "High"
        )
        .scalar() or 0
    )

    critical_risk_events = (
        db.query(func.count(db_models.PPEViolationEvent.id))
        .filter(
            db_models.PPEViolationEvent.risk_level == "Critical"
        )
        .scalar() or 0
    )

    return {
        "total_ppe_violations": total_events,
        "total_safety_alerts": total_alerts,
        "risk_level_breakdown": risk_breakdown,
        "alert_status_breakdown": status_breakdown,
        "violation_category_breakdown": category_breakdown,
        "average_risk_score": (
            round(float(average_risk), 2)
            if average_risk is not None else 0
        ),
        "high_risk_events": high_risk_events,
        "critical_risk_events": critical_risk_events,
    }


@app.get("/compliance/audit-trail")
def get_compliance_audit_trail(
    db: Session = Depends(get_db),
):
    logs = (
        db.query(db_models.AuditLog)
        .filter(
            db_models.AuditLog.action == "Compliance Check Verified"
        )
        .order_by(db_models.AuditLog.created_at.desc())
        .all()
    )

    return {
        "total_records": len(logs),
        "audit_trail": [
            {
                "id": log.id,
                "event_id": log.event_id,
                "user_id": log.user_id,
                "action": log.action,
                "details": log.details,
                "created_at": log.created_at,
            }
            for log in logs
        ],
    }


@app.post("/incidents/from-safety-event/{event_id}")
def create_incident_from_safety_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    event = (
        db.query(db_models.SafetyEvent)
        .filter(db_models.SafetyEvent.id == event_id)
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Safety event not found.",
        )

    existing = (
        db.query(db_models.Incident)
        .filter(db_models.Incident.event_id == event_id)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="An incident already exists for this safety event.",
        )

    description = (
        event.description
        or f"Automated PPE violation detected: {event.detected_object}. "
        "Requires supervisor review. No injury has been reported."
    )

    incident = db_models.Incident(
        event_id=event.id,
        project_id=event.project_id,
        worker_id=event.worker_id,
        incident_description=description,
        incident_type="PPE Violation",
        injury_details=None,
        status="reported",
        occurred_at=event.created_at,
    )

    try:
        db.add(incident)
        db.commit()
        db.refresh(incident)

        return {
            "message": "Incident created successfully.",
            "incident_id": incident.id,
            "event_id": incident.event_id,
            "incident_type": incident.incident_type,
            "status": incident.status,
        }

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Unable to create incident: {str(exc)}",
        ) from exc


@app.post("/insurance/assessments/{incident_id}")
def create_insurance_assessment(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = (
        db.query(db_models.Incident)
        .filter(db_models.Incident.id == incident_id)
        .first()
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found.",
        )

    if incident.event_id is None:
        raise HTTPException(
            status_code=400,
            detail="Incident has no linked safety event.",
        )

    event = (
        db.query(db_models.SafetyEvent)
        .filter(
            db_models.SafetyEvent.id == incident.event_id
        )
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Linked safety event not found.",
        )

    existing = (
        db.query(db_models.InsuranceAssessment)
        .filter(
            db_models.InsuranceAssessment.incident_id == incident_id
        )
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Insurance assessment already exists.",
        )

    severity = event.risk_level or "Pending Review"

    estimated_cost = estimate_insurance_cost(
        event.risk_score,
        severity,
    )

    financial_exposure = (
        f"₹{estimated_cost:,.2f}"
        if estimated_cost is not None
        else "Unavailable - insufficient risk data"
    )

    report = (
        f"Insurance Risk Assessment\n"
        f"Incident ID: {incident.id}\n"
        f"Safety Event ID: {event.id}\n"
        f"Incident Type: {incident.incident_type}\n"
        f"Detected Violation: {event.detected_object}\n"
        f"Severity: {event.severity}\n"
        f"Likelihood: {event.likelihood}\n"
        f"Risk Score: {event.risk_score}\n"
        f"Risk Level: {severity}\n"
        f"Preliminary Financial Exposure: {financial_exposure}\n"
        f"Estimation Basis: Risk score multiplied by configurable "
        f"risk-level rate.\n"
        f"Status: Requires human verification.\n"
        f"Recommendation: Supervisor and insurance review required."
    )

    assessment = db_models.InsuranceAssessment(
        incident_id=incident.id,
        severity=severity,
        estimated_cost=estimated_cost,
        assessment_report=report,
        assessment_status="review_required",
    )

    try:
        db.add(assessment)
        db.commit()
        db.refresh(assessment)

        return {
            "message": "Insurance assessment created successfully.",
            "assessment_id": assessment.id,
            "incident_id": assessment.incident_id,
            "severity": assessment.severity,
            "estimated_cost": assessment.estimated_cost,
            "assessment_status": assessment.assessment_status,
            "assessment_report": assessment.assessment_report,
        }

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Unable to create assessment: {str(exc)}",
        ) from exc


@app.get("/insurance/assessments")
def get_insurance_assessments(
    db: Session = Depends(get_db),
):
    assessments = (
        db.query(db_models.InsuranceAssessment)
        .order_by(
            db_models.InsuranceAssessment.created_at.desc()
        )
        .all()
    )

    return {
        "total_assessments": len(assessments),
        "assessments": [
            {
                "id": item.id,
                "incident_id": item.incident_id,
                "severity": item.severity,
                "estimated_cost": item.estimated_cost,
                "assessment_report": item.assessment_report,
                "assessment_status": item.assessment_status,
                "created_at": item.created_at,
            }
            for item in assessments
        ],
    }


@app.get("/incidents/{incident_id}/claim-documentation")
def generate_claim_documentation(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = (
        db.query(db_models.Incident)
        .filter(db_models.Incident.id == incident_id)
        .first()
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found.",
        )

    # Retrieve linked safety event
    event = None

    if incident.event_id is not None:
        event = (
            db.query(db_models.SafetyEvent)
            .filter(
                db_models.SafetyEvent.id == incident.event_id
            )
            .first()
        )

    # Retrieve insurance assessment
    insurance = (
        db.query(db_models.InsuranceAssessment)
        .filter(
            db_models.InsuranceAssessment.incident_id
            == incident_id
        )
        .order_by(
            db_models.InsuranceAssessment.created_at.desc()
        )
        .first()
    )

    # Retrieve uploaded evidence
    evidence_records = (
        db.query(db_models.Evidence)
        .filter(
            db_models.Evidence.incident_id == incident_id
        )
        .all()
    )

    # Retrieve compliance checks directly linked to incident
    compliance_records = (
        db.query(db_models.ComplianceCheck)
        .filter(
            db_models.ComplianceCheck.incident_id == incident_id
        )
        .all()
    )

    # Also include checks linked to the same safety event
    if event is not None:
        event_checks = (
            db.query(db_models.ComplianceCheck)
            .filter(
                db_models.ComplianceCheck.event_id == event.id
            )
            .all()
        )

        existing_ids = {
            item.id for item in compliance_records
        }

        compliance_records.extend(
            item for item in event_checks
            if item.id not in existing_ids
        )

    # Build claim documentation
    pending_items = []

    if event is None:
        pending_items.append("Linked safety event unavailable.")

    if not evidence_records:
        pending_items.append("Supporting evidence files not uploaded.")

    if not compliance_records:
        pending_items.append(
            "Compliance findings are not linked to this incident."
        )

    if insurance is None:
        pending_items.append("Insurance assessment not available.")

    claim_document = {
        "document_title": "Construction Safety Insurance Claim Report",
        "incident": {
            "incident_id": incident.id,
            "incident_type": incident.incident_type,
            "description": incident.incident_description,
            "status": incident.status,
            "event_id": incident.event_id,
        },
        "safety_event": (
            {
                "event_id": event.id,
                "event_type": event.event_type,
                "detected_object": event.detected_object,
                "severity": event.severity,
                "likelihood": event.likelihood,
                "risk_score": event.risk_score,
                "risk_level": event.risk_level,
            }
            if event else None
        ),
        "insurance_assessment": (
            {
                "assessment_id": insurance.id,
                "severity": insurance.severity,
                "estimated_cost": insurance.estimated_cost,
                "assessment_status": insurance.assessment_status,
                "assessment_report": insurance.assessment_report,
            }
            if insurance else None
        ),
        "compliance_findings": [
            {
                "check_id": item.id,
                "policy_name": item.policy_name,
                "status": item.status,
                "remarks": item.remarks,
            }
            for item in compliance_records
        ],
        "evidence": [
            {
                "evidence_id": item.id,
                "file_name": item.file_name,
                "file_type": item.file_type,
                "file_path": item.file_path,
                "uploaded_at": item.uploaded_at,
            }
            for item in evidence_records
        ],
        "documentation_status": (
            "Complete"
            if not pending_items
            else "Pending Additional Documentation"
        ),
        "pending_items": pending_items,
        "recommendation": (
            "Obtain supporting evidence, verify compliance findings, "
            "and complete supervisor and insurance review before "
            "submitting the claim."
        ),
        "disclaimer": (
            "This is an automatically generated preliminary report. "
            "It is not a confirmed insurance claim or settlement."
        ),
    }

    return claim_document
