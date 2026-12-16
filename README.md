# CoastFlow AI 🌊🚢

> **Real-Time Maritime Intelligence, Coastal Flow Analytics, and Vessel Telemetry Platform**

CoastFlow AI is an end-to-end full-stack platform designed to ingest high-frequency AIS (Automatic Identification System) maritime streams, execute spatial queries on PostgreSQL with PostGIS, forecast vessel trajectories and coastal current deviations with machine learning models, and present interactive analytics through a responsive React web dashboard.

---

## 🏛 Architecture Overview

```
                      ┌──────────────────────────────────────┐
                      │    AIS Data Source (AISStream.io)    │
                      └──────────────────┬───────────────────┘
                                         │ WSS / Raw Stream
                                         ▼
                      ┌──────────────────────────────────────┐
                      │    FastAPI Ingestion & API Layer     │
                      │  - WebSocket connection manager      │
                      │  - Asynchronous event dispatcher     │
                      │  - Health-check at /api/health       │
                      └────────┬───────────────────┬─────────┘
                               │                   │
         Spatial Data Persist  │                   │ Inference Request
                               ▼                   ▼
    ┌───────────────────────────────┐   ┌───────────────────────────────┐
    │     PostgreSQL + PostGIS      │   │       /backend/models         │
    │  - Spatial Geometry Indexes   │   │  - Trajectory Predictors      │
    │  - GiST (vessel_positions)    │   │  - ETA & Drift Estimators     │
    │  - Real-time geofence queries │   │  - PyTorch / ONNX models      │
    └───────────────────────────────┘   └──────────────┬────────────────┘
                                                       │
                                 Live Telemetry & Pred │
                                                       ▼
                      ┌──────────────────────────────────────┐
                      │     React + Vite + Tailwind CSS      │
                      │  - Interactive Dashboard UI          │
                      │  - Real-time WebSocket connection    │
                      │  - Health status & telemetry monitor │
                      └──────────────────────────────────────┘
```

### Core Architecture Components

