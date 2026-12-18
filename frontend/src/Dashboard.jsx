
import { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import "./Dashboard.css";

const API_URL = "http://127.0.0.1:8000";

const navItems = [
  { icon: "▦", label: "Overview" },
  { icon: "▣", label: "Projects" },
  { icon: "⚠", label: "Site Risks" },
  { icon: "⬡", label: "Safety Incidents" },
  { icon: "☑", label: "Compliance" },
  { icon: "▱", label: "Insurance" },
  { icon: "▤", label: "Claim Documentation" },
  { icon: "✳", label: "AI Agents" },
  { icon: "♧", label: "Alerts" },
  { icon: "◉", label: "Profile" },
];

const pageInfo = {
  Projects: {
    eyebrow: "PROJECT MANAGEMENT",
    title: "Construction Projects",
    description: "Manage construction projects and their safety monitoring.",
  },
  "Site Risks": {
    eyebrow: "RISK INTELLIGENCE",
    title: "Site Risk Assessment",
    description: "Review preliminary risks returned by the Risk Assessment Agent.",
  },
  "Safety Incidents": {
    eyebrow: "INCIDENT MANAGEMENT",
    title: "Safety Incidents",
    description: "Review potential safety concerns identified during image analysis.",
  },
  Compliance: {
    eyebrow: "SAFETY STANDARDS",
    title: "PPE Compliance",
    description: "Review model-based PPE observations. Human verification is required.",
  },
  Insurance: {
    eyebrow: "INSURANCE & COVERAGE",
    title: "Insurance Management",
    description: "Insurance records are not connected to the current backend.",
  },
  "Claim Documentation": {
  eyebrow: "CLAIMS & REPORTING",
  title: "Claim Documentation",
  description: "Generate and review preliminary insurance claim reports.",
},
  "AI Agents": {
    eyebrow: "AGENTIC AI WORKSPACE",
    title: "AI Agents",
    description: "The two implemented agents in the SiteGuard AI workflow.",
  },
  Alerts: {
    eyebrow: "ALERT CENTER",
    title: "Safety Alerts",
    description: "Review potential hazards from the latest image assessment.",
  },
};

function MetricCard({ label, value, note, icon, tone = "blue" }) {
  return (
    <article className="dash-card dash-metric-card">
      <div className="dash-card-top">
        <span>{label}</span>
        <span className={`dash-card-icon ${tone}`}>{icon}</span>
      </div>
      <strong>{value}</strong>
      <div className="dash-metric-foot">
        <span>{note}</span>
      </div>
    </article>
  );
}

function RiskBadge({ level }) {
  const tone = String(level || "Unknown").toLowerCase();
  return (
    <span className={`dash-severity severity-${tone}`}>
      {level || "Unknown"}
    </span>
  );
}

function Overview({ analysisResult, onOpenAgents, zoneAnalytics }) {
  const detections = analysisResult?.detections ?? [];
  const observations = analysisResult?.risk_analysis?.observations ?? [];

  const highRiskCount = observations.filter((item) =>
    ["high", "critical"].includes(
      String(item.risk_level).toLowerCase()
    )
  ).length;

  const averageRisk = observations.length
    ? (
        observations.reduce(
          (total, item) => total + (Number(item.risk_score) || 0),
          0
        ) / observations.length
      ).toFixed(1)
    : null;

  const metrics = [
    {
      label: "Detections in latest image",
      value: analysisResult ? (analysisResult.detection_count ?? detections.length) : "—",
      note: analysisResult ? "Actual model detections" : "Analyze an image to begin",
      icon: "⌁",
      tone: "blue",
    },
    {
      label: "High / critical observations",
      value: analysisResult ? highRiskCount : "—",
      note: "From latest risk assessment",
      icon: "!",
      tone: "red",
    },
    {
      label: "Average observation risk",
      value: averageRisk === null ? "—" : `${averageRisk}/25`,
      note: observations.length ? "Average of assessed observations" : "No assessed observations",
      icon: "◎",
      tone: "amber",
    },
    {
      label: "Zones with analyzed images",
      value: zoneAnalytics?.zones_with_analyzed_images ?? 0,
      note: `${zoneAnalytics?.total_configured_zones ?? 4} configured construction zones`,
      icon: "⌖",
      tone: "green",
    },
  ];

  return (
    <>
      <div className="dash-site-banner">
        <div className="dash-banner-icon">⌂</div>
        <div className="dash-banner-copy">
          <strong>
            SiteGuard AI
          </strong>
          <span>Construction safety monitoring workspace</span>
        </div>
        <div className="dash-banner-right">
          <span>ANALYSIS STATUS</span>
          <strong>{analysisResult ? "Image analyzed" : "Awaiting image"}</strong>
        </div>
      </div>

      <div className="dash-section-title">
        <div>
          <h2>Safety overview</h2>
          <p>Metrics reflect the latest analyzed image, not site-wide totals.</p>
        </div>
        <span className="dash-period">Latest analysis</span>
      </div>

      <div className="dash-metrics-grid">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="dash-lower-grid">
        <article className="dash-card dash-chart-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Latest analysis summary</h2>
              <p>Results returned by the connected backend</p>
            </div>
          </div>

          {!analysisResult ? (
            <p>
              No analysis available yet. Open AI Agents to upload an image and run the existing detection or risk-assessment workflow.
            </p>
          ) : (
            <div className="dash-legend-list">
              <div>
                <i className="low" />
                <span>Raw detections</span>
                <b>{analysisResult.detection_count ?? detections.length}</b>
              </div>
              <div>
                <i className="medium" />
                <span>Assessed observations</span>
                <b>{observations.length}</b>
              </div>
              <div>
                <i className="high" />
                <span>Potential safety concerns</span>
                <b>{analysisResult.risk_analysis?.safety_concern_count ?? 0}</b>
              </div>
            </div>
          )}
        </article>

        <article className="dash-card dash-summary-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Risk distribution</h2>
              <p>Assessed observations in the latest image</p>
            </div>
          </div>

          {observations.length === 0 ? (
            <p>
              {analysisResult
                ? "No supported observations were returned by the risk analyzer."
                : "Risk distribution will appear after image analysis."}
            </p>
          ) : (
            <div className="dash-legend-list">
              {["Critical", "High", "Medium", "Low"].map((level) => {
                const count = observations.filter(
                  (item) =>
                    String(item.risk_level).toLowerCase() ===
                    level.toLowerCase()
                ).length;

                return (
                  <div key={level}>
                    <i className={level.toLowerCase()} />
                    <span>{level}</span>
                    <b>{count}</b>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>

      <article className="dash-card dash-hazards-card">
        <div className="dash-panel-heading">
          <div>
            <h2>Latest assessed observations</h2>
            <p>Preliminary results from the Risk Assessment Agent</p>
          </div>
        </div>

        {!analysisResult ? (
          <p>Analyze an image to view observations here.</p>
        ) : observations.length === 0 ? (
          <p>No supported observations were returned for this image.</p>
        ) : (
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>OBSERVATION</th>
                  <th>CATEGORY</th>
                  <th>RISK SCORE</th>
                  <th>RISK LEVEL</th>
                </tr>
              </thead>
              <tbody>
                {observations.map((item, index) => (
                  <tr key={`${item.detected_object}-${index}`}>
                    <td>{item.description}</td>
                    <td>{item.category}</td>
                    <td>{item.risk_score}/25</td>
                    <td><RiskBadge level={item.risk_level} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      <article className="dash-card dash-agent-launch">
        <div className="dash-panel-heading">
          <div>
            <h2>Explore AI Agents</h2>
            <p>Open the Hazard Detection and Risk Assessment agents.</p>
          </div>
          <button type="button" className="dash-primary-button" onClick={onOpenAgents}>Explore AI Agents →</button>
        </div>
      </article>
    </>
  );
}

function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [projectName, setProjectName] = useState("");
  const [location, setLocation] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const COLORS = ["#2563eb", "#f59e0b", "#ef4444", "#10b981", "#8b5cf6"];

  async function loadProjects() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/projects`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load projects.");
      }

      const items = data.projects || [];
      setProjects(items);

      if (items.length && !items.some(p => String(p.id) === String(selectedId))) {
        setSelectedId(String(items[0].id));
      }

      if (!items.length) {
        setSelectedId("");
        setAnalytics(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadAnalytics(id) {
    if (!id) return;

    try {
      setError("");
      const response = await fetch(`${API_URL}/projects/${id}/analytics`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load project analytics.");
      }

      setAnalytics(data);
    } catch (err) {
      setAnalytics(null);
      setError(err.message);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedId) loadAnalytics(selectedId);
  }, [selectedId]);

  async function saveProject(event) {
    event.preventDefault();

    if (!projectName.trim()) {
      setError("Enter a project name.");
      return;
    }

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/projects/${editingId}`
          : `${API_URL}/projects`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_name: projectName.trim(),
            location: location.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save project.");
      }

      const newId = editingId || data.project?.id;
      setProjectName("");
      setLocation("");
      setEditingId(null);

      await loadProjects();

      if (newId) setSelectedId(String(newId));
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(project) {
    setEditingId(project.id);
    setProjectName(project.project_name || "");
    setLocation(project.location || "");
  }

  async function deleteProject(id) {
    if (!window.confirm("Delete this project?")) return;

    try {
      const response = await fetch(`${API_URL}/projects/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete project.");
      }

      setSelectedId("");
      setAnalytics(null);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  const riskData = Object.entries(analytics?.risk_breakdown || {})
    .map(([name, value]) => ({ name, value }));

  const zoneData = Object.entries(analytics?.zone_breakdown || {})
    .map(([name, value]) => ({ name, value }));

  const selectedProject = projects.find(
    p => String(p.id) === String(selectedId)
  );

  const totalIncidents = projects.reduce(
    (sum, p) => sum + Number(p.incident_count || 0), 0
  );

  return (
    <section>
      <div className="dash-metrics-grid">
        <MetricCard
          label="Total Projects"
          value={projects.length}
          note="Registered construction projects"
          icon="▣"
        />
        <MetricCard
          label="Linked Incidents"
          value={totalIncidents}
          note="Across all projects"
          icon="⚠"
          tone="orange"
        />
        <MetricCard
          label="Project Safety Events"
          value={analytics?.total_events ?? 0}
          note="Selected project"
          icon="◉"
          tone="green"
        />
        <MetricCard
          label="Project Incidents"
          value={analytics?.total_incidents ?? 0}
          note="Selected project"
          icon="▤"
          tone="blue"
        />
      </div>

      <article className="dash-card" style={{ padding: 24, marginTop: 20 }}>
        <div className="dash-panel-heading">
          <div>
            <h2>{editingId ? "Edit Project" : "Create New Project"}</h2>
            <p>Register and manage construction projects.</p>
          </div>
        </div>

        <form
          onSubmit={saveProject}
          style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}
        >
          <input
            value={projectName}
            onChange={e => setProjectName(e.target.value)}
            placeholder="Project name"
            required
            style={{ padding: 12, border: "1px solid #d1d5db", borderRadius: 8, flex: 1, minWidth: 200 }}
          />

          <input
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="Project location"
            style={{ padding: 12, border: "1px solid #d1d5db", borderRadius: 8, flex: 1, minWidth: 200 }}
          />

          <button className="dash-primary-button" type="submit">
            {editingId ? "Update Project" : "Add Project"}
          </button>

          {editingId && (
            <button
              type="button"
              className="dash-export"
              onClick={() => {
                setEditingId(null);
                setProjectName("");
                setLocation("");
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </article>

      {error && (
        <p role="alert" style={{ color: "#dc2626", marginTop: 14 }}>
          {error}
        </p>
      )}

      <article className="dash-card" style={{ padding: 24, marginTop: 20 }}>
        <div className="dash-panel-heading">
          <div>
            <h2>Registered Projects</h2>
            <p>Choose a project to view its safety performance.</p>
          </div>
          <button className="dash-export" onClick={loadProjects}>
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading projects...</p>
        ) : projects.length === 0 ? (
          <p>No projects registered yet. Create your first project above.</p>
        ) : (
          <div className="dash-table-wrap" style={{ marginTop: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>PROJECT</th>
                  <th>LOCATION</th>
                  <th>INCIDENTS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(project => (
                  <tr key={project.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedId(String(project.id))}
                        style={{
                          border: 0,
                          background: "none",
                          cursor: "pointer",
                          color: "#2563eb",
                          fontWeight: 600,
                        }}
                      >
                        {project.project_name}
                      </button>
                      <small>Project ID: {project.id}</small>
                    </td>
                    <td>{project.location || "—"}</td>
                    <td>{project.incident_count ?? 0}</td>
                    <td>
                      <button className="dash-export" onClick={() => startEdit(project)}>
                        Edit
                      </button>{" "}
                      <button
                        className="dash-export"
                        onClick={() => deleteProject(project.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {selectedProject && (
        <>
          <article className="dash-card" style={{ padding: 24, marginTop: 20 }}>
            <h2>{selectedProject.project_name} — Safety Analytics</h2>
            <p>{selectedProject.location || "Location not specified"}</p>
            <p style={{ marginTop: 10 }}>
              Safety events: <strong>{analytics?.total_events ?? 0}</strong>
              {"  "} | Incidents: <strong>{analytics?.total_incidents ?? 0}</strong>
            </p>
          </article>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 20,
              marginTop: 20,
            }}
          >
            <article className="dash-card" style={{ padding: 24 }}>
              <h2>Risk Level Distribution</h2>
              {riskData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={riskData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {riskData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p>No risk data available for this project.</p>}
            </article>

            <article className="dash-card" style={{ padding: 24 }}>
              <h2>Safety Events by Zone</h2>
              {zoneData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={zoneData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#2563eb" name="Safety events" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p>No zone data available for this project.</p>}
            </article>
          </div>
        </>
      )}
    </section>
  );
}

function GenericPage({ active, analysisResult, onSelectAgent, onGoAnalyze }) {
  const detections = analysisResult?.detections ?? [];
  const observations = analysisResult?.risk_analysis?.observations ?? [];

  if (active === "AI Agents") {
    return (
      <div className="dash-agent-workspace">
        <div className="dash-metrics-grid">
          <button type="button" className="dash-card dash-metric-card dash-agent-choice" style={{ textAlign: "left", cursor: "pointer", color: "inherit", font: "inherit" }} onClick={() => onSelectAgent("detection")}>
            <div className="dash-card-top">
              <span>AGENT 01</span>
              <span className="dash-card-icon blue">⌁</span>
            </div>
            <strong>Hazard Detection Agent</strong>
            <p>Upload a construction image to detect PPE classes and inspect bounding boxes.</p>
            <span className="dash-period">Open agent →</span>
          </button>
          <button type="button" className="dash-card dash-metric-card dash-agent-choice" style={{ textAlign: "left", cursor: "pointer", color: "inherit", font: "inherit" }} onClick={() => onSelectAgent("risk")}>
            <div className="dash-card-top">
              <span>AGENT 02</span>
              <span className="dash-card-icon green">◎</span>
            </div>
            <strong>Risk Assessment Agent</strong>
            <p>Run image analysis and review supported observations, scores, and risk levels.</p>
            <span className="dash-period">Open agent →</span>
          </button>
        </div>
      </div>
    );
  }

  let title = active;
  let rows = [];

  if (active === "Site Risks" || active === "Alerts") {
    title = active === "Alerts" ? "Potential safety concerns" : "Risk observations";
    rows = observations
      .filter((item) => item.is_safety_concern)
      .map((item, index) => [
        item.description,
        item.category,
        `${item.risk_score}/25`,
        item.risk_level,
        index,
      ]);
  } else if (active === "Safety Incidents") {
    title = "Observations requiring human review";
    rows = observations.map((item, index) => [
      item.description,
      item.category,
      `${Math.round((item.confidence ?? 0) * 100)}%`,
      item.risk_level,
      index,
    ]);
  } else if (active === "Compliance") {
    title = "PPE detections and concerns";
    rows = observations.map((item, index) => [
      item.description,
      item.category,
      `${Math.round((item.confidence ?? 0) * 100)}%`,
      item.is_safety_concern ? "Review required" : "Detected",
      index,
    ]);
  } else if (active === "Projects") {
    rows = analysisResult
      ? [["Latest image analysis", `${detections.length} detections`, `${observations.length} assessed observations`, 0]]
      : [];
  } else if (active === "Insurance") {
    rows = [
      ["Insurance records", "Not connected", "No insurance API is configured", 0],
    ];
  }

  return (
    <>
      <div className="dash-metrics-grid">
        <MetricCard
          label="Latest image detections"
          value={analysisResult ? detections.length : "—"}
          note="Actual detector output"
          icon="⌁"
        />
        <MetricCard
          label="Assessed observations"
          value={analysisResult ? observations.length : "—"}
          note="Latest risk analysis"
          icon="◎"
          tone="amber"
        />
        <MetricCard
          label="Potential safety concerns"
          value={
            analysisResult
              ? observations.filter((item) => item.is_safety_concern).length
              : "—"
          }
          note="Requires human verification"
          icon="!"
          tone="red"
        />
      </div>

      <article className="dash-card dash-hazards-card">
        <div className="dash-panel-heading">
          <div>
            <h2>{title}</h2>
            <p>Data from the latest image analysis only</p>
          </div>
        </div>

        {!analysisResult ? (
          <div className="dash-empty-state">
            <div className="dash-empty-icon" aria-hidden="true">{active === "Insurance" ? "▤" : active === "Compliance" ? "✓" : active === "Alerts" ? "♧" : active === "Projects" ? "▦" : active === "Safety Incidents" ? "＋" : "⌁"}</div>
            <h3>{active === "Insurance" ? "Insurance data isn't connected yet" : active === "Safety Incidents" ? "No incident observations to review yet" : active === "Compliance" ? "PPE observations will appear here" : active === "Alerts" ? "No image-based alerts yet" : active === "Site Risks" ? "Your risk assessment is waiting" : "Your project insights will appear here"}</h3>
            <p>{active === "Insurance" ? "Insurance records are not provided by the current backend. You can still analyze a site image to review safety observations." : "Analyze a construction-site image to populate this page with the latest detector output and supported observations."}</p>
            <button type="button" className="dash-primary-action" onClick={onGoAnalyze}>Go to image analysis <span aria-hidden="true">→</span></button>
          </div>
        ) : rows.length === 0 ? (
          <div className="dash-empty-state compact">
            <div className="dash-empty-icon" aria-hidden="true">✓</div>
            <h3>No matching observations in this image</h3>
            <p>The latest analysis did not return records for this section. This does not establish that the site is risk-free.</p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>DESCRIPTION</th>
                  <th>CATEGORY</th>
                  <th>DETAIL</th>
                  <th>STATUS / LEVEL</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row[0]}-${row[row.length - 1]}`}>
                    {row.slice(0, -1).map((cell, index) => (
                      <td key={index}>
                        {index === 3 && ["High", "Critical", "Medium", "Low"].includes(cell)
                          ? <RiskBadge level={cell} />
                          : cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

    </>
  );
}

const CHART_COLORS = {
  Critical: "#e96872",
  High: "#f4b45e",
  Medium: "#638bff",
  Low: "#53c7a0",
  Open: "#eab052",
  Acknowledged: "#638bff",
  Resolved: "#53c7a0",
};

function AnalyticsSection({ analytics, zoneAnalytics, loading, error, onRefresh }) {
  const riskData = Object.entries(analytics?.risk_level_breakdown || {}).map(
    ([name, value]) => ({ name, value })
  );
  const statusData = Object.entries(analytics?.alert_status_breakdown || {}).map(
    ([name, value]) => ({ name, value })
  );
  const categoryData = Object.entries(analytics?.violation_category_breakdown || {}).map(
    ([name, value]) => ({ name, value })
  );
  const zoneData = (zoneAnalytics?.zones || []).map((zone) => ({
    ...zone,
    chart_name: zone.zone_name.replace(/^Zone [A-D] - /, ""),
  }));

  return (
    <section className="dash-analytics-section">
      <div className="dash-section-title">
        <div>
          <h2>Site-wide safety analytics</h2>
          <p>Live totals calculated from saved PostgreSQL events and alerts.</p>
        </div>
        <button type="button" className="dash-export" onClick={onRefresh} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      {error && <p className="dash-data-error" role="alert">{error}</p>}
      {loading && !analytics ? (
        <div className="dash-card dash-data-state">Loading safety analytics...</div>
      ) : !analytics ? (
        <div className="dash-card dash-data-state">Analytics are not available. Check that the FastAPI backend is running.</div>
      ) : (
        <>
          <div className="dash-metrics-grid dash-analytics-metrics">
            <MetricCard label="Total PPE violations" value={analytics.total_ppe_violations ?? 0} note="Saved violation events" icon="⚠" tone="red" />
            <MetricCard label="Total safety alerts" value={analytics.total_safety_alerts ?? 0} note="Generated alert records" icon="♧" tone="blue" />
            <MetricCard label="High-risk events" value={analytics.high_risk_events ?? 0} note="Risk level: High" icon="!" tone="amber" />
            <MetricCard label="Average risk score" value={`${analytics.average_risk_score ?? 0}/25`} note={`Critical events: ${analytics.critical_risk_events ?? 0}`} icon="◎" tone="green" />
          </div>

          <div className="dash-analytics-grid">
            <article className="dash-card dash-analytics-card">
              <div className="dash-panel-heading"><div><h2>Risk level distribution</h2><p>Saved PPE violation events by risk level</p></div></div>
              {riskData.length ? (
                <div className="dash-chart-frame">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={88} label={({ name, value }) => `${name}: ${value}`}>
                        {riskData.map((entry) => <Cell key={entry.name} fill={CHART_COLORS[entry.name] || "#8b9bb4"} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="dash-chart-empty">No risk-level records yet.</p>}
            </article>

            <article className="dash-card dash-analytics-card">
              <div className="dash-panel-heading"><div><h2>Alert status</h2><p>Current workflow status of generated alerts</p></div></div>
              {statusData.length ? (
                <div className="dash-chart-frame">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={statusData} margin={{ top: 12, right: 12, left: -18, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="Alerts" radius={[7, 7, 0, 0]}>
                        {statusData.map((entry) => <Cell key={entry.name} fill={CHART_COLORS[entry.name] || "#638bff"} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="dash-chart-empty">No alert records yet.</p>}
            </article>
          </div>

          <article className="dash-card dash-analytics-card dash-category-card">
            <div className="dash-panel-heading"><div><h2>Violation categories</h2><p>Number of saved events in each category</p></div></div>
            {categoryData.length ? (
              <div className="dash-chart-frame">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryData} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Violations" fill="#638bff" radius={[7, 7, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="dash-chart-empty">No violation categories recorded yet.</p>}
          </article>

          <article className="dash-card dash-analytics-card dash-category-card">
            <div className="dash-panel-heading">
              <div>
                <h2>Zone-wise safety analytics</h2>
                <p>Saved image analyses and PPE violation events by selected construction zone</p>
              </div>
            </div>
            <div className="dash-metrics-grid dash-analytics-metrics">
              <MetricCard
                label="Configured zones"
                value={zoneAnalytics?.total_configured_zones ?? 4}
                note="Available site zones"
                icon="⌖"
                tone="blue"
              />
              <MetricCard
                label="Zones with analyzed images"
                value={zoneAnalytics?.zones_with_analyzed_images ?? 0}
                note="Zones with saved image analyses"
                icon="▣"
                tone="green"
              />
            </div>
            {zoneData.length ? (
              <>
                <div className="dash-chart-frame">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={zoneData} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="chart_name" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip
                        labelFormatter={(label) => `Zone: ${label}`}
                        formatter={(value, name) => [value, name === "violation_count" ? "PPE violations" : name]}
                      />
                      <Bar dataKey="violation_count" name="PPE violations" fill="#638bff" radius={[7, 7, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="dash-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>CONSTRUCTION ZONE</th>
                        <th>ANALYZED IMAGES</th>
                        <th>PPE VIOLATIONS</th>
                        <th>AVERAGE RISK</th>
                        <th>HIGH</th>
                        <th>CRITICAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zoneData.map((zone) => (
                        <tr key={zone.zone_name}>
                          <td>{zone.zone_name}</td>
                          <td>{zone.analyzed_images}</td>
                          <td>{zone.violation_count}</td>
                          <td>{zone.average_risk_score === null ? "No data" : `${zone.average_risk_score}/25`}</td>
                          <td>{zone.high_risk_count}</td>
                          <td>{zone.critical_risk_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="dash-chart-empty">Zone analytics are not available yet.</p>
            )}
            <p className="dash-analytics-disclaimer">
              A zone with no recorded violations has no risk score available; this does not confirm that the zone is safe.
            </p>
          </article>
        </>
      )}
      <p className="dash-analytics-disclaimer">Analytics summarize recorded model-based observations. They are not a substitute for an on-site safety inspection.</p>
    </section>
  );
}

function AlertsPage({ alerts, loading, error, onRefresh, onUpdateStatus }) {
  return (
    <section className="dash-card dash-alert-history">
      <div className="dash-panel-heading">
        <div><h2>Alert history</h2><p>Alerts saved in PostgreSQL, including status and timestamps.</p></div>
        <button type="button" className="dash-export" onClick={onRefresh} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
      </div>
      {error && <p className="dash-data-error" role="alert">{error}</p>}
      {loading && !alerts.length ? <p className="dash-data-state">Loading alert history...</p> : !alerts.length ? (
        <div className="dash-empty-state compact"><div className="dash-empty-icon">♧</div><h3>No saved alerts yet</h3><p>Upload a construction-site image with a supported safety concern to generate an alert.</p></div>
      ) : (
        <div className="dash-table-wrap">
          <table>
            <thead><tr><th>ALERT</th><th>DETECTION</th><th>ZONE</th><th>RISK</th><th>STATUS</th><th>CREATED</th><th>UPDATE STATUS</th></tr></thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.alert_id}>
                  <td><strong>{alert.title}</strong><small className="dash-table-subtext">Alert #{alert.alert_id} · Event #{alert.event_id}</small></td>
                  <td>{alert.description || alert.detected_object}</td>
                  <td>{alert.zone_name || "Unassigned"}</td>
                  <td><RiskBadge level={alert.risk_level} /><small className="dash-table-subtext">Score: {alert.risk_score ?? "—"}/25</small></td>
                  <td><span className={`dash-status-pill status-${String(alert.status).toLowerCase()}`}>{alert.status}</span></td>
                  <td>{alert.created_at ? new Date(alert.created_at).toLocaleString() : "—"}</td>
                  <td>
                    <select aria-label={`Update status for alert ${alert.alert_id}`} value={alert.status} onChange={(event) => onUpdateStatus(alert.alert_id, event.target.value)}>
                      <option value="Open">Open</option>
                      <option value="Acknowledged">Acknowledged</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ProfilePage({ accountUser, accountEmail, accountName }) {
  const [details, setDetails] = useState(() => {
    try { return JSON.parse(localStorage.getItem("siteguard_profile_details") || "{}"); }
    catch { return {}; }
  });
  const [saved, setSaved] = useState(false);

  function update(field, value) {
    setDetails((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function saveProfile(event) {
    event.preventDefault();
    localStorage.setItem("siteguard_profile_details", JSON.stringify(details));
    setSaved(true);
  }

  const fields = [
    { key: "name", label: "Full name", placeholder: "Enter your full name", value: details.name ?? accountUser?.full_name ?? accountUser?.name ?? "" },
    { key: "phone", label: "Phone number", placeholder: "Enter phone number", value: details.phone ?? accountUser?.phone ?? "", type: "tel" },
    { key: "address", label: "Address", placeholder: "Enter your address", value: details.address ?? accountUser?.address ?? "" },
    { key: "site", label: "Construction site / project", placeholder: "Enter the site you work at", value: details.site ?? accountUser?.site_name ?? accountUser?.work_site ?? "" },
  ];

  return (
    <section className="dash-profile-page">
      <div className="dash-profile-hero">
        <div className="dash-avatar dash-profile-large">{(accountName || "U").split(/[\s._-]+/).filter(Boolean).slice(0,2).map((part) => part[0].toUpperCase()).join("")}</div>
        <div><h2>{details.name || accountName}</h2><p>{accountEmail || "No email available"}</p></div>
      </div>
      <form className="dash-profile-form" onSubmit={saveProfile}>
        <h2>Personal details</h2>
        <div className="dash-profile-fields">
          {fields.map((field) => (
            <label className={field.key === "address" ? "wide" : ""} key={field.key}>
              <span>{field.label}</span>
              <input type={field.type || "text"} value={field.value} placeholder={field.placeholder} onChange={(event) => update(field.key, event.target.value)} />
            </label>
          ))}
          <label className="wide">
            <span>Account email</span>
            <input type="email" value={accountEmail} readOnly />
          </label>
        </div>
        <div className="dash-profile-form-actions">
          <button className="dash-primary-action" type="submit">Save details</button>
          {saved && <span className="dash-profile-saved" role="status">Saved</span>}
        </div>
        <p className="dash-profile-note">Personal details are saved in this browser. Account email is managed by your sign-in account.</p>
      </form>
    </section>
  );
}


function CompliancePage({ checklists, loading, error, onRefresh }) {
  // Collect policy records from all saved inspections
  const policyChecks = checklists.flatMap((record) =>
    Array.isArray(record.checklist_data?.checklist)
      ? record.checklist_data.checklist.map((policy) => ({
          ...policy,
          zone_name: record.zone_name || "Unspecified zone",
          inspection_id: record.id,
        }))
      : []
  );

  // Existing summary metrics
  const totalPolicies = checklists.reduce(
    (sum, item) => sum + (Number(item.total_policies) || 0), 0
  );

  const reviewRequired = checklists.reduce(
    (sum, item) => sum + (Number(item.review_required) || 0), 0
  );

  const notEvaluated = checklists.reduce(
    (sum, item) => sum + (Number(item.not_evaluated) || 0), 0
  );

  // Policy status distribution
  const statusData = Object.entries(
    policyChecks.reduce((counts, policy) => {
      const status =
        String(policy.status || "Unspecified").trim() || "Unspecified";

      counts[status] = (counts[status] || 0) + 1;
      return counts;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  // Zone-wise inspections
  const zoneData = Object.entries(
    checklists.reduce((counts, record) => {
      const zone = String(record.zone_name || "Unspecified zone");
      counts[zone] = (counts[zone] || 0) + 1;
      return counts;
    }, {})
  )
    .map(([name, inspections]) => ({ name, inspections }))
    .sort((a, b) => b.inspections - a.inspections);

  // Policy-wise checklist records
  const policyData = Object.entries(
    policyChecks.reduce((counts, policy) => {
      const name = String(
        policy.policy_name || policy.policy_id || "Unnamed policy"
      );

      counts[name] = (counts[name] || 0) + 1;
      return counts;
    }, {})
  )
    .map(([name, checks]) => ({ name, checks }))
    .sort((a, b) => b.checks - a.checks)
    .slice(0, 10);

  return (
    <section className="dash-analytics-section">

      {/* SUMMARY CARDS */}
      <div className="dash-metrics-grid">
        <MetricCard
          label="Inspections"
          value={checklists.length}
          note="Saved inspection records"
          icon="▣"
        />

        <MetricCard
          label="Policies recorded"
          value={totalPolicies}
          note="Across saved inspections"
          icon="☑"
          tone="blue"
        />

        <MetricCard
          label="Review required"
          value={reviewRequired}
          note="Requires supervisor verification"
          icon="!"
          tone="red"
        />

        <MetricCard
          label="Not evaluated"
          value={notEvaluated}
          note="Insufficient supported evidence"
          icon="◎"
          tone="amber"
        />
      </div>

      {error && (
        <p className="dash-data-error" role="alert">
          {error}
        </p>
      )}

      {/* ANALYTICS CHARTS */}
      <div className="dash-analytics-grid dash-compliance-analytics-grid">

        {/* POLICY STATUS PIE CHART */}
        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Recorded policy status</h2>
              <p>
                Distribution of status values saved in each checklist
              </p>
            </div>
          </div>

          {statusData.length ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={86}
                    label={({ name, value }) =>
                      `${name}: ${value}`
                    }
                  >
                    {statusData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={
                          CHART_COLORS[entry.name] ||
                          [
                            "#638bff",
                            "#53c7a0",
                            "#eab052",
                            "#e96872",
                            "#8b9bb4",
                          ][index % 5]
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No policy status values have been recorded yet.
            </p>
          )}
        </article>

        {/* ZONE-WISE BAR CHART */}
        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Zone-wise inspections</h2>
              <p>
                Number of saved compliance inspections by zone
              </p>
            </div>
          </div>

          {zoneData.length ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={zoneData}
                  margin={{
                    top: 12,
                    right: 12,
                    left: -18,
                    bottom: 8,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10 }}
                  />

                  <Tooltip
                    formatter={(value) => [
                      value,
                      "Inspections",
                    ]}
                  />

                  <Bar
                    dataKey="inspections"
                    name="Inspections"
                    fill="#638bff"
                    radius={[7, 7, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No zone-wise inspection records yet.
            </p>
          )}
        </article>
      </div>

      {/* POLICY-WISE ANALYTICS */}
      <article className="dash-card dash-analytics-card dash-category-card">
        <div className="dash-panel-heading">
          <div>
            <h2>Policy-wise checklist records</h2>
            <p>
              How often each policy appears across saved inspections
            </p>
          </div>
        </div>

        {policyData.length ? (
          <div className="dash-chart-frame dash-compliance-policy-chart">
            <ResponsiveContainer
              width="100%"
              height={Math.max(230, policyData.length * 42)}
            >
              <BarChart
                data={policyData}
                layout="vertical"
                margin={{
                  top: 8,
                  right: 24,
                  left: 12,
                  bottom: 8,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 10 }}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 10 }}
                />

                <Tooltip
                  formatter={(value) => [
                    value,
                    "Checklist records",
                  ]}
                />

                <Bar
                  dataKey="checks"
                  name="Checklist records"
                  fill="#638bff"
                  radius={[0, 7, 7, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="dash-chart-empty">
            No policy checklist records are available for comparison.
          </p>
        )}

        <p className="dash-analytics-disclaimer">
          Counts are calculated from checklist entries returned by
          the existing compliance endpoint. They represent recorded
          inspections and policy checks, not independently verified
          compliance outcomes.
        </p>
      </article>

      {/* INSPECTION HISTORY */}
      <article className="dash-card dash-hazards-card">
        <div className="dash-panel-heading">
          <div>
            <h2>Compliance inspection history</h2>
            <p>
              Policy checklists retrieved from PostgreSQL
            </p>
          </div>

          <button
            className="dash-export"
            type="button"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading && checklists.length === 0 ? (
          <p>Loading compliance records...</p>
        ) : checklists.length === 0 ? (
          <div className="dash-empty-state compact">
            <h3>No compliance inspections yet</h3>
            <p>
              Upload a construction-site image through AI Agents
              to create an inspection.
            </p>
          </div>
        ) : (
          checklists.map((record) => (
            <div
              key={record.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 18,
                marginTop: 16,
              }}
            >
              <div className="dash-panel-heading">
                <div>
                  <h3>Inspection #{record.id}</h3>

                  <p>
                    {record.zone_name} · Analysis #
                    {record.image_analysis_id}
                  </p>

                  <small>
                    {record.created_at
                      ? new Date(
                          record.created_at
                        ).toLocaleString()
                      : "Date unavailable"}
                  </small>
                </div>

                <span className="dash-period">
                  {record.total_policies} policies
                </span>
              </div>

              <div className="dash-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>POLICY</th>
                      <th>REQUIREMENT</th>
                      <th>SEVERITY</th>
                      <th>STATUS</th>
                      <th>EVIDENCE</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(record.checklist_data?.checklist || []).map(
                      (policy) => (
                        <tr
                          key={`${record.id}-${policy.policy_id}`}
                        >
                          <td>
                            <strong>
                              {policy.policy_name}
                            </strong>

                            <small className="dash-table-subtext">
                              {policy.policy_id}
                            </small>
                          </td>

                          <td>{policy.requirement}</td>

                          <td>
                            <RiskBadge level={policy.severity} />
                          </td>

                          <td>
                            <span className="dash-status-pill">
                              {policy.status}
                            </span>
                          </td>

                          <td>
                            {policy.evidence_count || 0}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>

              <p className="dash-analytics-disclaimer">
                {record.disclaimer}
              </p>
            </div>
          ))
        )}
      </article>
    </section>
  );
}


function InsurancePage({ assessments, loading, error, onRefresh }) {
  // Convert stored cost values into numbers for calculations.
  // Missing or non-numeric values are excluded.
  const getNumericCost = (value) => {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    const parsed = Number(
      String(value).replace(/,/g, "").replace(/[^\d.-]/g, "")
    );

    return Number.isFinite(parsed) ? parsed : null;
  };

  const formatCost = (value) =>
    new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
    }).format(value);

  const costRecords = assessments
    .map((item) => ({
      ...item,
      numericCost: getNumericCost(item.estimated_cost),
    }))
    .filter((item) => item.numericCost !== null);

  const totalEstimatedCost = costRecords.reduce(
    (sum, item) => sum + item.numericCost,
    0
  );

  const averageEstimatedCost =
    costRecords.length > 0
      ? totalEstimatedCost / costRecords.length
      : 0;

  const pendingCount = assessments.filter((item) =>
    ["review_required", "pending"].includes(
      String(item.assessment_status || "").toLowerCase()
    )
  ).length;

  const highRiskCount = assessments.filter(
    (item) =>
      String(item.severity || "").toLowerCase() === "high"
  ).length;

  // Cost comparison by incident
  const incidentCostMap = {};

  costRecords.forEach((item) => {
    const incident = `Incident #${item.incident_id ?? "Unknown"}`;

    incidentCostMap[incident] =
      (incidentCostMap[incident] || 0) + item.numericCost;
  });

  const incidentCostData = Object.entries(incidentCostMap)
    .map(([name, cost]) => ({ name, cost }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 10);

  // Assessment status distribution
  const statusData = Object.entries(
    assessments.reduce((counts, item) => {
      const status = item.assessment_status || "Unspecified";
      counts[status] = (counts[status] || 0) + 1;
      return counts;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  return (
    <section className="dash-analytics-section">

      {/* SUMMARY CARDS */}
      <div className="dash-metrics-grid">

        <MetricCard
          label="Total assessments"
          value={assessments.length}
          note="Saved insurance assessments"
          icon="▤"
        />

        <MetricCard
          label="Total estimated cost"
          value={formatCost(totalEstimatedCost)}
          note="Sum of available cost estimates"
          icon="₹"
          tone="blue"
        />

        <MetricCard
          label="Average estimated cost"
          value={formatCost(averageEstimatedCost)}
          note="Per assessment with an estimate"
          icon="↗"
          tone="amber"
        />

        <MetricCard
          label="Pending review"
          value={pendingCount}
          note={`${highRiskCount} high-severity assessments`}
          icon="◷"
          tone="red"
        />

      </div>

      {error && (
        <p className="dash-data-error" role="alert">
          {error}
        </p>
      )}

      {/* COST AND STATUS ANALYTICS */}
      <div className="dash-analytics-grid">

        {/* INCIDENT COST COMPARISON */}
        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Estimated cost by incident</h2>
              <p>
                Comparison of available insurance cost estimates
              </p>
            </div>
          </div>

          {incidentCostData.length > 0 ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={incidentCostData}
                  margin={{
                    top: 12,
                    right: 16,
                    left: 8,
                    bottom: 8,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis
                    tick={{ fontSize: 10 }}
                  />

                  <Tooltip
                    formatter={(value) => [
                      formatCost(value),
                      "Estimated cost",
                    ]}
                  />

                  <Bar
                    dataKey="cost"
                    name="Estimated cost"
                    fill="#638bff"
                    radius={[7, 7, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No numeric cost estimates are available yet.
            </p>
          )}
        </article>

        {/* ASSESSMENT STATUS */}
        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Assessment status distribution</h2>
              <p>
                Current status of saved insurance assessments
              </p>
            </div>
          </div>

          {statusData.length > 0 ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label={({ name, value }) =>
                      `${name}: ${value}`
                    }
                  >
                    {statusData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={
                          CHART_COLORS[entry.name] ||
                          [
                            "#638bff",
                            "#53c7a0",
                            "#eab052",
                            "#e96872",
                            "#8b9bb4",
                          ][index % 5]
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No insurance assessment statuses available.
            </p>
          )}
        </article>

      </div>

      {/* ASSESSMENT HISTORY */}
      <article className="dash-card dash-hazards-card">

        <div className="dash-panel-heading">
          <div>
            <h2>Insurance assessment history</h2>
            <p>
              Records retrieved from PostgreSQL
            </p>
          </div>

          <button
            type="button"
            className="dash-export"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading && assessments.length === 0 ? (
          <p>Loading insurance assessments...</p>
        ) : assessments.length === 0 ? (
          <div className="dash-empty-state compact">
            <h3>No insurance assessments yet</h3>
            <p>
              Insurance assessment records will appear here
              after an incident is assessed.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ASSESSMENT</th>
                  <th>INCIDENT ID</th>
                  <th>SEVERITY</th>
                  <th>ESTIMATED COST</th>
                  <th>STATUS</th>
                  <th>CREATED</th>
                </tr>
              </thead>

              <tbody>
                {assessments.map((item) => (
                  <tr key={item.id}>
                    <td>Assessment #{item.id}</td>

                    <td>
                      {item.incident_id ?? "Not linked"}
                    </td>

                    <td>
                      <RiskBadge level={item.severity} />
                    </td>

                    {item.estimated_cost != null && Number.isFinite(Number(item.estimated_cost))
  ? new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(item.estimated_cost))
  : "Cost unavailable"}
                      

                    <td>
                      <span className="dash-status-pill">
                        {item.assessment_status || "Unspecified"}
                      </span>
                    </td>

                    <td>
                      {item.created_at
                        ? new Date(
                            item.created_at
                          ).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="dash-analytics-disclaimer">
          Cost summaries use available numeric estimated_cost
          values returned by the backend. Missing estimates are
          excluded. Values are displayed in the same unit as the
          stored backend data; no currency conversion is applied.
        </p>

      </article>
    </section>
  );
}

function ClaimDocumentationPage({
  incidents,
  selectedIncidentId,
  setSelectedIncidentId,
  claimDocument,
  loading,
  error,
  onGenerate,
}) {
  return (
    <section>
      <article className="dash-card dash-hazards-card">
        <div className="dash-panel-heading">
          <div>
            <h2>Generate Claim Documentation</h2>
            <p>Select an incident to generate its preliminary insurance report.</p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <select
            value={selectedIncidentId}
            onChange={(event) => setSelectedIncidentId(event.target.value)}
            aria-label="Select incident"
          >
            <option value="">Select an incident</option>
            {incidents.map((incident) => (
              <option
                key={incident.incident_id}
                value={incident.incident_id}
              >
                Incident #{incident.incident_id} — {incident.description || incident.incident_type}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dash-primary-action"
            onClick={onGenerate}
            disabled={loading || !selectedIncidentId}
          >
            {loading ? "Generating..." : "Generate Report"}
          </button>
        </div>

        {error && (
          <p className="dash-data-error" role="alert">{error}</p>
        )}
      </article>

      {claimDocument && (
        <>
          <article className="dash-card dash-hazards-card">
            <h2>{claimDocument.document_title}</h2>
            <p>
              Documentation status:{" "}
              <strong>{claimDocument.documentation_status}</strong>
            </p>

            <h3>Incident Details</h3>
            <p>Incident ID: {claimDocument.incident?.incident_id}</p>
            <p>Type: {claimDocument.incident?.incident_type}</p>
            <p>Description: {claimDocument.incident?.description}</p>
            <p>Status: {claimDocument.incident?.status}</p>

            <h3>Safety Event</h3>
            <p>Detected violation: {claimDocument.safety_event?.detected_object || "Not available"}</p>
            <p>Risk level: {claimDocument.safety_event?.risk_level || "Not available"}</p>
            <p>Risk score: {claimDocument.safety_event?.risk_score ?? "Not available"}</p>

            <h3>Insurance Assessment</h3>
            <p>Severity: {claimDocument.insurance_assessment?.severity || "Not available"}</p>
            <p>Estimated cost: {claimDocument.insurance_assessment?.estimated_cost != null
  ? new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(claimDocument.insurance_assessment.estimated_cost))
  : "Cost unavailable"}</p>
            <p>Status: {claimDocument.insurance_assessment?.assessment_status || "Not available"}</p>
          </article>

          <article className="dash-card dash-hazards-card">
            <h3>Compliance Findings</h3>
            {claimDocument.compliance_findings?.length ? (
              <ul>
                {claimDocument.compliance_findings.map((item, index) => (
                  <li key={index}>
                    {item.policy_name || item.policy_code || "Policy"} — {item.status}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No compliance findings linked to this incident.</p>
            )}

            <h3>Supporting Evidence</h3>
            {claimDocument.evidence?.length ? (
              <ul>
                {claimDocument.evidence.map((item, index) => (
                  <li key={item.id || index}>
                    {item.file_name || "Evidence file"}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No supporting evidence uploaded.</p>
            )}

            <h3>Pending Items</h3>
            {claimDocument.pending_items?.length ? (
              <ul>
                {claimDocument.pending_items.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>No pending items reported.</p>
            )}

            <h3>Recommendation</h3>
            <p>{claimDocument.recommendation}</p>
            <p className="dash-analytics-disclaimer">
              {claimDocument.disclaimer}
            </p>
          </article>
        </>
      )}
    </section>
  );
}


function SafetyIncidentsPage({
  incidents,
  loading,
  error,
  onRefresh,
}) {
  const highCritical = incidents.filter((item) =>
    ["high", "critical"].includes(
      String(item.risk_level || "").toLowerCase()
    )
  ).length;

  const pending = incidents.filter((item) =>
    !["resolved", "closed"].includes(
      String(item.status || "").toLowerCase()
    )
  ).length;

  const riskData = ["Critical", "High", "Medium", "Low"].map(
    (level) => ({
      name: level,
      value: incidents.filter(
        (item) =>
          String(item.risk_level || "").toLowerCase() ===
          level.toLowerCase()
      ).length,
    })
  ).filter((item) => item.value > 0);

  const zoneMap = {};
  incidents.forEach((item) => {
    const zone = item.zone_name || "Unassigned";
    zoneMap[zone] = (zoneMap[zone] || 0) + 1;
  });

  const zoneData = Object.entries(zoneMap).map(
    ([name, count]) => ({ name, count })
  );

  const riskColors = {
    Critical: "#e96872",
    High: "#f4b45e",
    Medium: "#638bff",
    Low: "#53c7a0",
  };

  return (
    <section className="dash-analytics-section">
      <div className="dash-section-title">
        <div>
          <h2>Safety incident management</h2>
          <p>
            Review incidents generated from construction-site
            image analysis.
          </p>
        </div>
        <button
          type="button"
          className="dash-export"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh incidents"}
        </button>
      </div>

      {error && (
        <p className="dash-data-error" role="alert">{error}</p>
      )}

      <div className="dash-metrics-grid">
        <MetricCard
          label="Total incidents"
          value={incidents.length}
          note="Saved incident records"
          icon="⚠"
          tone="red"
        />
        <MetricCard
          label="High / critical"
          value={highCritical}
          note="Requires priority review"
          icon="!"
          tone="amber"
        />
        <MetricCard
          label="Pending review"
          value={pending}
          note="Not resolved or closed"
          icon="◷"
          tone="blue"
        />
        <MetricCard
          label="Zones affected"
          value={zoneData.length}
          note="Zones with recorded incidents"
          icon="⌖"
          tone="green"
        />
      </div>

      <div className="dash-analytics-grid">
        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Incident risk distribution</h2>
              <p>Incidents grouped by recorded risk level</p>
            </div>
          </div>

          {riskData.length ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={riskData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label={({ name, value }) =>
                      `${name}: ${value}`
                    }
                  >
                    {riskData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={riskColors[item.name]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No incident risk data available.
            </p>
          )}
        </article>

        <article className="dash-card dash-analytics-card">
          <div className="dash-panel-heading">
            <div>
              <h2>Zone-wise incidents</h2>
              <p>Number of recorded incidents in each zone</p>
            </div>
          </div>

          {zoneData.length ? (
            <div className="dash-chart-frame">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={zoneData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Incidents"
                    fill="#638bff"
                    radius={[7, 7, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dash-chart-empty">
              No zone-wise incident data available.
            </p>
          )}
        </article>
      </div>

      <article className="dash-card dash-hazards-card">
        <div className="dash-panel-heading">
          <div>
            <h2>Incident history</h2>
            <p>Incident records retrieved from PostgreSQL</p>
          </div>
        </div>

        {loading && incidents.length === 0 ? (
          <p>Loading incident records...</p>
        ) : incidents.length === 0 ? (
          <div className="dash-empty-state compact">
            <h3>No saved incidents found</h3>
            <p>
              Incidents will appear after the image-analysis
              workflow identifies safety concerns.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>INCIDENT</th>
                  <th>ANALYSIS ID</th>
                  <th>EVENT ID</th>
                  <th>DETECTION</th>
                  <th>ZONE</th>
                  <th>RISK SCORE</th>
                  <th>RISK LEVEL</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((item) => (
                  <tr key={item.incident_id}>
                    <td>#{item.incident_id}</td>
                    <td>{item.analysis_id ?? "—"}</td>
                    <td>{item.event_id ?? "—"}</td>
                    <td>
                      {item.detected_object ||
                        item.description ||
                        "—"}
                    </td>
                    <td>{item.zone_name || "—"}</td>
                    <td>
                      {item.risk_score ?? "—"}
                      {item.risk_score != null ? "/25" : ""}
                    </td>
                    <td>
                      <RiskBadge level={item.risk_level} />
                    </td>
                    <td>
                      <span className="dash-status-pill">
                        {item.status || "Pending review"}
                      </span>
                    </td>
                    <td>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      <p className="dash-analytics-disclaimer">
        Charts use saved incident records. All detections and risk
        classifications require appropriate human verification.
      </p>
    </section>
  );
}

export default function Dashboard({ user: initialUser = null, onLogout } = {}) {
  const [active, setActive] = useState("Overview");
  const [accountUser, setAccountUser] = useState(initialUser);
  const [profileOpen, setProfileOpen] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [zoneAnalytics, setZoneAnalytics] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [incidents, setIncidents] = useState([]);
const [incidentLoading, setIncidentLoading] = useState(false);
const [incidentError, setIncidentError] = useState("");
  const [dashboardDataLoading, setDashboardDataLoading] = useState(false);
  const [dashboardDataError, setDashboardDataError] = useState("");
  const [complianceChecklists, setComplianceChecklists] = useState([]);
  const [insuranceAssessments, setInsuranceAssessments] = useState([]);
const [insuranceLoading, setInsuranceLoading] = useState(false);
const [insuranceError, setInsuranceError] = useState("");
const [claimDocument, setClaimDocument] = useState(null);
const [claimLoading, setClaimLoading] = useState(false);
const [claimError, setClaimError] = useState("");
const [selectedIncidentId, setSelectedIncidentId] = useState("");  
const [complianceLoading, setComplianceLoading] = useState(false);
  const [complianceError, setComplianceError] = useState("");
  const refreshDashboardData = useCallback(async () => {
    setDashboardDataLoading(true);
    setDashboardDataError("");
    try {
      const [analyticsResponse, zoneResponse, alertsResponse] = await Promise.all([
        fetch(`${API_URL}/analytics/worker-safety`),
        fetch(`${API_URL}/analytics/zone-safety`),
        fetch(`${API_URL}/alerts/history`),
      ]);
      if (!analyticsResponse.ok) throw new Error("Could not load safety analytics.");
      if (!zoneResponse.ok) throw new Error("Could not load zone analytics.");
      if (!alertsResponse.ok) throw new Error("Could not load alert history.");
      const [analyticsData, zoneData, alertsData] = await Promise.all([
        analyticsResponse.json(),
        zoneResponse.json(),
        alertsResponse.json(),
      ]);
      setAnalytics(analyticsData);
      setZoneAnalytics(zoneData);
      setAlerts(alertsData.alerts || []);
    } catch (err) {
      setDashboardDataError(err.message || "Unable to load dashboard data. Check the backend.");
    } finally {
      setDashboardDataLoading(false);
    }
  }, []);
  const refreshCompliance = useCallback(async () => {
  setComplianceLoading(true);
  setComplianceError("");

  try {
    const response = await fetch(
      `${API_URL}/compliance/checklists`
    );

    if (!response.ok) {
      throw new Error("Could not load compliance checklists.");
    }

    const data = await response.json();

    setComplianceChecklists(data.checklists || []);
  } catch (err) {
    setComplianceError(
      err.message || "Unable to load compliance records."
    );
  } finally {
    setComplianceLoading(false);
  }
}, []);
 
 useEffect(() => {
  refreshCompliance();
}, [refreshCompliance]);
  useEffect(() => {
    refreshDashboardData();
  }, [refreshDashboardData]);
const refreshInsurance = useCallback(async () => {
  setInsuranceLoading(true);
  setInsuranceError("");

  try {
    const response = await fetch(
      `${API_URL}/insurance/assessments`
    );

    if (!response.ok) {
      throw new Error("Could not load insurance assessments.");
    }

    const data = await response.json();

    setInsuranceAssessments(data.assessments || []);
  } catch (err) {
    setInsuranceError(
      err.message || "Unable to load insurance assessments."
    );
  } finally {
    setInsuranceLoading(false);
  }
}, []); 

useEffect(() => {
  refreshInsurance();
}, [refreshInsurance]);
 useEffect(() => {
  refreshInsurance();
}, [refreshInsurance]);
  const refreshIncidents = useCallback(async () => {
  setIncidentLoading(true);
  setIncidentError("");

  try {
    const response = await fetch(`${API_URL}/incidents`);

    if (!response.ok) {
      throw new Error("Could not load safety incidents.");
    }

    const data = await response.json();
    setIncidents(data.incidents || []);
  } catch (err) {
    setIncidentError(
      err.message || "Unable to load incident records."
    );
  } finally {
    setIncidentLoading(false);
  }
}, []);
async function generateClaimDocumentation() {
  if (!selectedIncidentId) {
    setClaimError("Please select an incident first.");
    return;
  }

  setClaimLoading(true);
  setClaimError("");
  setClaimDocument(null);

  try {
    const response = await fetch(
      `${API_URL}/incidents/${selectedIncidentId}/claim-documentation`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || "Could not generate claim documentation."
      );
    }

    setClaimDocument(data);
  } catch (err) {
    setClaimError(
      err.message || "Unable to generate claim documentation."
    );
  } finally {
    setClaimLoading(false);
  }
}
useEffect(() => {
  refreshIncidents();
}, [refreshIncidents]);
  async function handleAlertStatusChange(alertId, newStatus) {
    setDashboardDataError("");
    try {
      const response = await fetch(`${API_URL}/alerts/${alertId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not update alert status.");
      await refreshDashboardData();
    } catch (err) {
      setDashboardDataError(err.message || "Unable to update alert status.");
    }
  }

  useEffect(() => {
    if (initialUser) {
      setAccountUser(initialUser);
      return;
    }
    const token = localStorage.getItem("access_token");
    if (!token) {
      setAccountUser(null);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error("Session expired");
        return response.json();
      })
      .then((profile) => { if (!cancelled) setAccountUser(profile); })
      .catch(() => { if (!cancelled) setAccountUser(null); });
    return () => { cancelled = true; };
  }, [initialUser]);

  const accountEmail = accountUser?.email || accountUser?.username || "";
  const accountName = accountUser?.full_name || accountUser?.name || accountUser?.display_name || accountEmail.split("@")[0] || "Signed-in user";
  const accountInitials = accountName.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "U";

  function handleSignOut() {
    setProfileOpen(false);
    if (onLogout) {
      onLogout();
      return;
    }
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.reload();
  }
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedZone, setSelectedZone] = useState("Zone C - Main Building");
  const [analysisResult, setAnalysisResult] = useState(null);
  
// Load the latest saved analysis from PostgreSQL when Dashboard opens
useEffect(() => {
  let cancelled = false;

  async function loadLatestAnalysis() {
    try {
      const response = await fetch(`${API_URL}/analyses/latest`);

      if (!response.ok) {
        throw new Error("Could not load the latest saved analysis.");
      }

      const data = await response.json();

      if (!cancelled) {
        setAnalysisResult(data.analysis ?? null);
      }
    } catch (error) {
      console.error("Latest analysis loading failed:", error);
    }
  }

  loadLatestAnalysis();

  return () => {
    cancelled = true;
  };
}, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageVersion, setImageVersion] = useState(0);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const page = pageInfo[active];

  async function handleImageUpload() {
    if (!selectedFile) {
      setError("Please select a construction-site image first.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please choose a JPG, PNG, or WEBP image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("The image must be 10 MB or smaller.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysisResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("zone_name", selectedZone);

      const response = await fetch(`${API_URL}/hazards/detect`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Image analysis failed."
        );
      }

      setAnalysisResult(data);
setImageVersion(Date.now());

await refreshDashboardData();
await refreshCompliance();
await refreshIncidents();
    } catch (err) {
      setError(
        err.message ||
          "Could not connect to the backend. Check that FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="dash">
      <aside className="dash-sidebar">
        <a
          className="dash-brand"
          href="#overview"
          onClick={() => setActive("Overview")}
        >
          <span className="dash-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.8 20 6v5.7c0 4.7-3.2 7.8-8 9.5-4.8-1.7-8-4.8-8-9.5V6l8-3.2Z" />
              <path d="m8.2 12.2 2.5 2.5 5.2-5.3" />
            </svg>
          </span>
          <span>
            SiteGuard <b>AI</b>
            <small>CONSTRUCTION SAFETY</small>
          </span>
        </a>

        <div className="dash-nav-label">NAVIGATION</div>

        <nav className="dash-nav" aria-label="Main navigation">
          {navItems.map(({ icon, label }) => (
            <button
              key={label}
              type="button"
              className={
                active === label
                  ? "dash-nav-item selected"
                  : "dash-nav-item"
              }
              onClick={() => {
                setActive(label);
                if (label !== "AI Agents") setSelectedAgent("");
              }}
              aria-current={active === label ? "page" : undefined}
            >
              <span className="dash-nav-icon">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="dash-sidebar-bottom">
          <div className="dash-profile">
            <div className="dash-avatar">{accountInitials}</div>
            <span className="dash-profile-copy">
              <strong>{accountName}</strong>
              <small>{accountEmail || "No signed-in account"}</small>
            </span>
          </div>
        </div>
      </aside>

      <section className="dash-main" id="overview">
        <header className="dash-topbar">
          <div className="dash-breadcrumb">
            <b>{active}</b>
          </div>
          <div className="dash-top-actions">
            <button
              type="button"
              className="dash-icon-button"
              aria-label="Open alerts"
              onClick={() => setActive("Alerts")}
            >
              ♧
            </button>
            <button type="button" className="dash-top-profile" aria-label="Open account profile" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
              <span className="dash-avatar">{accountInitials}</span>
              <span className="dash-top-profile-copy"><strong>{accountName}</strong><small>{accountEmail || "Account"}</small></span>
              <span className="dash-profile-chevron">⌄</span>
            </button>
            {profileOpen && <div className="dash-profile-menu">
              <div className="dash-profile-menu-head"><span className="dash-avatar">{accountInitials}</span><div><strong>{accountName}</strong><span>{accountEmail || "No account email available"}</span></div></div>
              <button type="button" className="dash-profile-menu-link" onClick={() => { setActive("Profile"); setProfileOpen(false); }}>View profile</button>
              <button type="button" className="dash-signout-button" onClick={handleSignOut}>Sign out</button>
            </div>}
          </div>
        </header>

        <div className="dash-content">
          <div className="dash-heading-row">
            <div>
              {active !== "Profile" && <>
                <h1>{active === "Overview" ? "Overview" : page?.title ?? active}</h1>
                {active === "Overview" && <p>Construction site safety analysis</p>}
              </>}
            </div>

  
          </div>

          {active === "Profile" ? (
            <ProfilePage accountUser={accountUser} accountEmail={accountEmail} accountName={accountName} />
          ) : active === "Overview" ? (
            <>
              <Overview
                analysisResult={analysisResult}
                zoneAnalytics={zoneAnalytics}
                onOpenAgents={() => {
                  setActive("AI Agents");
                  setSelectedAgent("");
                }}
              />
              <AnalyticsSection
                analytics={analytics}
                zoneAnalytics={zoneAnalytics}
                loading={dashboardDataLoading}
                error={dashboardDataError}
                onRefresh={refreshDashboardData}
              />
            </>
          ) : active === "AI Agents" ? (
            <>
              <GenericPage
                active={active}
                analysisResult={analysisResult}
                onGoAnalyze={() => { setActive("Overview"); setSelectedAgent(""); }}
                onSelectAgent={(agent) => {
                  setSelectedAgent(agent);
                  setSelectedFile(null);
                  setAnalysisResult(null);
                  setError("");
                }}
              />

              {selectedAgent && (
                <article className="dash-card" style={{ marginTop: 24, padding: 24 }}>
                  <div className="dash-panel-heading">
                    <div>
                      <h2>{selectedAgent === "detection" ? "Hazard Detection Agent" : "Risk Assessment Agent"}</h2>
                      <p>{selectedAgent === "detection"
                        ? "Upload an image to run YOLO/OpenCV detection."
                        : "Upload an image to run detection and preliminary risk assessment."}</p>
                    </div>
                    <button type="button" className="dash-export" onClick={() => {
                      setSelectedAgent("");
                      setSelectedFile(null);
                      setAnalysisResult(null);
                      setError("");
                    }}>← All agents</button>
                  </div>

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 230 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Construction site zone</span>
                      <select
                        value={selectedZone}
                        onChange={(event) => setSelectedZone(event.target.value)}
                        disabled={loading}
                        style={{ padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 8, background: "#fff" }}
                      >
                        <option value="Zone A - Excavation">Zone A - Excavation</option>
                        <option value="Zone B - Material Storage">Zone B - Material Storage</option>
                        <option value="Zone C - Main Building">Zone C - Main Building</option>
                        <option value="Zone D - Scaffolding">Zone D - Scaffolding</option>
                      </select>
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        setSelectedFile(event.target.files?.[0] || null);
                        setError("");
                        setAnalysisResult(null);
                      }}
                    />
                    <button
                      type="button"
                      className="dash-export"
                      onClick={handleImageUpload}
                      disabled={loading || !selectedFile}
                    >
                      {loading ? "Analyzing image..." : selectedAgent === "detection" ? "Detect hazards" : "Assess site risk"}
                    </button>
                  </div>

                  {error && <p role="alert" style={{ color: "#dc2626", marginTop: 12 }}>{error}</p>}

                  {previewUrl && !analysisResult && (
                    <div style={{ marginTop: 20 }}>
                      <h3>Selected image preview</h3>
                      <img src={previewUrl} alt="Selected construction-site preview" style={{ display: "block", width: "100%", maxWidth: 680, height: "auto", borderRadius: 12, marginTop: 10, border: "1px solid #e5e7eb" }} />
                    </div>
                  )}

                  {analysisResult && (
                    <div style={{ marginTop: 24 }}>
                      <h3>{selectedAgent === "detection" ? "Hazard detection output" : "Risk assessment output"}</h3>
                      <p>Objects detected: <strong>{analysisResult.detection_count ?? analysisResult.detections?.length ?? 0}</strong></p>

                      <h3 style={{ marginTop: 20 }}>Annotated construction-site image</h3>
                      <img
                        key={imageVersion}
                        src={`${API_URL}/hazards/annotated-image?t=${imageVersion}`}
                        alt="Construction-site image annotated with model detections"
                        style={{ display: "block", width: "100%", maxWidth: 680, height: "auto", borderRadius: 12, marginTop: 10, border: "1px solid #e5e7eb" }}
                      />

                      <h3 style={{ marginTop: 24 }}>Results</h3>
                      {analysisResult.detections?.length > 0 ? (
                        <div className="dash-table-wrap" style={{ marginTop: 12 }}>
                          <table>
                            <thead><tr><th>OBJECT</th><th>CONFIDENCE</th><th>BOUNDING BOX</th></tr></thead>
                            <tbody>
                              {analysisResult.detections.map((item, index) => (
                                <tr key={`${item.label}-${index}`}>
                                  <td>{item.label}</td>
                                  <td>{(Number(item.confidence) * 100).toFixed(1)}%</td>
                                  <td>{item.bounding_box ? `${item.bounding_box.x1}, ${item.bounding_box.y1}, ${item.bounding_box.x2}, ${item.bounding_box.y2}` : "Unavailable"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : <p>No objects were detected in this image.</p>}

                      {selectedAgent === "risk" && (
                        <>
                          <h3 style={{ marginTop: 24 }}>Risk observations</h3>
                          {analysisResult.risk_analysis?.observations?.length > 0
                            ? analysisResult.risk_analysis.observations.map((observation, index) => (
                              <div key={`${observation.detected_object}-${index}`} style={{ marginTop: 12, padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
                                <strong>{observation.description}</strong>
                                <p>Category: {observation.category}</p>
                                <p>Confidence: {(Number(observation.confidence) * 100).toFixed(1)}%</p>
                                <p>Risk score: {observation.risk_score} / 25</p>
                                <p>Risk level: <RiskBadge level={observation.risk_level} /></p>
                                <p>Assessment: {observation.assessment_status}</p>
                              </div>
                            ))
                            : <p>No supported observations were returned by the Risk Assessment Agent.</p>}
                          {analysisResult.risk_analysis?.note && <p style={{ marginTop: 16, fontSize: 13, color: "#64748b" }}>{analysisResult.risk_analysis.note}</p>}
                        </>
                      )}
                    </div>
                  )}
                </article>
              )}
            </>
          ) : active === "Compliance" ? (
  <CompliancePage
    checklists={complianceChecklists}
    loading={complianceLoading}
    error={complianceError}
    onRefresh={refreshCompliance}
  />      
          ) : active === "Safety Incidents" ? (
  <SafetyIncidentsPage
    incidents={incidents}
    loading={incidentLoading}
    error={incidentError}
    onRefresh={refreshIncidents}
  />
  ) : active === "Insurance" ? (
  <InsurancePage
    assessments={insuranceAssessments}
    loading={insuranceLoading}
    error={insuranceError}
    onRefresh={refreshInsurance}
  />
  ) : active === "Claim Documentation" ? (
  <ClaimDocumentationPage
    incidents={incidents}
    selectedIncidentId={selectedIncidentId}
    setSelectedIncidentId={setSelectedIncidentId}
    claimDocument={claimDocument}
    loading={claimLoading}
    error={claimError}
    onGenerate={generateClaimDocumentation}
  />

          ) : active === "Alerts" ? (
            <AlertsPage
              alerts={alerts}
              loading={dashboardDataLoading}
              error={dashboardDataError}
              onRefresh={refreshDashboardData}
              onUpdateStatus={handleAlertStatusChange}
            />
          
          
          ) : active === "Alerts" ? (
            <AlertsPage
              alerts={alerts}
              loading={dashboardDataLoading}
              error={dashboardDataError}
              onRefresh={refreshDashboardData}
              onUpdateStatus={handleAlertStatusChange}
            />
          ) : active === "Projects" ? (
            <ProjectsPage />
          ) : (
            <GenericPage
              active={active}
              analysisResult={analysisResult}
              onGoAnalyze={() => {
                setActive("Overview");
                setSelectedAgent("");
              }}
            />
          )}



        </div>
      </section>
    </main>
  );
}
