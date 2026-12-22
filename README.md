# StudentPulse AI: Dashboard Prototype

A working student dashboard for **StudentPulse AI**, an AI-powered student success and career readiness platform.

![stack](https://img.shields.io/badge/Next.js-16-black) ![stack](https://img.shields.io/badge/FastAPI-Python-009688) ![stack](https://img.shields.io/badge/Claude-Haiku%205.5-6366F1)

## Run it

You need Python 3.11+ and Node.js 20+. Run this in PowerShell:

```powershell
cd studentpulse-app   # the folder you cloned or unzipped
.\start.ps1
```

The script installs the packages, starts both servers and opens **http://localhost:3000**.
API docs are at **http://localhost:8000/docs**.

To run the servers by hand:

```powershell
cd backend;  python -m uvicorn app.main:app --reload --port 8000
cd frontend; npm run dev
```

## Pages and login

| Page | URL |
|---|---|
| Animated homepage | `/` |
| Log in | `/login` |
| Sign up (animated; creates the account, then opens the onboarding questions) | `/signup` |
| Onboarding questions (MCQs on academics, every role skill, projects, optional certificates, soft skills and goals; the first score is calculated only after these) | `/onboarding` |
| Dashboard (login required) | `/dashboard` |

The demo account is a mentor/staff login that can open every student's dashboard. Set its email and password in `backend/.env` (`SP_DEMO_EMAIL`, `SP_DEMO_PASSWORD`, see `backend/.env.example`); it is created when the backend starts.
Passwords are stored as salted PBKDF2 hashes. A student account can only see its own dashboard.

## What the dashboard does

| Part | What it shows / does |
|---|---|
| **Layout** | Colourful hero (score orb, count-up stats) and four tabs: Overview, Skills & quizzes, Action plan, Profile |
| **Readiness score orb** | 0-100 score with band (At Risk < 40, Developing < 60, On Track < 80, Job Ready) |
| **Target role (what-if)** | Pick another role to preview the score and gaps, then "Set as my target" |
| **Score breakdown** | 6 components with weights and the points each adds |
| **Progress chart** | Score history; every finished task adds a point |
| **Skill gaps** | Your level vs the level the role needs (1-5) for each skill, with the points you gain by closing it |
| **AI coach** | "Explain my score": Claude Haiku 5.5 explains the numbers in plain words |
| **AI mentor chat** | "Ask AI mentor" opens a chat drawer. The mentor knows the student's score, gaps and plan, suggests learning resources, and always replies in English |
| **AI skill quiz** | "Take quiz" on any role skill: Claude Haiku 5.5 writes 5 fresh MCQs at the level the role needs. 4 of 5 correct verifies the skill, raises its level, updates the score and closes the plan task. Correct answers never leave the server |
| **Action plan** | Tasks ranked by point impact, with free learning links. Skill tasks close by passing the AI quiz; other tasks use "Mark done" |
| **Profile snapshot** | CGPA, attendance, backlogs, profile checklist, projects, certifications |
| **Student switcher / theme / reset** | 8 fictional demo students, dark and light 3D theme, reset demo data |

## How the score is calculated

**Numbers come from code; words come from the LLM.** The score is computed in `backend/app/scoring.py`:

```
Readiness = 0.35 Technical + 0.20 Projects + 0.15 Academics + 0.10 Certifications + 0.10 Soft skills + 0.10 Profile
```

- **Technical:** each required skill is weighted by importance, and the score is your level ÷ the required level, capped at 1.
- **Projects:** each project earns 15 points plus 12 points for each role skill it uses (up to 4).
- **Academics:** 75% CGPA + 25% attendance, minus 8 points per backlog.
- **Certifications:** 40 points for a certification relevant to the role, 10 points for any other.
- **Soft skills:** the average of the mentor's ratings.
- **Profile:** completeness checklist.

Claude gets these numbers as context and is told never to change them.

## Tech stack (as in the design doc)

| Layer | Used here | Notes |
|---|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, Recharts, lucide icons | `frontend/` |
| Backend | FastAPI, SQLAlchemy, Pydantic | `backend/app/` |
| Database | **SQLite by default**; set `DATABASE_URL` for PostgreSQL / Supabase | Same models work on both |
| Background jobs | Celery: runs inline without Redis; set `REDIS_URL` for a real worker | `app/tasks.py` (cohort recompute) |
| LLM | Claude Haiku 5.5 for everything (explanations, mentor chat, resume parsing), the lowest-cost Claude model | `app/ai.py` |
| Embeddings / RAG | Voyage embeddings when `VOYAGE_API_KEY` is set, keyword search otherwise | `app/rag.py` |

### Turn on real AI

Copy `backend/.env.example` to `backend/.env`, add your `ANTHROPIC_API_KEY`, then restart the API.
The badge at the top changes from **AI: offline mode** to **AI: claude-haiku-5-5**.
Without a key, every AI feature still works with rule-based answers.

## Prototype limits

- The backend already has the APIs for two pages that have no screen yet:
  - resume upload and parsing: `POST /api/resume/parse`
  - mentor/TPO cohort view: `GET /api/students` (staff can already switch students with "Viewing as")
- Skill tasks are verified by AI quizzes; other tasks still use "Mark done" in place of proof upload.
- Certificates are entered by name and issuer; there is no file upload yet.
- The demo students and their data are fictional.
- The "Reset demo" button rebuilds every table, including user accounts, so everyone has to sign up or log in again.

## Folder layout

```
studentpulse-app/
  start.ps1                 one-click start
  backend/app/
    main.py                 API routes
    scoring.py              readiness engine (all the numbers)
    planner.py              action plan + task completion
    ai.py                   Claude calls + offline fallback
    rag.py                  resource search (Voyage / keyword)
    tasks.py                Celery jobs
    catalog.py              roles, skills, resources, certifications
    models.py, db.py, seed.py
  frontend/src/
    app/page.tsx            the dashboard
    components/dashboard/   score orb, breakdown, skill gaps, trend, plan, AI coach, mentor chat
    lib/api.ts              typed API client
```
