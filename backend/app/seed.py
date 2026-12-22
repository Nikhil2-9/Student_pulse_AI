"""Demo data. All students are fictional sample profiles."""
from datetime import datetime, timedelta

from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from . import catalog, planner
from .db import Base, engine
from .models import Certification, Project, Role, RoleSkill, ScoreSnapshot, Student, StudentSkill

STUDENTS = [
    dict(name="Riya Verma", roll_no="MCA24-031", semester=3, cgpa=7.8, attendance=86, backlogs=0, role="data-analyst",
         bio="MCA student who enjoys finding stories in data. Aiming for a Data Analyst role in a product company.",
         github="github.com/riya-verma-demo", linkedin="", has_resume=True, mentor="Dr. A. Saxena", soft=(3, 4, 3),
         skills=[("SQL", 3), ("Python", 3), ("Excel", 4), ("Statistics", 1), ("Pandas", 2), ("Data Visualization", 2),
                 ("Java", 2), ("HTML/CSS", 3)],
         projects=[("Student Attendance Tracker", "Flask app that records and reports class attendance.", "Python, SQL"),
                   ("Personal Portfolio Website", "Static site that lists my projects.", "HTML, CSS")],
         certs=[("Python for Data Science", "NPTEL", "Python")],
         history=[41, 46, 50, 55, 58]),
    dict(name="Aarav Mehta", roll_no="MCA24-004", semester=3, cgpa=8.6, attendance=91, backlogs=0, role="software-engineer",
         bio="Competitive programmer, 400+ problems solved. Looking for an SDE role.", github="github.com/aarav-demo",
         linkedin="linkedin.com/in/aarav-demo", has_resume=True, mentor="Prof. R. Khanna", soft=(4, 4, 5),
         skills=[("Data Structures & Algorithms", 4), ("OOP", 4), ("Java", 4), ("Python", 3), ("SQL", 3), ("Git", 3),
                 ("REST APIs", 2)],
         projects=[("Library Management API", "Spring Boot REST service with JWT auth.", "Java, Spring, SQL, Git"),
                   ("LeetCode Tracker", "CLI that tracks solved problems.", "Python, Git")],
         certs=[("Java Programming", "NPTEL", "Java, OOP")], history=[60, 66, 70, 74]),
    dict(name="Sneha Iyer", roll_no="MCA24-058", semester=3, cgpa=9.1, attendance=94, backlogs=0, role="ml-engineer",
         bio="Interested in NLP and model deployment. Published a paper at a student conference.",
         github="github.com/sneha-demo", linkedin="linkedin.com/in/sneha-demo", has_resume=True, mentor="Dr. A. Saxena",
         soft=(4, 5, 4),
         skills=[("Python", 4), ("Machine Learning", 4), ("Statistics", 3), ("Deep Learning", 3), ("Pandas", 4),
                 ("SQL", 2), ("Git", 3)],
         projects=[("Fake News Classifier", "Fine-tuned transformer with 92% F1.", "Python, PyTorch, NLP, pandas"),
                   ("House Price Predictor", "Regression model served with FastAPI.", "Python, scikit-learn, FastAPI, Docker")],
         certs=[("Machine Learning Specialization", "DeepLearning.AI", "Machine Learning, Python")], history=[70, 75, 79]),
    dict(name="Kabir Singh", roll_no="MCA24-077", semester=3, cgpa=6.4, attendance=72, backlogs=1, role="full-stack-developer",
         bio="Like building websites.", github="", linkedin="", has_resume=False, mentor="Prof. R. Khanna", soft=(3, 3, 2),
         skills=[("HTML/CSS", 3), ("JavaScript", 2), ("React", 1), ("SQL", 2)],
         projects=[("College Fest Website", "Landing page for the fest.", "HTML, CSS, JavaScript")],
         certs=[], history=[30, 34, 37]),
    dict(name="Ananya Gupta", roll_no="MCA24-012", semester=3, cgpa=7.2, attendance=83, backlogs=0, role="data-analyst",
         bio="Commerce background, moving into analytics. Strong in Excel.", github="", linkedin="linkedin.com/in/ananya-demo",
         has_resume=True, mentor="Dr. A. Saxena", soft=(4, 4, 3),
         skills=[("Excel", 4), ("SQL", 2), ("Power BI", 2), ("Statistics", 2), ("Python", 1)],
         projects=[("Sales Dashboard", "Excel + Power BI dashboard for a retail dataset.", "Excel, Power BI")],
         certs=[("Excel Skills for Business", "Coursera", "Excel")], history=[44, 48, 52]),
    dict(name="Rohan Das", roll_no="MCA24-090", semester=3, cgpa=5.9, attendance=68, backlogs=2, role="software-engineer",
         bio="", github="", linkedin="", has_resume=False, mentor="Prof. R. Khanna", soft=(2, 3, 2),
         skills=[("Java", 2), ("Data Structures & Algorithms", 1), ("SQL", 1)], projects=[], certs=[], history=[25, 27]),
    dict(name="Meera Nair", roll_no="MCA24-046", semester=3, cgpa=8.0, attendance=88, backlogs=0, role="full-stack-developer",
         bio="Full-stack developer who loves clean UI. Interned at a local startup.", github="github.com/meera-demo",
         linkedin="linkedin.com/in/meera-demo", has_resume=True, mentor="Dr. A. Saxena", soft=(4, 4, 4),
         skills=[("JavaScript", 4), ("React", 3), ("HTML/CSS", 4), ("Node.js", 3), ("SQL", 2), ("Git", 3), ("TypeScript", 2)],
         projects=[("Campus Marketplace", "Buy/sell app for students.", "React, Node.js, Express, PostgreSQL, Git"),
                   ("Weather Widget", "React widget using a public API.", "React, JavaScript, CSS")],
         certs=[("Meta Front-End Developer Certificate", "Meta", "React, JavaScript, HTML/CSS")], history=[58, 63, 68]),
    dict(name="Ishaan Kapoor", roll_no="MCA24-063", semester=3, cgpa=7.0, attendance=79, backlogs=0, role="ml-engineer",
         bio="Exploring computer vision.", github="github.com/ishaan-demo", linkedin="", has_resume=True,
         mentor="Prof. R. Khanna", soft=(3, 3, 3),
         skills=[("Python", 3), ("Machine Learning", 2), ("Pandas", 2), ("Statistics", 2)],
         projects=[("Digit Recogniser", "CNN on MNIST.", "Python, Keras")], certs=[], history=[40, 44, 47]),
]


