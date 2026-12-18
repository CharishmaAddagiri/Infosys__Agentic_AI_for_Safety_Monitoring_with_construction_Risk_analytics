
from typing import TypedDict, List, Dict, Any

from langgraph.graph import StateGraph, START, END

from hazard_analyzer import analyze_detections


# --------------------------------------------------
# LANGGRAPH STATE
# --------------------------------------------------

class SafetyState(TypedDict, total=False):
    detections: List[Dict[str, Any]]
    risk_analysis: Dict[str, Any]
    workflow_status: str
    recommended_action: str


# --------------------------------------------------
# NODE 1: SAFETY ANALYSIS
# --------------------------------------------------

def safety_analysis_node(state: SafetyState) -> dict:
    """
    Analyze YOLO detections using the existing
    hazard analyzer.
    """

    detections = state.get("detections", [])

    analysis = analyze_detections(detections)

    return {
        "risk_analysis": analysis
    }


# --------------------------------------------------
# CONDITIONAL ROUTING
# --------------------------------------------------

def route_safety_result(state: SafetyState) -> str:
    """
    Decide which node should execute next.
    """

    analysis = state.get("risk_analysis", {})

    concern_count = analysis.get(
        "safety_concern_count", 0
    )

    if concern_count > 0:
        return "safety_alert"

    return "safe_result"


# --------------------------------------------------
# NODE 2: SAFETY ALERT
# --------------------------------------------------

def safety_alert_node(state: SafetyState) -> dict:
    """
    Handle cases where safety concerns are detected.
    """

    return {
        "workflow_status": "Safety concerns detected",
        "recommended_action": (
            "Review the detected PPE violations "
            "and verify them with a safety supervisor."
        )
    }


# --------------------------------------------------
# NODE 3: SAFE RESULT
# --------------------------------------------------

def safe_result_node(state: SafetyState) -> dict:
    """
    Handle cases where no supported safety concerns
    were identified.
    """

    return {
        "workflow_status": "No supported safety concerns detected",
        "recommended_action": (
            "No supported PPE concerns were identified. "
            "Continue routine safety monitoring."
        )
    }


# --------------------------------------------------
# BUILD LANGGRAPH WORKFLOW
# --------------------------------------------------

workflow = StateGraph(SafetyState)

workflow.add_node(
    "safety_analysis",
    safety_analysis_node
)

workflow.add_node(
    "safety_alert",
    safety_alert_node
)

workflow.add_node(
    "safe_result",
    safe_result_node
)


# Starting point
workflow.add_edge(
    START,
    "safety_analysis"
)


# Conditional routing
workflow.add_conditional_edges(
    "safety_analysis",
    route_safety_result,
    {
        "safety_alert": "safety_alert",
        "safe_result": "safe_result"
    }
)


# End points
workflow.add_edge(
    "safety_alert",
    END
)

workflow.add_edge(
    "safe_result",
    END
)


# Compile the graph
graph = workflow.compile()


# --------------------------------------------------
# FUNCTION TO INVOKE THE GRAPH
# --------------------------------------------------

def run_safety_workflow(detections: list) -> dict:
    """
    Execute the LangGraph workflow with YOLO detections.
    """

    initial_state = {
        "detections": detections
    }

    final_state = graph.invoke(initial_state)

    return final_state
