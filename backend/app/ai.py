"""LLM layer.

Every AI feature runs on Claude Haiku 5.5, the lowest-cost Claude model:
- explains the readiness score and runs the AI mentor chat;
- turns resume text into structured skills/projects/certs.

Rule: numbers come from code (scoring.py), words come from the LLM. The model gets the computed
numbers as context and is told never to change them.

If no ANTHROPIC_API_KEY is set, every function returns a deterministic offline answer so the
prototype still works end to end. Responses carry `source` so the UI can show which one ran.
"""
import json
import random
import os

import anthropic
from pydantic import BaseModel, Field

from . import catalog, rag

REASONING_MODEL = os.getenv("SP_REASONING_MODEL", "claude-haiku-5-5")
PARSING_MODEL = os.getenv("SP_PARSING_MODEL", "claude-haiku-5-5")

_client: anthropic.Anthropic | None = None


def enabled() -> bool:
    return bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN"))


def mode() -> str:
    return "claude" if enabled() else "offline"


def client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic(timeout=90.0, max_retries=2)
    return _client


def _error_note(e: Exception) -> str:
    if isinstance(e, anthropic.AuthenticationError):
        return "Claude API key was rejected"
    if isinstance(e, anthropic.RateLimitError):
        return "Claude rate limit hit"
    if isinstance(e, anthropic.APIStatusError):
        return f"Claude API error {e.status_code}"
    if isinstance(e, anthropic.APIConnectionError):
        return "Could not reach the Claude API"
    return "Claude call failed"


COACH_SYSTEM = """You are StudentPulse AI, a friendly and honest career coach for Indian college students (MCA/B.Tech).
You receive a JSON snapshot of one student: their readiness score, the score components, skill gaps and open plan tasks.
All numbers in the snapshot were computed by the platform's scoring engine. Quote them exactly; never invent,
re-calculate or round them differently, and never invent courses, companies or deadlines that are not in the snapshot
or the resource list. Write in simple English a second-year student understands. Be specific and encouraging, not generic.
Always reply in English, even when the student writes in Hindi, Hinglish or any other language."""


def _reason(system: str, messages: list[dict], max_tokens: int = 4000) -> str:
    """One Claude Haiku 5.5 call. Haiku has no server-side refusal fallback, so a refusal is raised
    and the caller shows the offline answer instead. max_tokens leaves room for adaptive thinking."""
    resp = client().messages.create(
        model=REASONING_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=messages,
        output_config={"effort": "low"},
    )
    if resp.stop_reason == "refusal":
        raise RuntimeError("refused")
    text = "".join(b.text for b in resp.content if b.type == "text").strip()
    if not text:
        raise RuntimeError("empty response")
    return text


# ---------------------------------------------------------------- score explanation

def explain_score(ctx: dict) -> dict:
    if enabled():
        try:
            prompt = ("Here is the student snapshot:\n```json\n" + json.dumps(ctx, indent=1) + "\n```\n\n"
                      "Write a short explanation of this score in 3 parts, using markdown bold headings: "
                      "**Where you stand** (2 sentences), **What is holding the score back** (3 bullets that cite the numbers), "
                      "**Do this next** (3 numbered steps taken from the open tasks, with their point impact). Under 170 words.")
            return {"text": _reason(COACH_SYSTEM, [{"role": "user", "content": prompt}]), "source": "claude",
                    "model": REASONING_MODEL}
        except Exception as e:  # keep the dashboard working if the API is down
            out = _offline_explain(ctx)
            out["note"] = _error_note(e) + "; showing the offline explanation."
            return out
    return _offline_explain(ctx)


