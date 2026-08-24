# Smart Log Analyzer & Anomaly Detector

A high-performance, full-stack log observability and anomaly detection web application. It features a custom **hybrid programmatic anomaly detector** (scikit-learn Isolation Forest + statistical heuristics) and an **AI-powered root cause analysis and remediation service**.

> **CRITICAL ARCHITECTURAL DISTINCTION:**
> - **Detection**: 100% deterministic & programmatic. The AI model **never** decides whether a log is anomalous.
> - **AI Explanation**: AI is used **strictly afterward** to explain an already-detected anomaly, hypothesize the likely root cause, and provide actionable next steps.

---

## Key Features

1. **Synthetic Dataset Generator**: Produces 7,500 realistic log entries across normal baseline traffic and 6 distinct injected anomaly clusters (latency spikes, 5xx outages, traffic scrapers, brute-force auth, probe scans, extreme outliers).
2. **Programmatic Anomaly Detection Engine**:
   - Multi-dimensional feature engineering (log latency, z-scores, rolling IP bursts, error rates, endpoint rarity).
   - Scikit-learn **Isolation Forest** combined with statistical/domain rule signals.
   - Outputs a normalized **0–100% Anomaly Score** and machine-readable detection signals.
3. **AI Root Cause & Remediation Service**:
   - Interprets detected signals to produce plain-English explanations, probable causes, and on-call next steps.
   - Supports Google Gemini and OpenAI-compatible APIs (OpenAI, OpenRouter, Groq, Ollama).
   - **Graceful degradation**: Works seamlessly even when no AI key is configured or when external APIs are offline.
4. **Modern Observability Dashboard**:
   - Real-time KPI summary cards (Total Logs, Flagged Anomalies, Anomaly Rate, Critical Events, Avg Latency, Error Rate).
   - Interactive Recharts Timeline (Total Logs vs. Injected Anomalies).
   - Anomaly Category Distribution breakdown.
   - Searchable, multi-filtered, paginated log data table.
   - Slide-out Anomaly Detail Panel with on-demand AI root cause analysis.
   - Drag-and-drop CSV uploader with resilient row-level validation.

---

## High-Level Architecture

```
┌────────────────────────────────────────────────────────┐
│                   React + Vite UI                      │
│   (KPI Cards, Timeline, Distribution, Log Table, AI)   │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP REST API
                            ▼
┌────────────────────────────────────────────────────────┐
│                   FastAPI Backend                      │
│  ├── Ingestion & Validation Layer (CSV / Demo)        │
│  ├── Feature Engineering Pipeline                      │
│  ├── Programmatic Detection Engine (Isolation Forest) │
│  ├── AI Explanation Service (Gemini / OpenAI API)      │
│  └── Persistence Layer (SQLAlchemy ORM)                │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
                   ┌─────────────────┐
                   │  SQLite / DB    │
                   │ (Logs & Flags)  │
                   └─────────────────┘
```

---

## Project Structure

```
Anomaly detector/
├── backend/
│   ├── app/
│   │   ├── api/routes/         # REST API endpoints (logs, anomalies, dashboard)
│   │   ├── core/               # Configuration & settings (pydantic-settings)
│   │   ├── db/                 # Database engine & session management
│   │   ├── detection/          # Isolation Forest & Feature Engineering
│   │   ├── models/             # SQLAlchemy ORM models (Log, Anomaly)
│   │   ├── schemas/            # Pydantic schemas for requests/responses
│   │   ├── services/           # LogService, AnomalyService, AIExplanationService
│   │   ├── utils/              # Resilient CSV parsing & validation
│   │   └── main.py             # FastAPI entrypoint & middleware
│   ├── tests/                  # Pytest test suite (health, detection, validation, API)
│   └── requirements.txt        # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/         # Header, KPIStats, Timeline, Distribution, Table, Panel, Upload
│   │   ├── services/           # Typed API client
│   │   ├── types/              # TypeScript interfaces
│   │   ├── App.tsx             # Main dashboard view
│   │   └── index.css           # Tailwind design tokens & dark theme
│   ├── package.json
│   └── vite.config.ts
├── data/
│   ├── generate_synthetic_logs.py  # Synthetic dataset generator (7,500 records)
│   └── sample_logs.csv             # Generated reproducible dataset
├── docs/
│   └── INTERVIEW_GUIDE.md          # Answers to 16 technical assessment interview questions
├── .env.example
├── .gitignore
├── package.json                    # Root workspace script runner
└── README.md
```

