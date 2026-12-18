# 🏗️ SiteGuard AI
### Agentic AI for Safety Monitoring with Construction Risk Analytics

SiteGuard AI is an AI-powered construction site safety monitoring platform designed to identify potential safety violations, analyze construction risks, and support proactive decision-making.

The platform combines computer vision, machine learning, and agentic AI workflows to assist in monitoring construction environments, detecting unsafe conditions, and presenting actionable safety insights through an interactive dashboard.

---

## 🎯 Project Objectives

- Automate construction site safety monitoring using computer vision.
- Detect personal protective equipment (PPE) compliance and potential safety violations.
- Identify and analyze construction-related risks.
- Generate risk assessments and safety insights.
- Provide centralized monitoring through an interactive web dashboard.
- Support informed safety decisions using AI-driven analysis.

## ✨ Key Features

- **AI-Based Object Detection:** Uses YOLO to identify construction-site objects and safety-related conditions.
- **PPE Compliance Monitoring:** Helps identify safety equipment compliance and violations.
- **Risk Assessment:** Analyzes detected conditions to support construction risk evaluation.
- **Incident Monitoring:** Maintains records of safety-related incidents and violations.
- **Agentic AI Workflow:** Uses LangGraph to organize AI-driven analysis and workflow execution.
- **Interactive Dashboard:** Displays safety information, analytics, and monitoring insights.
- **User Authentication:** Provides secure access using JWT authentication.
- **Admin Dashboard:** Supports centralized user and project management.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS v4 |
| Backend | Python, FastAPI |
| Object Detection | YOLO11 |
| Image Processing | OpenCV |
| Agent Workflow | LangGraph |
| Language AI | LLM API |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Data Visualization | Recharts |
| Version Control | Git and GitHub |


## 🏛️ System Architecture

The platform follows a frontend-backend architecture.

1. **Frontend:** React.js provides the user interface for monitoring and interacting with the platform.
2. **Backend:** FastAPI handles API requests, authentication, processing, and application logic.
3. **Computer Vision:** YOLO performs object detection on construction-site images.
4. **Image Processing:** OpenCV supports image processing operations.
5. **Risk Analysis:** The risk engine evaluates detected safety conditions.
6. **Agent Workflow:** LangGraph coordinates the agentic AI workflow.
7. **Database:** PostgreSQL stores application data using SQLAlchemy.
8. **Visualization:** Recharts presents analytics through interactive charts.

## 📂 Project Structure

```text
SiteGuard-AI/
│
├── backend/
│   ├── models/
│   ├── ...
│   └── main.py
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── ...
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

*Note: The structure above is an overview. Refer to the actual project folders for the complete file organization.*

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Python 3.10 or later
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/CharishmaAddagiri/Infosys__Agentic_AI_for_Safety_Monitoring_with_construction_Risk_analytics.git
```

Navigate into the project:

```bash
cd Infosys__Agentic_AI_for_Safety_Monitoring_with_construction_Risk_analytics
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv .venv
```

For Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables and PostgreSQL database connection according to your backend configuration.

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Access the API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## 🔐 Environment Configuration

Create the required `.env` files based on your backend and frontend configuration.

Typical configuration values may include:

```env
DATABASE_URL=your_postgresql_connection_string
SECRET_KEY=your_secret_key
LLM_API_KEY=your_llm_api_key
```

Use the actual variable names expected by your application. Never commit real API keys, passwords, database credentials, or secret keys to GitHub.

## 📊 Model Information

The project uses the YOLO11n model for construction-site object detection.

**Training information:**

- Model: YOLO11n
- Dataset: Construction Site Safety Dataset
- Training epochs: 20
- Number of classes: 12

**Validation results:**

| Metric | Result |
|---|---:|
| Precision | 86.4% |
| Recall | 78.3% |
| mAP@50 | 84.3% |

*These are the reported validation results from the current trained model. Actual performance may vary depending on the input images and testing environment.*

The trained model weights are not included in this repository. Place the required model file in the configured model directory before running detection.

## 🚀 Future Enhancements

- Real-time construction site monitoring through video streams.
- Enhanced detection accuracy across different construction environments.
- Advanced risk prediction and analytics.
- Automated safety alerts and notifications.
- Expanded agentic AI capabilities for intelligent safety recommendations.
- Production deployment and performance optimization.

## 👩‍💻 Project Information

**Project Name:** SiteGuard AI – Agentic AI for Safety Monitoring with Construction Risk Analytics

**Project Domain:** Artificial Intelligence | Machine Learning | Computer Vision | Agentic AI

**Project Platform:** Infosys Springboard

## 📜 License

This project is developed for educational and project purposes. Licensing and usage permissions for third-party datasets, libraries, and models remain subject to their respective licenses.

---

⭐ If you find this project interesting, consider starring the repository!