def _offline_explain(ctx: dict) -> dict:
    comps = sorted(ctx["components"], key=lambda c: c["score"])
    weak, strong = comps[0], comps[-1]
    gaps = [g for g in ctx["gaps"] if g["status"] != "met"][:3]
    tasks = sorted(ctx["open_tasks"], key=lambda t: -t["impact"])[:3]
    lines = [
        "**Where you stand**",
        f"{ctx['name']}, your readiness for **{ctx['target_role']}** is **{ctx['score']}/100** ({ctx['band']}). "
        f"Your strongest area is {strong['label']} ({strong['score']}/100); the weakest is {weak['label']} ({weak['score']}/100).",
        "",
        "**What is holding the score back**",
    ]
    for g in gaps:
        lines.append(f"- {g['skill']}: level {g['have']} of {g['required']} needed (worth +{g['impact']} points)")
    if not gaps:
        lines.append("- No skill gaps for this role. Focus on projects and interviews.")
    lines += ["", "**Do this next**"]
    for i, t in enumerate(tasks, 1):
        lines.append(f"{i}. {t['title']} (about +{t['impact']} points)")
    return {"text": "\n".join(lines), "source": "offline", "model": "rules"}


# ---------------------------------------------------------------- mentor chat

ENGLISH_ONLY = ("Reply in English only. If the student writes in Hindi, Hinglish or another language, "
                "understand it, but write your whole answer in clear English.")


def mentor_reply(ctx: dict, history: list[dict]) -> dict:
    last = history[-1]["content"] if history else ""
    open_gaps = sorted((g for g in ctx["gaps"] if g["status"] != "met"), key=lambda g: -g["impact"])
    resources = rag.search(last + " " + " ".join(g["skill"] for g in open_gaps[:3]), k=4)
    if enabled():
        try:
            system = (COACH_SYSTEM + "\n\nYou are chatting with the student. Keep answers under 150 words unless they ask "
                      "for detail. When you recommend learning material, use only these resources (title + url):\n"
                      + "\n".join(f"- {r['title']} ({r['url']}), {r['skill']}" for r in resources)
                      + "\n\nStudent snapshot:\n```json\n" + json.dumps(ctx) + "\n```\n\n" + ENGLISH_ONLY)
            msgs = [{"role": m["role"], "content": m["content"]} for m in history[-12:]]
            while msgs and msgs[0]["role"] != "user":  # the API needs the first message to come from the user
                msgs.pop(0)
            # A mid-conversation system message after the latest user turn keeps the language rule
            # in force even when the student keeps writing in Hinglish.
            msgs.append({"role": "system", "content": ENGLISH_ONLY})
            return {"text": _reason(system, msgs, 3000), "source": "claude", "model": REASONING_MODEL,
                    "resources": resources}
        except Exception as e:
            out = _offline_mentor(ctx, last, resources)
            out["note"] = _error_note(e) + "; answered offline."
            return out
    return _offline_mentor(ctx, last, resources)


def _offline_mentor(ctx: dict, q: str, resources: list[dict]) -> dict:
    ql = q.lower()
    gaps = [g for g in ctx["gaps"] if g["status"] != "met"]
    tasks = sorted(ctx["open_tasks"], key=lambda t: -t["impact"])
    asked = catalog.skills_in_text(q)
    if asked:
        s = sorted(asked)[0]
        g = next((g for g in ctx["gaps"] if g["skill"] == s), None)
        if g:
            text = (f"For **{ctx['target_role']}**, {s} is needed at level {g['required']} and you are at level {g['have']}. "
                    + (f"Closing it adds about +{g['impact']} points." if g["gap"] else "You already meet this one, nice work."))
        else:
            text = f"{s} is not part of the {ctx['target_role']} requirements, so it won't move your score much right now."
    elif any(w in ql for w in ("project", "portfolio", "build")):
        t = next((t for t in tasks if t["kind"] == "project"), None)
        text = (f"Recommended project: **{t['title']}**. {t['detail']}" if t
                else "Your projects already cover the core role skills. Add a README and a live demo link to each.")
    elif any(w in ql for w in ("interview", "placement", "hr", "communication")):
        text = ("Placement prep in three steps: 1) explain each project in 60 seconds (problem, your part, result); "
                "2) practise 2 SQL/DSA questions daily; 3) do mock interviews with your mentor "
                f"({ctx.get('mentor') or 'assigned mentor'}) and ask for a soft-skill rating.")
    elif any(w in ql for w in ("resume", "cv")):
        text = ("Resume tips: keep it one page, put Skills and Projects above Education, give every project a number "
                "(rows of data, users, accuracy) and link your GitHub. Upload it on the Profile page so I can read it.")
    elif any(w in ql for w in ("score", "why", "low", "readiness")):
        weak = min(ctx["components"], key=lambda c: c["score"])
        text = (f"Your score is {ctx['score']}/100 ({ctx['band']}). The weakest part is {weak['label']} at {weak['score']}/100. "
                + (f"The biggest single gain is {gaps[0]['skill']} (+{gaps[0]['impact']} points)." if gaps else ""))
    else:
        top = tasks[:3]
        text = ("Here is what I would do this week:\n" + "\n".join(f"{i}. {t['title']} (+{t['impact']} pts)" for i, t in enumerate(top, 1))
                if top else "You have finished your plan. Ask me about interviews or a new target role.")
    return {"text": text, "source": "offline", "model": "rules", "resources": resources}


