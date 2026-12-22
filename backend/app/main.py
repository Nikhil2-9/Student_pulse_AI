"""StudentPulse AI - FastAPI backend.

Run:  uvicorn app.main:app --reload --port 8000     (API docs at http://localhost:8000/docs)
"""
import io
import json
import os
from datetime import datetime
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from . import ai, catalog, planner, rag, scoring, tasks  # noqa: E402
from .auth import check_access, current_user, hash_password, issue_token, require_staff, user_out, verify_password  # noqa: E402
from .db import db_kind, get_db  # noqa: E402
from .models import (  # noqa: E402
    AuthToken, Certification, PlanTask, Project, QuizAttempt, Role, Student, StudentSkill, User,
)
from .seed import init_db  # noqa: E402


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="StudentPulse AI API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------- helpers

def get_student(db: Session, sid: int) -> Student:
    s = db.get(Student, sid)
    if not s:
        raise HTTPException(404, "Student not found")
    return s


def role_out(r: Role | None):
    return None if r is None else {"id": r.id, "slug": r.slug, "title": r.title, "description": r.description}


def student_out(s: Student) -> dict:
    return {
        "id": s.id, "name": s.name, "email": s.email, "roll_no": s.roll_no, "program": s.program, "semester": s.semester,
        "cgpa": s.cgpa, "attendance": s.attendance, "backlogs": s.backlogs, "bio": s.bio, "github": s.github,
        "linkedin": s.linkedin, "has_resume": s.has_resume, "mentor_name": s.mentor_name, "onboarded": s.onboarded,
        "soft": {"communication": s.soft_communication, "teamwork": s.soft_teamwork, "problem_solving": s.soft_problem_solving},
        "target_role": role_out(s.target_role),
        "skills": [{"id": k.id, "name": k.name, "level": k.level, "source": k.source} for k in s.skills],
        "projects": [{"id": p.id, "title": p.title, "description": p.description, "tech": p.tech, "link": p.link} for p in s.projects],
        "certifications": [{"id": c.id, "name": c.name, "issuer": c.issuer, "year": c.year, "tags": c.tags} for c in s.certifications],
    }


def task_out(t: PlanTask) -> dict:
    return {"id": t.id, "kind": t.kind, "title": t.title, "detail": t.detail, "skill": t.skill, "target_level": t.target_level,
            "resource_title": t.resource_title, "resource_url": t.resource_url, "impact": t.impact, "done": t.done,
            "done_at": t.done_at.isoformat() if t.done_at else None}


def ai_context(s: Student) -> dict:
    b = scoring.breakdown(s)
    return {
        "name": s.name.split()[0], "program": f"{s.program} sem {s.semester}", "target_role": s.target_role.title if s.target_role else "-",
        "score": b["total"], "band": b["band"]["label"], "mentor": s.mentor_name,
        "components": b["components"], "gaps": scoring.gaps(s),
        "cgpa": s.cgpa, "attendance": s.attendance, "backlogs": s.backlogs,
        "projects": [p.title + " (" + p.tech + ")" for p in s.projects],
        "certifications": [c.name for c in s.certifications],
        "open_tasks": [{"kind": t.kind, "title": t.title, "detail": t.detail, "impact": t.impact} for t in s.tasks if not t.done],
    }


def refresh(db: Session, s: Student) -> None:
    """After any profile change: rebuild the plan and record the new score."""
    db.refresh(s)
    planner.regenerate_plan(db, s)
    planner.snapshot(db, s)


# ---------------------------------------------------------------- meta

@app.get("/api/health")
def health():
    return {"status": "ok", "db": db_kind(), "queue": tasks.mode(), "embeddings": rag.mode(),
            "ai": {"mode": ai.mode(), "reasoning_model": ai.REASONING_MODEL, "parsing_model": ai.PARSING_MODEL},
            "weights": {k: w for k, _, w in scoring.WEIGHTS}}


@app.get("/api/roles")
def roles(db: Session = Depends(get_db)):
    return [{**role_out(r), "skills": [{"name": k.name, "required": k.required_level, "importance": k.importance} for k in r.skills]}
            for r in db.query(Role).order_by(Role.id)]


@app.get("/api/skills")
def skills_catalog():
    return catalog.ALL_SKILLS


