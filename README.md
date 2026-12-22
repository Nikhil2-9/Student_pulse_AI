<div align="center">

<img src="docs/banner.svg" alt="StudentPulse AI: know how job-ready you are, then get there" width="100%">

<br>

<img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16">
<img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19">
<img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
<img src="https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
<img src="https://img.shields.io/badge/Claude-Haiku%205.5-D97757?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude Haiku 5.5">

<h3>An AI career coach that tells MCA / B.Tech students how ready they are for their dream job, and what to do next.</h3>

<a href="#-see-it-in-action">Demo</a> ·
<a href="#-features">Features</a> ·
<a href="#-run-it">Run it</a> ·
<a href="#-how-the-score-works">How the score works</a> ·
<a href="#-tech-stack">Tech stack</a>

</div>

---

## 🎬 See it in action

<div align="center">
  <img src="docs/demo.gif" alt="Walkthrough: homepage, sign-up, dashboard tabs and the AI mentor chat" width="100%">
  <sub>Homepage → sign-up → dashboard (overview, skills & quizzes, action plan) → AI mentor chat</sub>
</div>

## ✨ Features

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🎯 Readiness score</h3>
      A 0-100 score for the role you want, built from six parts of your profile. Every point is explained.
    </td>
    <td width="33%" valign="top">
      <h3>🧩 Skill-gap analysis</h3>
      Your level vs the level the role needs, skill by skill, with the points each gap costs you.
    </td>
    <td width="33%" valign="top">
      <h3>🛡️ AI skill quizzes</h3>
      Claude writes 5 fresh MCQs per skill. Get 4 right and the skill is verified and your score goes up.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🗺️ Action plan</h3>
      Tasks ranked by how many points they add, with free learning links.
    </td>
    <td valign="top">
      <h3>🤖 AI coach & mentor chat</h3>
      "Explain my score" in plain words, and a mentor that knows your score, gaps and plan.
    </td>
    <td valign="top">
      <h3>🔀 What-if roles</h3>
      Try Data Analyst, Software Engineer, ML Engineer or Full-Stack and compare before you switch.
    </td>
  </tr>
</table>

## 🧭 How a student uses it

```mermaid
flowchart LR
    A([Sign up<br/>pick a target role]) --> B[Answer quick MCQs<br/>academics, skills, projects,<br/>certificates, soft skills, goals]
    B --> C{{Readiness score<br/>+ skill gaps}}
    C --> D[Take AI skill quizzes]
    C --> E[Follow the action plan]
    D --> F([Score goes up])
    E --> F
    F -. ask anything .-> G[AI mentor chat]
```

## 🚀 Run it

You need **Python 3.11+** and **Node.js 20+**. In PowerShell:

```powershell
cd studentpulse-app   # the folder you cloned or unzipped
.\start.ps1
```

The script installs the packages, starts both servers and opens **http://localhost:3000**. API docs are at **http://localhost:8000/docs**.

<details>
<summary><b>Run the servers by hand</b></summary>

```powershell
cd backend;  python -m uvicorn app.main:app --reload --port 8000
cd frontend; npm run dev
```

</details>

### 🔑 Turn on real AI

Copy `backend/.env.example` to `backend/.env` and add your `ANTHROPIC_API_KEY`, then restart the API.
The badge at the top changes from **AI: offline mode** to **AI: claude-haiku-5-5**.
Without a key, every AI feature still works with rule-based answers.

> [!IMPORTANT]
> Keys and logins live only in `backend/.env`, which git ignores. Never commit that file.

### 👤 Pages and login

| Page | URL |
|---|---|
| Animated homepage | `/` |
| Log in | `/login` |
| Sign up (creates the account, then opens the onboarding questions) | `/signup` |
| Onboarding questions (the first score is calculated only after these) | `/onboarding` |
| Dashboard (login required) | `/dashboard` |

The demo account is a mentor/staff login that can open every student's dashboard. Set its email and password in `backend/.env` (`SP_DEMO_EMAIL`, `SP_DEMO_PASSWORD`); it is created when the backend starts.
Passwords are stored as salted PBKDF2 hashes. A student account can only see its own dashboard.

## 📊 How the score works

<div align="center">
  <img src="docs/score.svg" alt="Score weights: technical 35%, projects 20%, academics 15%, certifications 10%, soft skills 10%, profile 10%" width="85%">
</div>

**Numbers come from code; words come from the LLM.** The score is computed in `backend/app/scoring.py`:

```
Readiness = 0.35 Technical + 0.20 Projects + 0.15 Academics + 0.10 Certifications + 0.10 Soft skills + 0.10 Profile
```

<details>
<summary><b>How each part is scored</b></summary>

