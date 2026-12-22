"""Builds the personalised action plan from the computed gaps, and applies a finished task.
Each task carries an `impact` = estimated readiness points, computed with the same formulas as scoring.py.
"""
from datetime import datetime

from sqlalchemy.orm import Session

from . import catalog, scoring
from .models import Certification, PlanTask, Project, ScoreSnapshot, Student, StudentSkill


def _resource(skill: str) -> tuple[str, str, int]:
    res = catalog.RESOURCES.get(skill)
    return res[0] if res else (f"Search: {skill} beginner course", "", 10)


def regenerate_plan(db: Session, student: Student) -> None:
    """Replace the open tasks with a fresh plan. Finished tasks are kept as history."""
    for t in [t for t in student.tasks if not t.done]:
        student.tasks.remove(t)
        db.delete(t)
    db.flush()

    role = student.target_role
    if role is None:
        db.commit()
        return
    slug = role.slug
    parts = {c["key"]: c["score"] for c in scoring.breakdown(student)["components"]}
    new: list[PlanTask] = []

    # 1) skills: the four gaps that would add the most points
    gap_list = [g for g in scoring.gaps(student) if g["status"] != "met"]
    for g in sorted(gap_list, key=lambda g: -g["impact"])[:4]:
        title, url, hours = _resource(g["skill"])
        verb = "Learn" if g["status"] == "missing" else "Level up"
        new.append(PlanTask(
            kind="skill", skill=g["skill"], target_level=g["required"],
            title=f"{verb} {g['skill']} (level {g['have']} → {g['required']})",
            detail=f"About {hours} hours. Finish the course, then pass a short quiz to verify the level.",
            resource_title=title, resource_url=url, impact=g["impact"]))

    # 2) a portfolio project that uses two role skills, if no strong relevant project exists
    role_skills = {s.name for s in role.skills}
    best = max((scoring.project_points(p.tech + " " + p.title, role_skills) for p in student.projects), default=0)
    if best < 39:
        core = [s.name for s in sorted(role.skills, key=lambda s: -s.importance)][:2]
        gain = min(100, parts["projects"] + 39) - parts["projects"]
        new.append(PlanTask(
            kind="project", skill=", ".join(core),
            title=f"Build a portfolio project with {core[0]} + {core[1]}",
            detail=catalog.PROJECT_IDEAS[slug].format(a=core[0], b=core[1]) + ". Push it to GitHub with a README.",
            impact=round(0.20 * gain, 1)))

    # 3) a certification that proves role skills, if none of the current ones are relevant
    if not any(scoring.cert_is_relevant(c.tags + " " + c.name, role_skills) for c in student.certifications):
        name, issuer, tags = catalog.CERTS[slug]
        gain = min(100, parts["certifications"] + 40) - parts["certifications"]
        new.append(PlanTask(kind="cert", title=f"Earn: {name}", skill=", ".join(tags),
                            detail=f"Issued by {issuer}. Proves {', '.join(tags)} to recruiters.",
                            impact=round(0.10 * gain, 1)))

    # 4) profile items that are still missing (finished by editing the profile)
    for key, label, pts, ok in scoring.profile_checks(student):
        if not ok and key in ("has_resume", "github", "linkedin", "bio"):
            new.append(PlanTask(kind="profile", skill=key, title=label,
                                detail="Open the Profile page to complete this.", impact=round(0.10 * pts, 1)))

    # 5) soft skills
    if scoring.soft_score(student) < 70:
        new.append(PlanTask(kind="soft", title="Attend 2 mock interviews / group discussions",
                            detail="Ask your mentor to rate communication and teamwork afterwards.",
                            impact=round(0.10 * 20, 1)))

    for t in new:
        student.tasks.append(t)
    db.commit()


def complete_task(db: Session, student: Student, task: PlanTask) -> None:
    """Apply what a finished task proves (prototype: the quiz/verification step is simulated)."""
    if task.kind == "skill":
        existing = next((s for s in student.skills if s.name == task.skill), None)
        if existing:
            existing.level = max(existing.level, task.target_level)
            existing.source = "verified"
        else:
            student.skills.append(StudentSkill(name=task.skill, level=task.target_level, source="verified"))
    elif task.kind == "project":
        student.projects.append(Project(title=task.title.replace("Build a portfolio project with", "Portfolio project:"),
                                        description=task.detail, tech=task.skill))
    elif task.kind == "cert":
        name, issuer, tags = catalog.CERTS[student.target_role.slug]
        student.certifications.append(Certification(name=name, issuer=issuer, year=datetime.utcnow().year,
                                                    tags=", ".join(tags)))
    elif task.kind == "soft":
        student.soft_communication = min(5, student.soft_communication + 1)
        student.soft_teamwork = min(5, student.soft_teamwork + 1)
    elif task.kind == "profile":
        raise ValueError("Profile tasks are completed by filling in the Profile page.")
    task.done = True
    task.done_at = datetime.utcnow()
    db.commit()
    db.refresh(student)


def snapshot(db: Session, student: Student) -> float:
    total = scoring.breakdown(student)["total"]
    last = student.snapshots[-1].score if student.snapshots else None
    if last is None or abs(last - total) >= 0.05:
        student.snapshots.append(ScoreSnapshot(score=total))
        db.commit()
    return total
