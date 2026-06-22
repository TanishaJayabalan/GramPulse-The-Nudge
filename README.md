# GramPulse

**AI-powered Field Visit Debrief & Insight Platform** for NGOs, social impact organizations, and field operations teams.

Transform fragmented field observations into actionable organizational intelligence.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, TypeScript, TailwindCSS, shadcn/ui, TanStack Query, Leaflet, Recharts |
| Backend | FastAPI, SQLAlchemy, Pydantic |
| Database | SQLite (dev) / Supabase Postgres (prod) |
| AI | Gemini API (configurable, swappable providers) |

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Optional: set GEMINI_API_KEY in .env for live AI

uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

## Features

- **Field Worker Dashboard** — recent visits, drafts, quick stats
- **Create Visit** — form, Leaflet map, voice recording, image upload
- **AI Debrief** — structured summary, findings, blockers, sentiment, follow-ups (editable)
- **Manager Dashboard** — KPIs, sentiment trends, issue charts, district map, AI insights
- **Emerging Issue Alerts** — frequency, growth rate, district spread analysis
- **Mock Auth** — role switcher (Field Worker / Manager), Supabase Auth-ready architecture
- **Dark Mode** — light/dark theme toggle

## AI Configuration

All AI settings live in `backend/app/config/ai_config.py`:

```python
AI_PROVIDER = "gemini"
AI_MODEL = "gemini-2.0-flash"
TEMPERATURE = 0.2
MAX_OUTPUT_TOKENS = 4096
```

Without a Gemini API key, the app uses a **MockProvider** so the MVP runs fully offline.

## Seed Data

On first startup, the backend seeds **40 realistic field visits** across Karnataka districts covering water scarcity, crop disease, irrigation, SHGs, healthcare, and more.

## Deployment

- **Frontend**: Vercel (`frontend/`)
- **Backend**: Railway (`backend/`)
- Set `DATABASE_URL` to Supabase Postgres connection string in production

## Project Structure

```
backend/app/
├── api/           # FastAPI routes
├── ai/            # Providers, prompts, config
├── models/        # SQLAlchemy models
├── schemas/       # Pydantic schemas
├── services/      # Business logic
├── repositories/  # Data access
└── database/      # Session, seed

frontend/src/
├── pages/         # Route pages
├── features/      # Auth, visits
├── components/    # UI components
├── services/      # API client
└── theme/         # Dark mode
```