# ---------------------------------------------------------------- resume parsing

class ExtractedSkill(BaseModel):
    name: str = Field(description="Skill name as written in the resume")
    level: int = Field(description="Estimated level 1-5 from evidence: 1 heard of, 3 used in a project, 5 expert")


class ExtractedProject(BaseModel):
    title: str
    description: str
    tech: list[str]


class ExtractedCert(BaseModel):
    name: str
    issuer: str


class ResumeExtract(BaseModel):
    skills: list[ExtractedSkill]
    projects: list[ExtractedProject]
    certifications: list[ExtractedCert]


def parse_resume(text: str) -> dict:
    text = text[:60000]
    if enabled():
        try:
            resp = client().messages.parse(
                model=PARSING_MODEL,
                max_tokens=8000,
                output_config={"effort": "low"},
                messages=[{"role": "user", "content":
                           "Extract the technical skills, projects and certifications from this resume. "
                           "Only include what is written in it.\n\n<resume>\n" + text + "\n</resume>"}],
                output_format=ResumeExtract,
            )
            data: ResumeExtract = resp.parsed_output
            skills = []
            for s in data.skills:
                name = catalog.canonical(s.name) or s.name.strip()
                if name and name not in [x["name"] for x in skills]:
                    skills.append({"name": name, "level": max(1, min(5, s.level)), "known": name in catalog.ALL_SKILLS})
            return {"source": "claude", "model": PARSING_MODEL, "skills": skills,
                    "projects": [{"title": p.title, "description": p.description, "tech": ", ".join(p.tech)} for p in data.projects],
                    "certifications": [{"name": c.name, "issuer": c.issuer} for c in data.certifications]}
        except Exception as e:
            out = _offline_resume(text)
            out["note"] = _error_note(e) + "; parsed offline with keyword matching."
            return out
    return _offline_resume(text)


def _offline_resume(text: str) -> dict:
    found = sorted(catalog.skills_in_text(text))
    lines = [l.strip(" -•\t") for l in text.splitlines() if l.strip()]
    projects, certs = [], []
    section = ""
    for l in lines:
        low = l.lower()
        if low.startswith(("project", "academic project")) and len(l) < 30:
            section = "p"; continue
        if low.startswith(("certification", "certificate", "courses")) and len(l) < 30:
            section = "c"; continue
        if low.isupper() or (len(l) < 25 and l.endswith(":")):
            section = ""; continue
        if section == "p" and len(projects) < 5:
            title, _, desc = l.partition(":")
            projects.append({"title": title.strip()[:120], "description": desc.strip(),
                             "tech": ", ".join(sorted(catalog.skills_in_text(l)))})
        elif section == "c" and len(certs) < 5:
            name, _, issuer = l.partition("-")
            certs.append({"name": name.strip()[:180], "issuer": issuer.strip()})
    # one mention = level 2, mentioned inside a project = level 3
    proj_text = " ".join(p["title"] + " " + p["tech"] for p in projects)
    in_proj = catalog.skills_in_text(proj_text)
    skills = [{"name": s, "level": 3 if s in in_proj else 2, "known": True} for s in found]
    return {"source": "offline", "model": "keyword matching", "skills": skills, "projects": projects, "certifications": certs}