- **Technical:** each required skill is weighted by importance, and the score is your level ÷ the required level, capped at 1.
- **Projects:** each project earns 15 points plus 12 points for each role skill it uses (up to 4).
- **Academics:** 75% CGPA + 25% attendance, minus 8 points per backlog.
- **Certifications:** 40 points for a certification relevant to the role, 10 points for any other.
- **Soft skills:** the average of the mentor's ratings.
- **Profile:** completeness checklist.

Claude gets these numbers as context and is told never to change them.

</details>

<details>
<summary><b>Everything on the dashboard</b></summary>

| Part | What it shows / does |
|---|---|
| **Layout** | Colourful hero (score orb, count-up stats) and four tabs: Overview, Skills & quizzes, Action plan, Profile |
| **Readiness score orb** | 0-100 score with band (At Risk < 40, Developing < 60, On Track < 80, Job Ready) |
| **Target role (what-if)** | Pick another role to preview the score and gaps, then "Set as my target" |
| **Score breakdown** | 6 components with weights and the points each adds |
| **Progress chart** | Score history; every finished task adds a point |
| **Skill gaps** | Your level vs the level the role needs (1-5) for each skill, with the points you gain by closing it |
| **AI coach** | "Explain my score": Claude Haiku 5.5 explains the numbers in plain words |
| **AI mentor chat** | Knows the student's score, gaps and plan, suggests learning resources, and always replies in English |
| **AI skill quiz** | 5 fresh MCQs at the level the role needs. 4 of 5 correct verifies the skill, raises its level, updates the score and closes the plan task. Correct answers never leave the server |
| **Action plan** | Tasks ranked by point impact, with free learning links. Skill tasks close by passing the AI quiz; other tasks use "Mark done" |
| **Profile snapshot** | CGPA, attendance, backlogs, profile checklist, projects, certifications |
| **Student switcher / theme / reset** | Fictional demo students, dark and light theme, reset demo data |

</details>

## 🧰 Tech stack

| Layer | Used here | Notes |
|---|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, Recharts, lucide icons | `frontend/` |
| Backend | FastAPI, SQLAlchemy, Pydantic | `backend/app/` |
| Database | **SQLite by default**; set `DATABASE_URL` for PostgreSQL / Supabase | Same models work on both |
| Background jobs | Celery: runs inline without Redis; set `REDIS_URL` for a real worker | `app/tasks.py` |
| LLM | Claude Haiku 5.5 for everything (explanations, mentor chat, quizzes, resume parsing), the lowest-cost Claude model | `app/ai.py` |
| Embeddings / RAG | Voyage embeddings when `VOYAGE_API_KEY` is set, keyword search otherwise | `app/rag.py` |

```mermaid
flowchart LR
    U((Student)) --> FE[Next.js frontend<br/>localhost:3000]
    FE -->|REST + token| BE[FastAPI backend<br/>localhost:8000]
    BE --> SC[scoring.py<br/>all the numbers]
    BE --> DB[(SQLite / Postgres)]
    BE --> AI[ai.py] --> CL[Claude Haiku 5.5]
    BE --> RG[rag.py<br/>learning resources]
```

## 🚧 Prototype limits

- The backend already has the APIs for two pages that have no screen yet:
  - resume upload and parsing: `POST /api/resume/parse`
  - mentor/TPO cohort view: `GET /api/students` (staff can already switch students with "Viewing as")
- Skill tasks are verified by AI quizzes; other tasks still use "Mark done" in place of proof upload.
- Certificates are entered by name and issuer; there is no file upload yet.
- The demo students and their data are fictional.
- The "Reset demo" button rebuilds every table, including user accounts, so everyone has to sign up or log in again.

<details>
<summary><b>📁 Folder layout</b></summary>

```
studentpulse-app/
  start.ps1                 one-click start
  docs/                     README banner, score chart, demo GIF
  backend/app/
    main.py                 API routes
    scoring.py              readiness engine (all the numbers)
    planner.py              action plan + task completion
    ai.py                   Claude calls (explanations, mentor, quizzes) + offline fallback
    rag.py                  resource search (Voyage / keyword)
    tasks.py                Celery jobs
    catalog.py              roles, skills, resources, certifications
    models.py, db.py, seed.py
  frontend/src/
    app/                    pages: home, login, signup, onboarding, dashboard
    components/dashboard/   score orb, breakdown, skill gaps, quizzes, plan, AI coach, mentor chat
    components/onboarding/  onboarding questions and result screen
    lib/api.ts              typed API client
```

</details>

<div align="center">
  <br>
  <sub>Made with 💜 by the StudentPulse AI team</sub>
</div>