# ---------------------------------------------------------------- students

@app.get("/api/students")
def list_students(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    out = []
    for s in db.query(Student).order_by(Student.id):
        b = scoring.breakdown(s)
        g = [x for x in scoring.gaps(s) if x["status"] != "met"]
        hist = [x.score for x in s.snapshots]
        out.append({"id": s.id, "name": s.name, "roll_no": s.roll_no, "email": s.email, "cgpa": s.cgpa, "onboarded": s.onboarded,
                    "attendance": s.attendance, "mentor_name": s.mentor_name, "target_role": role_out(s.target_role),
                    "score": b["total"], "band": b["band"], "components": {c["key"]: c["score"] for c in b["components"]},
                    "top_gap": g[0]["skill"] if g else None, "flags": scoring.risk_flags(s, b["total"]),
                    "trend": round(hist[-1] - hist[-2], 1) if len(hist) > 1 else 0,
                    "open_tasks": sum(1 for t in s.tasks if not t.done), "done_tasks": sum(1 for t in s.tasks if t.done)})
    return out


@app.get("/api/students/{sid}/dashboard")
def dashboard(sid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    return dashboard_data(db, sid)


def dashboard_data(db: Session, sid: int) -> dict:
    s = get_student(db, sid)
    return {"student": student_out(s), "score": scoring.breakdown(s), "gaps": scoring.gaps(s),
            "profile_checks": [{"key": k, "label": l, "points": p, "done": ok} for k, l, p, ok in scoring.profile_checks(s)],
            "tasks": [task_out(t) for t in sorted(s.tasks, key=lambda t: (t.done, -t.impact))],
            "history": [{"date": x.created_at.strftime("%d %b"), "score": x.score} for x in s.snapshots]}


@app.get("/api/students/{sid}/what-if/{role_id}")
def what_if(sid: int, role_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    """Score and gaps for another role, without changing the student's target."""
    s = get_student(db, sid)
    role = db.get(Role, role_id)
    if not role:
        raise HTTPException(404, "Role not found")
    return {"role": role_out(role), "score": scoring.breakdown(s, role), "gaps": scoring.gaps(s, role)}


class ProfileIn(BaseModel):
    bio: str | None = None
    github: str | None = None
    linkedin: str | None = None
    cgpa: float | None = Field(None, ge=0, le=10)
    attendance: float | None = Field(None, ge=0, le=100)
    backlogs: int | None = Field(None, ge=0, le=20)
    target_role_id: int | None = None
    has_resume: bool | None = None
    soft_communication: int | None = Field(None, ge=1, le=5)
    soft_teamwork: int | None = Field(None, ge=1, le=5)
    soft_problem_solving: int | None = Field(None, ge=1, le=5)


@app.put("/api/students/{sid}/profile")
def update_profile(sid: int, body: ProfileIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    data = body.model_dump(exclude_none=True)
    if "target_role_id" in data and not db.get(Role, data["target_role_id"]):
        raise HTTPException(400, "Unknown role")
    for k, v in data.items():
        setattr(s, k, v)
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


class SkillIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    level: int = Field(ge=1, le=5)


@app.post("/api/students/{sid}/skills")
def upsert_skill(sid: int, body: SkillIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    name = catalog.canonical(body.name) or body.name.strip()
    existing = next((k for k in s.skills if k.name.lower() == name.lower()), None)
    if existing:
        existing.level = body.level
    else:
        s.skills.append(StudentSkill(name=name, level=body.level, source="self"))
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


@app.delete("/api/students/{sid}/skills/{kid}")
def delete_skill(sid: int, kid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    k = db.get(StudentSkill, kid)
    if not k or k.student_id != sid:
        raise HTTPException(404, "Skill not found")
    db.delete(k)
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


class ProjectIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    tech: str = ""
    link: str = ""


@app.post("/api/students/{sid}/projects")
def add_project(sid: int, body: ProjectIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    s.projects.append(Project(**body.model_dump()))
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


@app.delete("/api/students/{sid}/projects/{pid}")
def delete_project(sid: int, pid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    p = db.get(Project, pid)
    if not p or p.student_id != sid:
        raise HTTPException(404, "Project not found")
    db.delete(p)
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


class CertIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    issuer: str = ""
    year: int = 2026
    tags: str = ""


@app.post("/api/students/{sid}/certifications")
def add_cert(sid: int, body: CertIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    data = body.model_dump()
    if not data["tags"]:
        data["tags"] = ", ".join(sorted(catalog.skills_in_text(data["name"])))
    s.certifications.append(Certification(**data))
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


@app.delete("/api/students/{sid}/certifications/{cid}")
def delete_cert(sid: int, cid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    c = db.get(Certification, cid)
    if not c or c.student_id != sid:
        raise HTTPException(404, "Certification not found")
    db.delete(c)
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


# ---------------------------------------------------------------- plan

@app.post("/api/students/{sid}/plan/regenerate")
def regenerate(sid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    planner.regenerate_plan(db, s)
    return dashboard_data(db, sid)


@app.post("/api/students/{sid}/tasks/{tid}/complete")
def complete(sid: int, tid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    t = db.get(PlanTask, tid)
    if not t or t.student_id != sid:
        raise HTTPException(404, "Task not found")
    if t.done:
        return dashboard_data(db, sid)
    if t.kind == "skill":
        raise HTTPException(400, "Pass the AI skill quiz to complete this task.")
    before = scoring.breakdown(s)["total"]
    try:
        planner.complete_task(db, s, t)
    except ValueError as e:
        raise HTTPException(400, str(e))
    refresh(db, s)
    out = dashboard_data(db, sid)
    out["delta"] = round(out["score"]["total"] - before, 1)
    return out


# ---------------------------------------------------------------- AI

@app.post("/api/students/{sid}/insight")
def insight(sid: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    return ai.explain_score(ai_context(get_student(db, sid)))


class ChatMsg(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class ChatIn(BaseModel):
    messages: list[ChatMsg] = Field(min_length=1)


@app.post("/api/students/{sid}/chat")
def chat(sid: int, body: ChatIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    if body.messages[-1].role != "user":
        raise HTTPException(400, "Last message must be from the user")
    return ai.mentor_reply(ai_context(get_student(db, sid)), [m.model_dump() for m in body.messages])


@app.post("/api/resume/parse")
async def parse_resume(file: UploadFile | None = File(None), text: str | None = Form(None),
                       user: User = Depends(current_user)):
    content = text or ""
    if file is not None:
        raw = await file.read()
        if len(raw) > 5_000_000:
            raise HTTPException(413, "File too large (max 5 MB)")
        if (file.filename or "").lower().endswith(".pdf"):
            from pypdf import PdfReader

            try:
                content = "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(raw)).pages)
            except Exception:
                raise HTTPException(400, "Could not read this PDF")
        else:
            content = raw.decode("utf-8", errors="ignore")
    if len(content.strip()) < 20:
        raise HTTPException(400, "Resume text is empty. Upload a text-based PDF or paste the text.")
    return ai.parse_resume(content)


class ApplyResumeIn(BaseModel):
    skills: list[SkillIn] = []
    projects: list[ProjectIn] = []
    certifications: list[CertIn] = []


@app.post("/api/students/{sid}/resume/apply")
def apply_resume(sid: int, body: ApplyResumeIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    check_access(user, sid)
    s = get_student(db, sid)
    have = {k.name.lower(): k for k in s.skills}
    for sk in body.skills:
        name = catalog.canonical(sk.name) or sk.name.strip()
        if name.lower() in have:
            have[name.lower()].level = max(have[name.lower()].level, sk.level)
        else:
            k = StudentSkill(name=name, level=sk.level, source="resume")
            s.skills.append(k)
            have[name.lower()] = k
    titles = {p.title.lower() for p in s.projects}
    for p in body.projects:
        if p.title.lower() not in titles:
            s.projects.append(Project(**p.model_dump()))
    names = {c.name.lower() for c in s.certifications}
    for c in body.certifications:
        if c.name.lower() not in names:
            d = c.model_dump()
            d["tags"] = d["tags"] or ", ".join(sorted(catalog.skills_in_text(d["name"])))
            s.certifications.append(Certification(**d))
    s.has_resume = True
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


# ---------------------------------------------------------------- AI skill quiz

class QuizStartIn(BaseModel):
    skill: str = Field(min_length=1, max_length=80)
    level: int | None = Field(None, ge=1, le=5)


@app.post("/api/students/{sid}/quiz")
def start_quiz(sid: int, body: QuizStartIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    """Generate a 5-question quiz for one skill. The answers stay on the server."""
    check_access(user, sid)
    s = get_student(db, sid)
    skill = catalog.canonical(body.skill) or body.skill.strip()
    have = scoring.skill_map(s).get(skill, 0)
    req = next((k.required_level for k in (s.target_role.skills if s.target_role else []) if k.name == skill), 0)
    level = body.level or min(5, max(have, req, 1))  # check the level the role needs, or the level the student claims
    try:
        questions = ai.generate_quiz(skill, level, s.target_role.title if s.target_role else "software")
    except ai.QuizUnavailable as e:
        raise HTTPException(503, str(e))
    q = QuizAttempt(student_id=sid, skill=skill, level=level, questions=json.dumps(questions))
    db.add(q)
    db.commit()
    return {"id": q.id, "skill": skill, "level": level, "pass_mark": ai.PASS_MARK, "total": len(questions),
            "questions": [{"question": x["question"], "options": x["options"]} for x in questions]}


class QuizSubmitIn(BaseModel):
    answers: list[int] = Field(min_length=1, max_length=10)


@app.post("/api/students/{sid}/quiz/{qid}/submit")
def submit_quiz(sid: int, qid: int, body: QuizSubmitIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    """Grade a quiz. Passing verifies the skill at the quiz level and closes the matching plan task."""
    check_access(user, sid)
    s = get_student(db, sid)
    q = db.get(QuizAttempt, qid)
    if not q or q.student_id != sid:
        raise HTTPException(404, "Quiz not found")
    if q.submitted_at is not None:
        raise HTTPException(409, "This quiz was already submitted. Start a new one.")
    questions = json.loads(q.questions)
    if len(body.answers) != len(questions):
        raise HTTPException(400, f"Answer all {len(questions)} questions")
    correct = sum(1 for a, x in zip(body.answers, questions) if a == x["answer_index"])
    passed = correct >= ai.PASS_MARK
    before = scoring.breakdown(s)["total"]
    q.answers, q.correct, q.passed, q.submitted_at = json.dumps(body.answers), correct, passed, datetime.utcnow()
    if passed:
        k = next((k for k in s.skills if k.name == q.skill), None)
        if k:
            k.level, k.source = max(k.level, q.level), "verified"
        else:
            s.skills.append(StudentSkill(name=q.skill, level=q.level, source="verified"))
        for t in s.tasks:
            if not t.done and t.kind == "skill" and t.skill == q.skill and t.target_level <= q.level:
                t.done, t.done_at = True, datetime.utcnow()
    db.commit()
    if passed:
        refresh(db, s)
    out = dashboard_data(db, sid)
    out["delta"] = round(out["score"]["total"] - before, 1)
    return {"skill": q.skill, "level": q.level, "correct": correct, "total": len(questions), "passed": passed,
            "pass_mark": ai.PASS_MARK,
            "review": [{**x, "chosen": a} for a, x in zip(body.answers, questions)],
            "dashboard": out}


# ---------------------------------------------------------------- onboarding

@app.get("/api/onboarding/options")
def onboarding_options():
    return {"certifications": [{"name": n, "issuer": i, "skills": tags} for n, i, tags in catalog.CERT_OPTIONS],
            "skills": catalog.ALL_SKILLS}


class OnboardSkill(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    level: int = Field(ge=0, le=5)  # 0 = never used


class OnboardingIn(BaseModel):
    program: str = Field("MCA", min_length=1, max_length=80)
    semester: int = Field(ge=1, le=10)
    cgpa: float = Field(ge=0, le=10)
    attendance: float = Field(ge=0, le=100)
    backlogs: int = Field(ge=0, le=20)
    skills: list[OnboardSkill] = Field(default_factory=list, max_length=40)
    projects: list[ProjectIn] = Field(default_factory=list, max_length=5)
    certifications: list[CertIn] = Field(default_factory=list, max_length=10)
    soft_communication: int = Field(ge=1, le=5)
    soft_teamwork: int = Field(ge=1, le=5)
    soft_problem_solving: int = Field(ge=1, le=5)
    github: str = Field("", max_length=200)
    linkedin: str = Field("", max_length=200)
    bio: str = Field("", max_length=500)


@app.post("/api/students/{sid}/onboarding")
def complete_onboarding(sid: int, body: OnboardingIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    """Save every onboarding answer at once, then compute the first score, gaps and plan."""
    check_access(user, sid)
    s = get_student(db, sid)
    for f in ("program", "semester", "cgpa", "attendance", "backlogs", "soft_communication", "soft_teamwork",
              "soft_problem_solving"):
        setattr(s, f, getattr(body, f))
    s.github, s.linkedin, s.bio = body.github.strip(), body.linkedin.strip(), body.bio.strip()

    have = {k.name.lower(): k for k in s.skills}
    for sk in body.skills:
        name = catalog.canonical(sk.name) or sk.name.strip()
        existing = have.get(name.lower())
        if sk.level == 0:
            if existing:
                s.skills.remove(existing)
                db.delete(existing)
                del have[name.lower()]
        elif existing:
            existing.level, existing.source = sk.level, "self"
        else:
            have[name.lower()] = StudentSkill(name=name, level=sk.level, source="self")
            s.skills.append(have[name.lower()])

    titles = {p.title.strip().lower() for p in s.projects}
    for p in body.projects:
        if p.title.strip().lower() not in titles:
            s.projects.append(Project(**{**p.model_dump(), "title": p.title.strip()}))
            titles.add(p.title.strip().lower())

    names = {c.name.strip().lower() for c in s.certifications}
    for c in body.certifications:
        if c.name.strip().lower() not in names:
            d = c.model_dump()
            d["name"] = d["name"].strip()
            d["tags"] = d["tags"] or ", ".join(sorted(catalog.skills_in_text(d["name"])))
            s.certifications.append(Certification(**d))
            names.add(d["name"].lower())

    s.onboarded = True
    db.commit()
    refresh(db, s)
    return dashboard_data(db, sid)


@app.get("/api/resources/search")
def search_resources(q: str, k: int = 5):
    return {"mode": rag.mode(), "results": rag.search(q, k)}


# ---------------------------------------------------------------- staff / admin

@app.post("/api/cohort/recompute")
def recompute(user: User = Depends(require_staff)):
    res = tasks.recompute_cohort.delay()
    return {"queued": True, "task_id": res.id, "mode": tasks.mode(),
            "result": res.result if tasks.celery_app.conf.task_always_eager else None}


@app.post("/api/demo/reset")
def reset_demo(user: User = Depends(require_staff)):
    init_db(reset=True)
    return {"ok": True}


# ---------------------------------------------------------------- auth

class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=160)
    password: str = Field(min_length=6, max_length=128)
    target_role_id: int
    cgpa: float = Field(0, ge=0, le=10)
    attendance: float = Field(75, ge=0, le=100)
    semester: int = Field(1, ge=1, le=10)
    program: str = Field("MCA", max_length=80)


class LoginIn(BaseModel):
    email: str
    password: str


@app.post("/api/auth/signup")
def signup(body: SignupIn, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "An account with this email already exists. Please log in.")
    role = db.get(Role, body.target_role_id)
    if not role:
        raise HTTPException(400, "Choose a target role")
    s = Student(name=body.name.strip(), email=email, program=body.program, semester=body.semester, cgpa=body.cgpa,
                attendance=body.attendance, target_role=role, onboarded=False)
    db.add(s)
    db.flush()
    u = User(name=s.name, email=email, password_hash=hash_password(body.password), role="student", student_id=s.id)
    db.add(u)
    db.commit()
    # No score, plan or snapshot yet: they are created when the onboarding questions are submitted.
    return {"token": issue_token(db, u), "user": user_out(u)}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not u or not verify_password(body.password, u.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": issue_token(db, u), "user": user_out(u)}


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@app.post("/api/auth/logout")
def logout(authorization: str = Header(default=""), db: Session = Depends(get_db)):
    row = db.get(AuthToken, authorization.removeprefix("Bearer ").strip())
    if row:
        db.delete(row)
        db.commit()
    return {"ok": True}
