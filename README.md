# Smart Hospital Medical Center · Semantic Knowledge Graph Observatory (IS315)

An interactive 3D & 2D luxury clinical web platform powered live by an **untouched** RDF / RDFS / OWL 2 RL deductive engine (`Final.py`) via **FastAPI**, **React + TypeScript**, **Three.js (React Three Fiber)**, **React Flow**, and **Recharts**.

## Architecture

- **`Final.py`** *(100% Untouched)* — Core W3C Semantic Web engine (291 asserted triples → 1,470 OWL 2 RL reasoned triples, 19 OWL classes, 13 object properties, 4 datatype properties, 17 SPARQL queries).
- **`backend/server.py`** + **`api/index.py`** — FastAPI REST layer importing `Final.py` directly (ready for both local Uvicorn and Vercel Python Serverless).
- **`frontend/`** — Vite + React + Tailwind CSS + Three.js + `@react-three/fiber` + `@xyflow/react` + Recharts + `react-icons`.

## Features

1. **01 · Observatory**: Interactive 3D Spatial Knowledge Constellation (Three.js) & 2D Semantic Node-Edge Graph (React Flow) with live `Asserted (291) ↔ OWL 2 RL Reasoned (1,470)` toggle and Nadia Fathy multi-step inference spotlight.
2. **02 · Command Deck**: Zero-terminal web interface replacing every CLI menu option (`1–17`, `R`, `A`, `S`) plus Custom SPARQL 1.1 playground.
3. **03 · Suites**: Clinical patient monitoring cards with live BPM-synchronized animated ECG waveforms and interactive Q16/Q17 filters.
4. **04 · Graphs**: 6 interactive Recharts analytics visualizations (EGP billing, IoT BPM telemetry vs 100 BPM alert threshold, severity–BPM correlation, physician caseload, triple expansion ratio, and domain entity architecture).
5. **05 · SPARQL Studio**: Complete Q1–Q17 studio with live Before/After reasoning comparison, `ASK` boolean verdict, `CONSTRUCT` Turtle subgraph, and validated interactive inputs.
6. **06 · Ontology Lab**: Verified Before vs. After Reasoning proof (`3 → 37` rows, `+1,133%` gain), formal OWL axioms, class hierarchy, vocabulary explorer, and W3C Turtle (`.ttl`) export.

## Run Locally

```powershell
# 1. Install Python dependencies (first time only)
python -m pip install -r requirements.txt

# 2. Install Frontend dependencies (first time only)
cd frontend
npm install
cd ..

# 3. Start Backend (Terminal 1)
python -m uvicorn backend.server:app --host 127.0.0.1 --port 8000

# 4. Start Frontend (Terminal 2)
cd frontend
npm run dev -- --port 5173
```

Open `http://localhost:5173`.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Leave the **Root Directory** as `./` — `vercel.json` automatically builds `frontend/` and deploys `api/index.py` (with `Final.py` and `backend/`).
4. Click **Deploy**.
