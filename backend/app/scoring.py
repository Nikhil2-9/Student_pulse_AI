"""Readiness engine. Every number shown to the student is computed here, in plain code.
The LLM only explains these numbers; it never produces them.

Readiness = 0.35*Technical + 0.20*Projects + 0.15*Academics + 0.10*Certifications + 0.10*Soft + 0.10*Profile
"""
from dataclasses import dataclass

from . import catalog
from .models import Role, Student

WEIGHTS = [
    ("technical", "Technical Skills", 0.35),
    ("projects", "Projects", 0.20),
    ("academics", "Academics", 0.15),
    ("certifications", "Certifications", 0.10),
    ("soft", "Soft Skills", 0.10),
    ("profile", "Profile Strength", 0.10),
]

BANDS = [(80, "Job Ready", "ok"), (60, "On Track", "info"), (40, "Developing", "warn"), (0, "At Risk", "bad")]


def band(score: float) -> dict:
    for floor, label, tone in BANDS:
        if score >= floor:
            return {"label": label, "tone": tone}
    return {"label": "At Risk", "tone": "bad"}


def clamp(x: float) -> float:
    return max(0.0, min(100.0, x))


@dataclass
class RoleReq:
    name: str
    required: int
    importance: int


def role_reqs(role: Role | None) -> list[RoleReq]:
    if role is None:
        return []
    return [RoleReq(s.name, s.required_level, s.importance) for s in role.skills]


def skill_map(student: Student) -> dict[str, int]:
    return {s.name: s.level for s in student.skills}


def technical_score(student: Student, reqs: list[RoleReq]) -> float:
    if not reqs:
        return 0.0
    have = skill_map(student)
    total_imp = sum(r.importance for r in reqs)
    got = sum(r.importance * min(have.get(r.name, 0) / r.required, 1.0) for r in reqs)
    return clamp(100 * got / total_imp)


def project_points(tech: str, role_skills: set[str]) -> float:
    overlap = len(catalog.skills_in_text(tech) & role_skills)
    return 15 + 12 * min(overlap, 4)


def projects_score(student: Student, reqs: list[RoleReq]) -> float:
    role_skills = {r.name for r in reqs}
    return clamp(sum(project_points(p.tech + " " + p.title, role_skills) for p in student.projects))


def academics_score(student: Student) -> float:
    return clamp(0.75 * (student.cgpa / 10 * 100) + 0.25 * student.attendance - 8 * student.backlogs)


def cert_is_relevant(tags: str, role_skills: set[str]) -> bool:
    return bool(catalog.skills_in_text(tags) & role_skills)


def certifications_score(student: Student, reqs: list[RoleReq]) -> float:
    role_skills = {r.name for r in reqs}
    return clamp(sum(40 if cert_is_relevant(c.tags + " " + c.name, role_skills) else 10 for c in student.certifications))


def soft_score(student: Student) -> float:
    avg = (student.soft_communication + student.soft_teamwork + student.soft_problem_solving) / 3
    return clamp(avg / 5 * 100)


PROFILE_ITEMS = [
    ("has_resume", "Upload your resume", 20),
    ("github", "Add your GitHub profile", 15),
    ("linkedin", "Add your LinkedIn profile", 15),
    ("bio", "Write a short bio / career goal", 10),
    ("skills5", "List at least 5 skills", 15),
    ("project1", "Add at least 1 project", 15),
    ("cert1", "Add at least 1 certification", 10),
]


def profile_checks(student: Student) -> list[tuple[str, str, int, bool]]:
    state = {
        "has_resume": student.has_resume,
        "github": bool(student.github.strip()),
        "linkedin": bool(student.linkedin.strip()),
        "bio": len(student.bio.strip()) >= 20,
        "skills5": len(student.skills) >= 5,
        "project1": len(student.projects) >= 1,
        "cert1": len(student.certifications) >= 1,
    }
    return [(k, label, pts, state[k]) for k, label, pts in PROFILE_ITEMS]


def profile_score(student: Student) -> float:
    return clamp(sum(pts for _, _, pts, ok in profile_checks(student) if ok))


def breakdown(student: Student, role: Role | None = None) -> dict:
    role = role or student.target_role
    reqs = role_reqs(role)
    parts = {
        "technical": technical_score(student, reqs),
        "projects": projects_score(student, reqs),
        "academics": academics_score(student),
        "certifications": certifications_score(student, reqs),
        "soft": soft_score(student),
        "profile": profile_score(student),
    }
    comps = []
    total = 0.0
    for key, label, w in WEIGHTS:
        contribution = parts[key] * w
        total += contribution
        comps.append({"key": key, "label": label, "weight": w, "score": round(parts[key], 1),
                      "contribution": round(contribution, 1)})
    total = round(total, 1)
    return {"total": total, "band": band(total), "components": comps}


def gaps(student: Student, role: Role | None = None) -> list[dict]:
    role = role or student.target_role
    reqs = role_reqs(role)
    have = skill_map(student)
    verified = {s.name for s in student.skills if s.source == "verified"}
    total_imp = sum(r.importance for r in reqs) or 1
    out = []
    for r in reqs:
        lvl = have.get(r.name, 0)
        gap = max(r.required - lvl, 0)
        status = "met" if gap == 0 else ("missing" if lvl == 0 else "weak")
        # points the overall score would rise if this skill reached the required level
        impact = 0.35 * 100 * r.importance * (1 - min(lvl / r.required, 1.0)) / total_imp
        out.append({"skill": r.name, "have": lvl, "required": r.required, "importance": r.importance,
                    "gap": gap, "status": status, "impact": round(impact, 1), "verified": r.name in verified})
    order = {"missing": 0, "weak": 1, "met": 2}
    out.sort(key=lambda g: (order[g["status"]], -g["impact"]))
    return out


def risk_flags(student: Student, total: float) -> list[str]:
    flags = []
    if total < 40:
        flags.append("Low readiness")
    if student.backlogs > 0:
        flags.append(f"{student.backlogs} backlog" + ("s" if student.backlogs > 1 else ""))
    if student.attendance < 75:
        flags.append("Attendance < 75%")
    if not student.projects:
        flags.append("No projects")
    return flags