1. **Frontend (`/frontend`)**:
   - **Framework**: [React 18](https://react.dev/) + [Vite](https://vitejs.dev/) for rapid development and optimized builds.
   - **Styling**: [TailwindCSS](https://tailwindcss.com/) customized with maritime/ocean color palettes.
   - **Communication**: HTTP fetch client + native WebSocket client for live telemetry streaming.
   - **Icons**: [Lucide React](https://lucide.dev/).

2. **Backend (`/backend`)**:
   - **Framework**: [FastAPI](https://fastapi.tiangolo.com/) with asynchronous ASGI architecture.
   - **Real-Time Protocol**: Full WebSocket server (`/ws` and `/api/ws/stream`) with connection manager, heartbeats, and broadcasting.
   - **Geospatial & Storage**: [SQLAlchemy](https://www.sqlalchemy.org/) + [GeoAlchemy2](https://geoalchemy-2.readthedocs.io/) + [Shapely](https://shapely.readthedocs.io/).
   - **Configuration**: Pydantic BaseSettings loading environment parameters.

3. **Machine Learning Repository (`/backend/models`)**:
   - Dedicated repository for model weights (`.pt`, `.onnx`, `.pkl`, `.bin`).
   - Supports trajectory forecasting, ETA estimation, and coastal hydrodynamics surrogate models.

4. **Geospatial Database (`docker-compose.yml`)**:
   - **Container**: `postgis/postgis:16-3.4` (PostgreSQL 16 with PostGIS 3.4 enabled).
   - **Initialization**: Automatic execution of `init-db/01-init.sql` for PostGIS extension activation, spatial GiST indexing, and table bootstrapping.

---

## 📁 Repository Structure

```
CoastFlow-AI/
├── .env.example             # Template for API keys & database configurations
├── .gitignore               # Comprehensive ignores for Node, Python, models & DB
├── README.md                # System documentation & setup guide
├── docker-compose.yml       # PostgreSQL 16 + PostGIS service definition
├── init-db/
│   └── 01-init.sql          # PostGIS extension & spatial schema initialization
├── backend/
│   ├── app/
│   │   ├── __init__.py      # App package metadata
│   │   ├── main.py          # FastAPI application entry & CORS middleware
│   │   ├── config.py        # Pydantic environment configuration
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── health.py    # Health check endpoint (/api/health)
│   │   │   └── websocket.py # WebSocket streaming endpoints (/ws)
│   │   └── services/
│   │       ├── __init__.py
│   │       └── websocket_manager.py # Active connection pool & broadcast manager
│   ├── models/
│   │   ├── .gitkeep         # Preserves directory in git
│   │   └── README.md        # ML model artifact standards & conventions
│   ├── requirements.txt     # Python backend dependencies
│   └── run.py               # Development startup script
└── frontend/
    ├── public/
    │   ├── manifest.json       # PWA manifest
    │   ├── sw.js               # Offline cache for SPA routes, contacts, and alerts
    │   └── vite.svg            # Maritime application icon
    ├── src/
    │   ├── App.jsx             # React Router v6 lazy route table
    │   ├── main.jsx            # BrowserRouter + CoastFlowProvider + ToastContainer
    │   ├── index.css           # Tailwind directives, glass surfaces, Leaflet theme
    │   ├── components/
    │   │   ├── DemandChart.jsx        # 14-day Prophet cargo forecast + bands (Recharts)
    │   │   ├── Header.jsx             # Global search, role selector, bell, theme toggle, WS badge
    │   │   ├── KpiCard.jsx            # Reusable telemetry KPI tile
    │   │   ├── MapView.jsx            # Interactive & compact preview Leaflet map
    │   │   ├── MaritimeMap.jsx        # Re-export wrapper for MapView
    │   │   ├── PageHeader.jsx         # Breadcrumbs, page title, actions slot
    │   │   ├── ShipCargoViewer.jsx    # Three.js / R3F 3D container bay visualizer
    │   │   ├── Sidebar.jsx            # Collapsible navigation rail & mobile drawer
    │   │   ├── StateFeedback.jsx      # PageSkeleton, CardSkeleton, EmptyState, ErrorState
    │   │   ├── StatusBadge.jsx        # Non-truncated WS, severity, vessel & truck badges
    │   │   ├── ToastContainer.jsx     # Real-time WebSocket risk alert toasts
    │   │   ├── VesselDetailDrawer.jsx # Side drawer for speed, course, route, ETA, cargo
    │   │   ├── VesselFeed.jsx         # Collapsible Live Vessel Feed overlay
    │   │   └── ship3d/shipModels.jsx  # Multi-hull 3D vessel profiles & sea shader
    │   ├── data/
    │   │   ├── ports.js               # Seeded Mumbai / JNPT terminals
    │   │   └── warehouses.js          # Inland distribution center metadata
    │   ├── hooks/
    │   │   ├── useEtaPrediction.js    # XGBoost ETA delay prediction hook
    │   │   ├── useTruckStream.js      # Inland fleet WebSocket wrapper
    │   │   ├── useVesselStream.js     # Vessel stream & alert wrapper
    │   │   └── useWebSocket.js        # Generic auto-reconnecting WebSocket hook
    │   ├── layouts/
    │   │   └── DashboardLayout.jsx    # Persistent Sidebar + Header + page transitions
    │   ├── lib/
    │   │   └── api.js                 # Typed REST client over Vite /api proxy
    │   ├── pages/
    │   │   ├── AisSimulatorPage.jsx   # Stream diagnostics & /ws packet test harness
    │   │   ├── AlertsPage.jsx         # Filtered alert queue & AI explanation chat
    │   │   ├── CargoPage.jsx          # Vessel cargo manifests, photo evidence & 3D modal
    │   │   ├── ContactsPage.jsx       # Harbour directory & alert coordination threads
    │   │   ├── DashboardPage.jsx      # Overview KPIs, CO2 bar, mini-map preview & alerts
    │   │   ├── LandingPage.jsx        # Public hero, live stats, features & architecture
    │   │   ├── NotFoundPage.jsx       # 404 navigation fallback
    │   │   ├── PortsPage.jsx          # Terminal berth occupancy cards
    │   │   ├── RouteOptimizerPage.jsx # Coastal voyage planner & waypoint analysis
    │   │   ├── SettingsPage.jsx       # WS connection status, /api/health, theme & prefs
    │   │   ├── SimulatorPage.jsx      # What-if disruption simulator & mitigation savings
    │   │   ├── StoragePage.jsx        # Warehouse utilization & Prophet demand chart
    │   │   ├── TrucksPage.jsx         # Live inland truck fleet table & mobile cards
    │   │   ├── VesselsPage.jsx        # Full-screen Leaflet fleet map + detail drawer
    │   │   └── VoyageTrackerPage.jsx  # Vessel schedule, arrival/departure & weather risk
    │   ├── store/
    │   │   └── CoastFlowContext.jsx   # App-level WS streams, alerts, theme & role store
    │   └── utils/
    │       └── websocket.js           # Env-aware ws:// / wss:// URL resolution
    ├── index.html              # HTML5 entry page (Inter + JetBrains Mono fonts)
    ├── package.json            # Frontend dependencies (Router v6, Framer Motion, Three, Recharts)
    ├── postcss.config.js       # PostCSS plugins (Tailwind, Autoprefixer)
    ├── tailwind.config.js      # Dark/light maritime tokens & typography
    └── vite.config.js          # Vite build & reverse-proxy config (/api & /ws -> 8000)
```

---

## 🧭 Frontend Routes Table

| Route | Page | Description |
|---|---|---|
| `/` | `LandingPage` | Public marketing hero, live stats strip, capabilities grid, pipeline, architecture diagram, and footer |
| `/dashboard` | `DashboardPage` | Overview KPIs, Greener Logistics CO₂ tracker, compact map preview, and recent alerts |
| `/vessels` | `VesselsPage` | Full-screen Leaflet map with rotated ship markers, collapsible Vessel Feed, detail drawer, and Fleet List view |
| `/voyage-tracker` | `VoyageTrackerPage` | Live voyage progress, stored departure/arrival estimates, and weather risk breakdown |
| `/route-optimizer` | `RouteOptimizerPage` | Multi-objective coastal route optimization around India with alternative comparison |
| `/trucks` | `TrucksPage` | Inland container drayage table and responsive cards powered by `/ws/trucks` |
| `/simulator` | `SimulatorPage` | Isolated scenario simulator (cyclone, port closure, crane outage, bunching, demand spike) |
| `/alerts` | `AlertsPage` | Filterable alerts queue (severity & resolution) with AI alert explanation chat |
| `/contacts` | `ContactsPage` | Port operations directory and alert coordination threads |
| `/cargo` | `CargoPage` | Vessel manifest management, photo evidence uploads, and 3D Bay Layout trigger |
| `/ports` | `PortsPage` | Terminal berth availability and occupancy metrics (JNPT, MbPA, NSICT, BMCT) |
| `/storage` | `StoragePage` | Inland warehouse utilization and 14-day Prophet demand forecast chart |
| `/ais-simulator` | `AisSimulatorPage` | AISStream vs. simulator telemetry inspector and live `/ws` test console |
| `/settings` | `SettingsPage` | WebSocket diagnostics, `/api/health` check, Dark/Light theme, and notification controls |
| `*` | `NotFoundPage` | 404 fallback page linking back to `/` and `/dashboard` |

---

## 📸 Screenshots

- **Public Landing (`/`)**: Hero corridor radar preview, live stream metrics, architecture pipeline, and theme switcher.
- **Control Tower Overview (`/dashboard`)**: 4 KPI cards, Greener Logistics sea-vs-road CO₂ bar, corridor map preview, and latest alerts.
- **Live Vessel Map (`/vessels`)**: Interactive Leaflet canvas across Mumbai & JNPT with collapsible Live Vessel Feed and right-hand Vessel Detail Drawer.
- **3D Container Bay (`/cargo` -> View Cargo Layout)**: Three.js multi-hull bay-row-tier viewer synchronized 1-to-quantity with vessel manifests.

---

## 🚀 Getting Started

### 1. Prerequisites
- [Docker](https://www.docker.com/) & Docker Compose
- [Python 3.10+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/) & npm

### 2. Environment Setup
Copy the example environment file and configure your credentials:

```bash
cp .env.example .env
```

Key environment variables:
| Variable | Description | Default |
|---|---|---|
| `AISSTREAM_API_KEY` | API Key for AISstream.io WebSocket maritime feed | `your_aisstream_api_key_here` |
| `DATABASE_URL` | PostGIS database connection string | `postgresql://postgres:postgres@localhost:5432/coastflow` |
| `BACKEND_PORT` | Port for FastAPI backend | `8000` |
| `POSTGRES_PORT` | Port for PostGIS container | `5432` |

---

### 3. Start Database (PostgreSQL + PostGIS)

Launch the PostGIS container via Docker Compose:

```bash
docker compose up -d
```

Verify PostGIS is operational:
```bash
docker compose exec db psql -U postgres -d coastflow -c "SELECT PostGIS_Version();"
```

---

### 4. Start Backend (FastAPI + WebSockets)

Navigate to the `backend` directory, create a virtual environment, install dependencies, and start the development server:

```bash
cd backend
python -m venv .venv

# On Linux / macOS:
source .venv/bin/activate
# On Windows (PowerShell):
.venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Start backend server
python run.py
# Alternatively:
uvicorn app.main:app --reload --port 8000
```

The backend server will run at `http://localhost:8000`.
- Health Check: `http://localhost:8000/api/health`
- Interactive API Docs (Swagger): `http://localhost:8000/docs`
- WebSocket Endpoint: `ws://localhost:8000/ws`

---

### 5. Start Frontend (React + Vite + TailwindCSS)

Navigate to the `frontend` directory, install packages, and launch Vite:

```bash
cd frontend
npm install
npm run dev
```

The frontend dashboard will be available at `http://localhost:5173`.

---

## 📡 API & WebSocket Specification

### Health Check Endpoint
- **URL**: `GET /api/health`
- **Response**:
```json
{
  "status": "healthy",
  "service": "CoastFlow AI",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2026-11-27T10:43:00.000000Z",
  "database_configured": true,
  "ais_stream_configured": false
}
```

### WebSocket Streaming Endpoint
- **URL**: `ws://localhost:8000/ws` or `ws://localhost:8000/api/ws/stream`
- **Supported Client Messages**:
  - `{"type": "ping"}` &rarr; Returns `{"type": "pong", "timestamp": "..."}`
  - `{"type": "simulate_feed", "mmsi": "368924000"}` &rarr; Simulates live AIS packet stream.

---

## 🧠 Machine Learning Models (`/backend/models`)

Store model artifacts, weights, and configurations inside `backend/models/`:
- **Trajectory Models**: LSTM, Transformer, or Graph Neural Networks predicting future positions.
- **Drift Surrogates**: Fast physics-informed neural network (PINN) surrogates estimating nearshore currents from vessel speed over ground (SOG) vs. speed through water (STW).

---

## 📜 License
MIT License. CoastFlow AI platform.