---

## Quickstart Guide (Windows 11 / VS Code / PowerShell)

### Prerequisites
- **Python 3.10+** (Tested on Python 3.11 / 3.14)
- **Node.js 18+** & **npm**

---

### Step 1: Clone or Open Project
Open the project root directory in VS Code or PowerShell:
```powershell
cd "c:\Users\Jay Mangela\Desktop\Code\Anomaly detector"
```

---

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
cp .env.example .env
```
*(Optional)* Add your Gemini or OpenAI API key in `.env`:
```env
AI_PROVIDER=gemini
AI_API_KEY=your_gemini_api_key_here
AI_MODEL=gemini-1.5-flash
```
> **Note**: If `AI_API_KEY` is left blank, the app will run in offline fallback mode with full algorithmic detection capability.

---

### Step 3: Start the Backend Server

Open **Terminal 1** (PowerShell):
```powershell
# Set up Python virtual environment
python -m venv backend/venv

# Activate virtual environment
.\backend\venv\Scripts\Activate.ps1

# Install requirements
pip install -r backend/requirements.txt

# Run FastAPI backend
$env:PYTHONPATH='backend'
uvicorn app.main:app --reload --port 8000
```
Backend API will start at: **`http://localhost:8000`**
Interactive Swagger Docs: **`http://localhost:8000/docs`**

---

### Step 4: Start the Frontend Dashboard

Open **Terminal 2** (PowerShell):
```powershell
# Navigate to frontend and install dependencies
cd frontend
npm install

# Start Vite dev server
npm run dev
```
*(Alternatively, you can run `npm run dev` directly from the project root).*

Frontend will start at: **`http://localhost:5173`**

---

## Demo Walkthrough

1. Open **`http://localhost:5173`** in your browser.
2. Click **"Load Demo Dataset"** in the top header (or on the empty state screen).
3. The backend ingests 7,500 logs, runs the Isolation Forest engine, and updates the dashboard:
   - **KPI Cards**: Total logs, 470+ detected anomalies (~6.3%), critical events, and average latency.
   - **Timeline Chart**: Visual volume of logs vs. anomalies over time.
   - **Anomaly Distribution**: Categorical breakdown (Multi-Signal, Authentication Abuse, Restricted Endpoint Probe, Latency Spike).
4. Click **"Anomalies Only"** on the filter bar to isolate flagged events.
5. Click **"Inspect"** on any anomalous row to open the **Anomaly Detail Drawer**:
   - View exact **Raw Log Attributes**.
   - Review **Programmatic Detection Signals** (e.g. *Response time is 22x higher than baseline*, *5xx error detected*).
   - Click **"Generate AI Explanation"** to request AI root cause and remediation recommendations.

---

## Running Automated Tests

Run the full pytest suite from the project root:
```powershell
$env:PYTHONPATH='backend'
.\backend\venv\Scripts\pytest.exe backend/tests -v
```

All 7 test suites verify:
- Backend `/api/health` connectivity
- CSV parsing and malformed row rejection
- Synthetic latency spike and brute-force detection accuracy
- End-to-end API upload, querying, and AI fallback

---

## Technical Assessment Q&A
For comprehensive explanations of algorithm choices, feature engineering, scalability, and limitations, refer to **[`docs/INTERVIEW_GUIDE.md`](file:///c:/Users/Jay%20Mangela/Desktop/Code/Anomaly%20detector/docs/INTERVIEW_GUIDE.md)**.