def seed(db: Session) -> None:
    roles = {}
    for slug, (title, desc, skills) in catalog.ROLES.items():
        r = Role(slug=slug, title=title, description=desc,
                 skills=[RoleSkill(name=n, required_level=lvl, importance=imp) for n, lvl, imp in skills])
        db.add(r)
        roles[slug] = r
    db.flush()
    now = datetime.utcnow()
    for d in STUDENTS:
        email = d["name"].lower().replace(" ", ".") + "@student.example.edu"
        s = Student(name=d["name"], email=email, roll_no=d["roll_no"], program="MCA", semester=d["semester"],
                    cgpa=d["cgpa"], attendance=d["attendance"], backlogs=d["backlogs"], bio=d["bio"], github=d["github"],
                    linkedin=d["linkedin"], has_resume=d["has_resume"], mentor_name=d["mentor"],
                    soft_communication=d["soft"][0], soft_teamwork=d["soft"][1], soft_problem_solving=d["soft"][2],
                    target_role=roles[d["role"]])
        s.skills = [StudentSkill(name=n, level=l, source="self") for n, l in d["skills"]]
        s.projects = [Project(title=t, description=desc, tech=tech) for t, desc, tech in d["projects"]]
        s.certifications = [Certification(name=n, issuer=i, year=2025, tags=tags) for n, i, tags in d["certs"]]
        h = d["history"]
        s.snapshots = [ScoreSnapshot(score=v, created_at=now - timedelta(days=30 * (len(h) - i))) for i, v in enumerate(h)]
        db.add(s)
        db.flush()
        planner.regenerate_plan(db, s)
        planner.snapshot(db, s)
    db.commit()


def init_db(reset: bool = False) -> None:
    from .db import SessionLocal

    if reset:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    add_missing_columns()
    db = SessionLocal()
    try:
        if db.query(Role).count() == 0:
            seed(db)
        ensure_demo_account(db)
    finally:
        db.close()


def add_missing_columns() -> None:
    """create_all() does not add new columns to existing tables, so add them here (SQLite and Postgres)."""
    cols = {c["name"] for c in inspect(engine).get_columns("students")}
    if "onboarded" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE students ADD COLUMN onboarded BOOLEAN NOT NULL DEFAULT TRUE"))


def ensure_demo_account(db: Session) -> None:
    """Create the staff demo login (can open every student's dashboard) from backend/.env.

    Set SP_DEMO_EMAIL and SP_DEMO_PASSWORD (and optionally SP_DEMO_NAME). Without them no demo
    account is created, so no login details live in the code.
    """
    import os

    from .auth import hash_password
    from .models import User

    email = os.getenv("SP_DEMO_EMAIL", "").strip().lower()
    password = os.getenv("SP_DEMO_PASSWORD", "")
    if not email or not password:
        return
    if not db.query(User).filter(User.email == email).first():
        db.add(User(name=os.getenv("SP_DEMO_NAME", "").strip() or "Demo Mentor", email=email,
                    password_hash=hash_password(password), role="staff"))
        db.commit()
