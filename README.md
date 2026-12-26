# TraceX

**AI-Powered Email Threat Detection & Forensic Intelligence Platform**

TraceX analyzes suspicious `.eml` files to answer not only **whether an email is malicious**, but **why it is risky and what infrastructure is connected to it**. It combines header forensics, email authentication checks, rule-based threat detection, a machine-learning phishing classifier, IOC extraction, relay path tracing, interactive graph correlation, and exportable PDF forensic reports.

---

## Features

### Client (`client/`)
- **Drag-and-Drop `.eml` Intake** — client-side validation (`.eml` only, 10 MB limit), animated pipeline feedback, KPI strip, and recent cases.
- **Case Investigation Workspace** (5 dedicated tabs):
  - **Overview** — radial Risk Gauge (0–100), Recharts risk contribution breakdown, SPF/DKIM/DMARC verdict cards, explainable risk evidence list with score contributions, AI phishing classifier breakdown, and threat detector scores.
  - **Headers & Relay** — `From` / `Reply-To` / `Return-Path` mismatch comparator, expandable hop-by-hop relay timeline with copyable IPs and raw `Received:` headers, read-only plain-text/HTML source viewer, and attachment metadata.
  - **Threats & IOCs** — Phishing, BEC, and Impersonation detector cards, URL security analysis table (`domain`, `risk`, `issues`), searchable & filterable IOC explorer (`IP`, `DOMAIN`, `URL`, `HASH`), and entity correlations.
  - **Forensic Graph** — interactive SVG node-edge graph with draggable nodes, curved same-column edges, zoom/reset controls, color-coded entity legend, and a clickable Entity Inspector.
  - **Report** — case summary preview with one-click PDF generation and download.
- **Case History** — searchable, risk-filterable archive (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `UNKNOWN`) with manual case creation.