# ---------------------------------------------------------------- skill quiz

LEVEL_MEANING = {
    1: "knows the basic terms and ideas",
    2: "can do simple tasks with some help",
    3: "has used it independently in a real project",
    4: "handles advanced, real-world problems",
    5: "is an expert who could teach it to others",
}
QUIZ_SIZE = 5
PASS_MARK = 4  # correct answers needed out of QUIZ_SIZE


class QuizQuestion(BaseModel):
    question: str = Field(description="The question in under 60 words. Code, if any, goes in single backticks on one line.")
    options: list[str] = Field(description="Exactly 4 short answer options")
    answer_index: int = Field(description="0-based index of the one correct option")
    explanation: str = Field(description="One or two sentences on why the correct option is right")


class QuizOut(BaseModel):
    questions: list[QuizQuestion]


class QuizUnavailable(Exception):
    """Raised when quizzes cannot be generated (no API key, or the model failed)."""


def _clean_quiz(data: QuizOut) -> list[dict]:
    out = []
    for q in data.questions:
        opts = [o.strip() for o in q.options]
        if len(opts) != 4 or len(set(o.lower() for o in opts)) != 4 or not all(opts):
            continue
        if not 0 <= q.answer_index < 4 or not q.question.strip():
            continue
        # shuffle so the right answer is not always in the same place
        order = list(range(4))
        random.shuffle(order)
        out.append({"question": q.question.strip(), "options": [opts[i] for i in order],
                    "answer_index": order.index(q.answer_index), "explanation": q.explanation.strip()})
    return out[:QUIZ_SIZE]


def generate_quiz(skill: str, level: int, role_title: str) -> list[dict]:
    """Five multiple-choice questions that check whether a student really has `skill` at `level` (Claude Haiku 5.5)."""
    if not enabled():
        raise QuizUnavailable("AI quizzes need a Claude API key. Add ANTHROPIC_API_KEY to backend/.env.")
    prompt = (
        f"Write {QUIZ_SIZE + 1} multiple-choice questions that check whether a college student preparing for a "
        f"{role_title} role really knows {skill} at level {level} of 5 (a student at this level {LEVEL_MEANING[level]}).\n"
        "Rules:\n"
        "- Mix concept questions with short practical ones (reading a one-line code snippet, choosing the right approach "
        "for a small scenario, spotting a mistake).\n"
        "- Match the difficulty to the level: level 1-2 basics, level 3 applied use, level 4-5 tricky real-world cases.\n"
        "- Every question has exactly 4 options and exactly one correct answer. Wrong options must be plausible.\n"
        "- Keep all 4 options about the same length and detail, so the longest option is not a giveaway.\n"
        "- Options are short answers only. Never add a description of what an option does, and never reuse the "
        "question's wording in the correct option.\n"
        "- No trick questions, no 'all of the above' or 'none of the above', no questions about versions or dates.\n"
        "- Answerable without running code. Keep code to one line inside backticks.\n"
        "- Write in clear, simple English."
    )
    for _ in range(2):  # one retry if the model returns too few valid questions
        try:
            resp = client().messages.parse(
                model=PARSING_MODEL,
                max_tokens=8000,
                output_config={"effort": "low"},
                messages=[{"role": "user", "content": prompt}],
                output_format=QuizOut,
            )
        except Exception as e:
            raise QuizUnavailable(_error_note(e)) from e
        if resp.stop_reason == "refusal" or resp.parsed_output is None:
            continue
        questions = _clean_quiz(resp.parsed_output)
        if len(questions) == QUIZ_SIZE:
            return questions
    raise QuizUnavailable("Could not build a good quiz this time. Please try again.")
