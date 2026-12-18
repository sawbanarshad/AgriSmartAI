# AgriSmart AI

**An explainable, end-to-end crop decision-support platform for Indian agriculture**

AgriSmart AI helps farmers and agricultural advisors explore crop options using soil nutrients, pH, climate, season, water availability, weather, crop characteristics, and profitability estimates. The application combines a trained Random Forest-style crop model with transparent agronomic rules and a practical React interface.

> **Decision-support prototype:** AgriSmart AI does not replace soil laboratory testing or advice from a qualified local agricultural expert. Market prices, yields, and profitability values are demonstration estimates unless verified by the user or a data source.

---

## Contents

- [Why AgriSmart AI](#why-agrismart-ai)
- [Features](#features)
- [Product walkthrough](#product-walkthrough)
- [Architecture](#architecture)
- [Technology](#technology)
- [Repository guide](#repository-guide)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Run and build](#run-and-build)
- [Machine learning pipeline](#machine-learning-pipeline)
- [Primary API](#primary-api)
- [Optional Python backend](#optional-python-backend)
- [Testing](#testing)
- [Deployment](#deployment)
- [Demo and presentation guide](#demo-and-presentation-guide)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

---

## Why AgriSmart AI

Crop selection is affected by multiple interconnected factors. A recommendation based on rainfall alone can overlook soil nutrients, pH, irrigation, season, local economics, and field risk.

AgriSmart AI addresses this with a layered workflow:

1. **Collect farm context** - location, season, soil, climate, irrigation, and farm area.
2. **Estimate suitability** - rank crops with a trained model.
3. **Apply transparent rules** - adjust for agronomic and seasonal constraints.
4. **Explain the result** - show supporting factors, cautions, and excluded options.
5. **Plan economics** - compare profitability and break-even prices.
6. **Preserve the analysis** - save recommendations for later review.

This approach keeps statistical output and human-readable agronomic reasoning visible instead of presenting one opaque “best crop” label.

---

## Features

### Crop recommendations

- Four-step recommendation wizard.
- Ranked crop recommendations with suitability explanations.
- Model probabilities and supporting agronomic factors.
- Season, soil, irrigation, and water-availability considerations.
- Built-in demonstration scenarios for high-rainfall, dry-farming, and fertile loam conditions.

### Agricultural planning

- 11-crop searchable catalog.
- Crop detail and side-by-side comparison views.
- Seasonal planner for Kharif, Rabi, Zaid, and all-season analysis.
- Annual crop-rotation concepts.
- Profitability, net-return, revenue, cost, and break-even calculations.
- Recommendation history with save, search/filter, delete, and printable report-oriented views.

### Platform and experience

- English and Hindi interface support.
- Responsive React interface.
- Open-Meteo geocoding and weather integration.
- Weather fallback behavior for offline or unavailable provider responses.
- Model metrics and explainability page.
- Local JSON persistence for the primary runtime.
- Optional Gemini-assisted chat enhancement with grounded local fallback.

---

## Product walkthrough

### 1. Start

Open the landing page to understand the workflow and choose a guided demonstration or begin an assessment.

### 2. Enter farm details

Provide:

- state, district, and location;
- season;
- nitrogen, phosphorus, potassium, and pH;
- temperature, humidity, and rainfall;
- soil type;
- irrigation method and water availability.

### 3. Review recommendations

Inspect the ranked crops, model score, suitability score, supporting factors, cautions, and crop information.

### 4. Plan and compare

Use the crop explorer, comparison page, seasonal planner, and profitability calculator to evaluate agronomic and economic trade-offs.

### 5. Save and revisit

Save a recommendation to local history and reopen or delete it through the history page.

---

## Architecture

![AgriSmart AI system architecture](docs/images/agrismart-system-architecture.png)

*System architecture, data flow, storage, optional integrations, and technology stack.*

<details>
<summary>Text representation</summary>

```mermaid
flowchart LR
    User[Farmer / Advisor / Reviewer] --> UI[React 19 + TypeScript]
    UI --> API[Express API\nserver.ts]
    API --> Engine[Recommendation engine]
    Engine --> Model[Random Forest model]
    Engine --> Rules[Agronomic rules]
    API --> Store[Local JSON store]
    API --> Weather[Open-Meteo weather and geocoding]
    API --> Chat[Optional Gemini chat enhancement]
    Trainer[Training pipeline] --> Dataset[Curated CSV dataset]
    Dataset --> Model
```

</details>

### Runtime flow

1. The Express server initializes the primary application.
2. The training pipeline validates or generates `data/crop_recommendation_dataset.csv`.
3. A model artifact is loaded or generated when needed.
4. Vite middleware serves the React interface in development.
5. The frontend sends requests to `/api/*`.
6. Recommendation requests are validated and passed to the model/rule engine.
7. Saved analyses are written to the local JSON store.
8. Live weather and geocoding are requested from Open-Meteo when available.
9. Chat uses an optional external enhancement when configured and otherwise returns grounded local responses.

---

## Technology

### Primary application

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Routing | React Router |
| Styling and build | Vite, Tailwind CSS |
| Charts | Recharts |
| Icons | Lucide React |
| Server | Node.js, Express |
| Model implementation | TypeScript Random Forest-style pipeline |
| Persistence | Local JSON |
| External data | Open-Meteo |
| Optional chat enhancement | Google Gemini SDK |

### Optional reference backend

| Area | Technology |
|---|---|
| API | FastAPI and Pydantic |
| Model | scikit-learn Random Forest |
| Data processing | pandas |
| Artifact | joblib |
| Persistence | SQLite |
| Tests | pytest |

---

## Repository guide

```text
.
├── server.ts                 # Express API and Vite development server
├── vite.config.ts            # Vite, React, Tailwind configuration
├── package.json              # Node scripts and dependencies
├── data/
│   ├── crop_recommendation_dataset.csv
│   ├── model_artifact.json
│   └── agrismart_store.json
├── src/
│   ├── App.tsx               # Application routes
│   ├── components/           # Shared and feature components
│   ├── context/              # Application, chat, and theme state
│   ├── data/                 # Crop, scenario, market, and regional data
│   ├── i18n/                 # English/Hindi translations
│   ├── ml/                   # Dataset and model implementation
│   ├── pages/                # Route-level screens
│   ├── services/             # API, model, weather, chat, and planning logic
│   └── types/                # Shared TypeScript types
├── tests/
│   └── api.test.ts           # Primary TypeScript tests
└── backend/
    ├── app/main.py           # FastAPI reference API
    ├── app/ml/train.py       # scikit-learn training script
    ├── app/database/         # SQLite initialization
    └── tests/test_api.py     # FastAPI tests
```

---

## Requirements

### Primary application

- Node.js 20.19+ or 22.12+; Node 22.12+ is recommended.
- npm.
- Internet access for live geocoding/weather and optional Gemini chat enhancement.

The resolved Vite tooling may not run correctly on older Node 20 releases. Upgrade Node if the tooling reports an engine or native-binding incompatibility.

### Optional Python backend

- Python 3.10 or newer recommended.
- pip and virtual-environment support.

---

## Quick start

Clone or download the repository, open a terminal in the repository root, and run:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

The server validates or generates the dataset/model and serves the React frontend and API.

If npm's peer-dependency resolver blocks installation:

```bash
npm install --legacy-peer-deps
npm run dev
```

Use the legacy resolver only when the standard install fails because of peer resolution.

---

## Configuration

Copy the environment example:

```bash
cp .env.example .env
```

Windows Command Prompt:

```bat
copy .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

| Variable | Purpose | Default/example |
|---|---|---|
| `PORT` | Express listening port | `3000` |
| `OPEN_METEO_FORECAST_URL` | Weather provider endpoint | `.env.example` value |
| `OPEN_METEO_GEOCODING_URL` | Geocoding provider endpoint | `.env.example` value |
| `DATABASE_PATH` | Local recommendation store | `./data/agrismart_store.json` |
| `MODEL_ARTIFACT_PATH` | Serialized primary model | `./data/model_artifact.json` |
| `VITE_API_BASE_URL` | Frontend API prefix | `/api` |
| `GEMINI_API_KEY` | Optional Gemini chat key | unset |
| `APP_URL` | Hosting URL metadata | unset |

Never commit real credentials. The application should continue to provide local chat behavior when `GEMINI_API_KEY` is absent or an external request fails.

---

## Run and build

### Development

```bash
npm run dev
```

Express and Vite middleware normally serve the frontend and API from the same origin.

### Tests

```bash
npm test
```

### TypeScript check

```bash
npm run lint
```

### Production build

```bash
npm run build
```

### Full-stack production server

Build first, then run:

```bash
npm start
```

The start script sets `NODE_ENV=production` and runs `tsx server.ts`. If the shell on Windows does not support that syntax, set `NODE_ENV=production` using the terminal or process-manager equivalent.

### Vite preview

```bash
npm run preview
```

Preview is for the built frontend. Use the full Express production server to guarantee the `/api/*` routes are available.

---

## Machine learning pipeline

### Dataset

The primary training pipeline generates a curated CSV if it is missing. The current generator:

- includes 11 crop IDs;
- generates 100 rows per crop;
- produces 1,100 rows;
- uses N, P, K, temperature, humidity, pH, and rainfall;
- generates values around crop-specific preferred ranges.

### Features

| Feature | Unit or range |
|---|---|
| Nitrogen (N) | kg/ha, application-dependent |
| Phosphorus (P) | kg/ha, application-dependent |
| Potassium (K) | kg/ha, application-dependent |
| Temperature | °C |
| Humidity | percent |
| pH | soil pH |
| Rainfall | mm |

### Primary model

The TypeScript pipeline:

- validates or generates the CSV;
- performs a stratified train/test split;
- trains/evaluates the Random Forest-style model;
- calculates accuracy and aggregate classification metrics;
- computes the confusion matrix and feature importances;
- serializes `data/model_artifact.json`;
- exposes metrics through `/api/model/metrics`.

### Model versus rules

The raw statistical model is not presented as the only source of truth. Separate recommendation logic applies transparent agronomic adjustments and can expose supporting factors, cautions, or exclusions.

Use `/api/model/metrics` or the Model Insights page for current measured values. Avoid quoting fixed performance numbers in a README because the generated artifact and evaluation results can change.

---

## Primary API

The Node/Express API is served under `/api` unless a route is noted otherwise.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server and model health |
| GET | `/api/model/metrics` | Model evaluation payload |
| POST | `/api/recommend` | Generate ranked crop recommendations |
| GET | `/api/crops?q=&season=&water=&category=&soilType=` | Search/filter crops |
| GET | `/api/crops/:cropId` | Retrieve one crop |
| GET | `/api/geocode?q=` | Search locations |
| GET | `/api/weather?lat=&lon=&name=` | Retrieve weather for coordinates |
| POST | `/api/profitability` | Calculate profitability |
| GET | `/api/seasonal/market` | Retrieve market/benchmark references |
| POST | `/api/seasonal/recommend` | Run seasonal optimization |
| POST | `/api/seasonal/compare` | Compare seasonal suitability |
| POST | `/api/seasonal/annual-plan` | Generate annual rotation plans |
| POST | `/api/advisor/analyze` | Analyze advisor answers |
| POST | `/api/chat` or `/chat` | Chat assistant |
| GET | `/api/history` | List saved recommendations |
| POST | `/api/history` | Save a recommendation |
| DELETE | `/api/history/:id` | Delete a history entry |

### Health check

```bash
curl http://localhost:3000/api/health
```

### Recommendation request

Confirm the current request contract in `src/services/recommendationService.ts`, especially required farm-area and unit fields, before integrating an external client.

```bash
curl -X POST http://localhost:3000/api/recommend \
  -H "Content-Type: application/json" \
  -d '{
    "country": "India",
    "state": "Punjab",
    "district": "Ludhiana",
    "season": "Kharif",
    "nitrogen": 80,
    "phosphorus": 45,
    "potassium": 40,
    "ph": 6.8,
    "temperature": 27,
    "humidity": 70,
    "rainfall": 180,
    "soilType": "Loamy",
    "irrigation": "Full irrigation",
    "waterAvailability": "Moderate"
  }'
```

---

## Optional Python backend

The FastAPI backend is an independent reference implementation, not automatically wired to the React frontend.

### Setup

```bash
cd backend
python -m venv .venv
```

Activate on macOS/Linux:

```bash
source .venv/bin/activate
```

Activate on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies and train:

```bash
python -m pip install -r requirements.txt
python -m app.ml.train
```

Run:

```bash
uvicorn app.main:app --reload --port 8000
```

Available:

- API docs: `http://localhost:8000/docs`
- health: `http://localhost:8000/health`

The Python backend includes reference recommendation, weather, profitability, seasonal planning, advisor, chat, and history endpoints. Configure and test CORS/API integration before using it as a separate frontend backend.

---

## Testing

### Primary Node suite

```bash
npm test
```

Coverage includes model training, ranked recommendations, explainability, dry-farming behavior, input validation, profitability calculations, weather fallback, seasonal logic, advisor logic, chat behavior, and history persistence.

### Python suite

From `backend/`:

```bash
pytest
```

The current Python tests cover health and profitability reference behavior. Add endpoint tests when the API is extended.

### Pre-release validation

```bash
npm test
npm run lint
npm run build
```

Then verify:

- `/api/health` returns successfully;
- the landing and recommendation flows load;
- weather fallback remains usable;
- history save/delete works;
- model metrics display;
- no secrets are exposed in browser or network output.

---

## Deployment

### Full-stack Node

```bash
npm install
npm run build
npm start
```

Set `PORT`, provider URLs, and secrets in the hosting environment. Ensure `data/` is writable if the server is expected to generate datasets/artifacts or persist history.

For persistent environments:

- mount or back up `data/` if files must survive restarts;
- store secrets in the platform's secret manager;
- configure sufficient memory for model initialization;
- add provider fallback/caching for weather;
- restrict CORS/API exposure;
- use production logging and monitoring.

### Separate frontend and API

Build `dist/` for static hosting and deploy an API runtime separately. Set `VITE_API_BASE_URL` to the deployed API prefix, configure CORS, and test every route. The Node `server.ts` production mode serves `dist/` directly, so Express API routes are not automatically available from an unrelated static host.

---

## Demo and presentation guide

Use this outline for a concise 5–7 minute live walkthrough:

1. Introduce the problem and target users.
2. Show the landing page and assessment flow.
3. Run a high-rainfall scenario and inspect the top result.
4. Explain model output, suitability adjustments, and supporting factors.
5. Run a dry-farming scenario and compare the ranking.
6. Open the seasonal planner and enter area, soil, water, and price inputs.
7. Demonstrate crop comparison and profitability/break-even calculations.
8. Show weather, history, language switching, and model metrics.
9. Close with limitations, validation needs, and next steps.

Prepare screenshots or a recorded fallback for venues with restricted network access.

### Evidence to demonstrate

- `/api/health`
- `/api/model/metrics`
- high-rainfall versus dry-farming comparison
- explainability factors
- profitability and break-even output
- saved history entry
- English/Hindi switching
- live weather or documented fallback

---

## Known limitations

- The model uses N, P, K, temperature, humidity, pH, and rainfall; it does not directly learn every market, soil texture, field management, or risk factor.
- Agronomic rule adjustments are separate from statistical model output.
- Weather is short-term provider data, not a substitute for seasonal forecasts or field observations.
- Prices, yields, and benchmark figures are demonstration estimates unless replaced with verified sources.
- The primary Node model and optional Python/scikit-learn backend are separate implementations.
- The Python backend is not fully integrated into the Node frontend deployment.
- Local JSON/SQLite storage is suitable for a prototype, not a production multi-user system.
- Real-world use requires agronomist/extension validation, local data calibration, privacy design, and field testing.
- Gemini is an optional enhancement; grounding and failover behavior should be tested before relying on it.

---

## Troubleshooting

### Port 3000 is already in use

Stop the process using port 3000 or set `PORT` to another port.

PowerShell listener check:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

### Vite or native-binding error

1. Upgrade to Node 22.12+ or another supported Node release.
2. Run `npm install`.
3. If peer resolution is blocking installation, use `npm install --legacy-peer-deps`.
4. If a clean dependency rebuild is required, remove `node_modules` and reinstall while preserving the repository lockfile unless intentionally updating dependencies.

### Port 24678 conflict

Stop the other Vite process or configure HMR for the environment. The app can also be evaluated with HMR disabled if the environment-specific HMR port conflicts.

### Model or data initialization failure

- Confirm `data/` is writable.
- Confirm the CSV is readable.
- Inspect server logs for CSV/artifact or training errors.
- Delete only an invalid generated model artifact if automatic regeneration is available.

### Weather or geocoding failure

- Check internet/DNS/firewall access.
- Verify endpoint environment variables.
- Confirm coordinates and search input.
- Use fallback/demo data for controlled presentations.

### Gemini chat is not used

- Confirm `GEMINI_API_KEY` is set in the process environment.
- Restart the server after changing environment variables.
- Verify provider billing/model access.
- Confirm the local deterministic fallback still works.

### Python import or module errors

Run commands from `backend/` and ensure the virtual environment is active:

```bash
cd backend
python -m pip install -r requirements.txt
python -m app.ml.train
pytest
```

---

## Roadmap

- Soil-lab and field-survey imports.
- Region-specific agronomic datasets and calibration.
- Timestamped mandi-price integrations.
- Multi-month rainfall and seasonal-risk modeling.
- Offline-first mobile/PWA support.
- Voice input/output and additional regional languages.
- Secure accounts and role-based access.
- Production database and multi-user history.
- Audit trails and expert overrides.
- Geospatial and satellite imagery inputs.
- Model monitoring, drift detection, and retraining.
- A documented single-runtime deployment.