### Server (`server/`)
- `.eml` MIME parsing (headers, plain-text/HTML body, URLs, attachments)
- Header forensics (`Reply-To` / `Return-Path` mismatches, relay chain extraction)
- Email authentication analysis (`SPF`, `DKIM`, `DMARC`)
- Threat detection (`Phishing`, `BEC`, `Impersonation`, `URL` analysis)
- ML classification (`TF-IDF + Logistic Regression` via `scikit-learn` & `joblib`) + language pattern matching
- Explainable composite risk scoring (`0–100`: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
- IOC extraction & optional threat intelligence enrichment (`VirusTotal`, `AbuseIPDB`)
- Relay path reconstruction, entity correlation, and forensic graph generation
- Case management with **MongoDB** support and automatic **in-memory fallback** for local development
- Forensic A4 PDF report generation (`ReportLab`) and browser download
- Rate limiting (`slowapi`) and CORS enabled for local development

---

## Project Structure

```text
TraceX/
├── README.md
├── .gitignore
├── client/                     # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── api/                # Backend API client
│   │   ├── components/         # UploadView, CasesView, CaseWorkspace, ForensicGraphView, RiskGauge, Badges
│   │   ├── lib/                # Formatting & semantic styling helpers
│   │   ├── types/              # TypeScript interfaces matching FastAPI schemas
│   │   ├── App.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts          # Dev server + /api proxy to 127.0.0.1:8000
└── server/                     # FastAPI backend
    ├── app/
    │   ├── main.py             # FastAPI app, CORS, rate limiter, routers
    │   ├── config/             # Pydantic settings (.env loader)
    │   ├── database/           # MongoDB connection with in-memory fallback
    │   ├── routes/             # health, email, cases, reports
    │   ├── schemas/            # Pydantic request/response models
    │   ├── services/           # parser, auth, threat, ai, risk, intelligence, forensic, case, report
    │   ├── middleware/
    │   └── utils/
    ├── ml/                     # Dataset, training script, serialized phishing model
    ├── tests/
    │   └── sample_emails/      # legitimate.eml, phishing.eml, bec.eml
    ├── requirements.txt
    └── .env.example
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, Recharts, Lucide React |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic Settings, slowapi, httpx |
| **ML / Scoring** | scikit-learn (`TF-IDF + Logistic Regression`), joblib |
| **Database** | MongoDB (`pymongo`) with automatic in-memory fallback |
| **Reporting** | ReportLab (A4 PDF generation) |

---

## Getting Started

### Prerequisites
- **Python 3.11+** (and [`uv`](https://docs.astral.sh/uv/) or `pip`)
- **Node.js 18+** and `npm`
- **MongoDB** *(optional — runs in-memory automatically if not configured)*

### 1. Start the Backend (`server/`)

Using **`uv`** (recommended):
```bash
cd server
uv venv .venv
uv pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Or using standard **`venv` + `pip`**:
```bash
cd server
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API runs at **http://127.0.0.1:8000** and interactive Swagger docs are at **http://127.0.0.1:8000/docs**.

### 2. Start the Frontend (`client/`)

Open a second terminal:
```bash
cd client
npm install
npm run dev
```

The web UI runs at **http://127.0.0.1:5173** and proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Build Frontend for Production
```bash
cd client
npx tsc --noEmit && npm run build
```

---

## Environment Configuration (Optional)

The backend works out of the box **without** a `.env` file. To enable persistent MongoDB storage or external threat-intelligence lookups, copy the template:

```bash
cd server
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `APP_NAME` | `TraceX API` | API title shown in health & OpenAPI docs |
| `APP_VERSION` | `0.1.0` | API version string |
| `ENVIRONMENT` | `development` | Runtime environment label |
| `MAX_UPLOAD_SIZE_MB` | `10` | Maximum `.eml` upload size |
| `RATE_LIMIT` | `30/minute` | Upload endpoint rate limit |
| `MONGODB_URI` | `""` | MongoDB connection string (empty = in-memory fallback) |
| `DATABASE_NAME` | `tracex` | MongoDB database name |
| `VIRUSTOTAL_API_KEY` | `""` | Optional VirusTotal v3 API key for IP/domain/URL lookups |
| `ABUSEIPDB_API_KEY` | `""` | Optional AbuseIPDB v2 API key for IP reputation checks |

> **Security:** Never commit `.env` to Git. Keep secrets local (`.env` is already listed in `.gitignore`).

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Root status message and docs link |
| `GET` | `/api/health` | Service health, version, environment, and `storage_mode` |
| `POST` | `/api/email/upload` | Upload and analyze a `.eml` file (`multipart/form-data`, field: `file`) |
| `POST` | `/api/cases` | Create a manual investigation case (`{"title": "..."}`) |
| `GET` | `/api/cases?limit=20` | List investigation cases (`limit`: 1–100) |
| `GET` | `/api/cases/{case_id}` | Retrieve full case details and analysis payload |
| `POST` | `/api/reports/{case_id}` | Generate a forensic PDF report for a case |
| `GET` | `/api/reports/{case_id}/download` | Download the generated forensic PDF report |

---

## Testing With Sample Emails

Three ready-to-use `.eml` files are included under `server/tests/sample_emails/`:
- `legitimate.eml` — benign notification (`LOW` risk)
- `phishing.eml` — spoofed credential-harvesting email (`CRITICAL` risk)
- `bec.eml` — urgent payment / BEC attempt (`MEDIUM` risk)

Upload them through the UI at **http://127.0.0.1:5173**, or via `curl`:

```bash
curl -F "file=@server/tests/sample_emails/phishing.eml" \
  http://127.0.0.1:8000/api/email/upload
```

---

## Risk Scoring Scale

| Score Range | Risk Level |
| --- | --- |
| `0 – 30` | `LOW` |
| `31 – 60` | `MEDIUM` |
| `61 – 80` | `HIGH` |
| `81 – 100` | `CRITICAL` |

---

## License

Built for educational and defensive cybersecurity investigation workflows.
