from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, true
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class Role(Base):
    __tablename__ = "roles"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, default="")
    skills: Mapped[list["RoleSkill"]] = relationship(back_populates="role", cascade="all, delete-orphan")


class RoleSkill(Base):
    __tablename__ = "role_skills"
    id: Mapped[int] = mapped_column(primary_key=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"))
    name: Mapped[str] = mapped_column(String(80))
    required_level: Mapped[int] = mapped_column(Integer)  # 1..5
    importance: Mapped[int] = mapped_column(Integer, default=2)  # 1 nice-to-have, 2 important, 3 core
    role: Mapped[Role] = relationship(back_populates="skills")


class Student(Base):
    __tablename__ = "students"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(160))
    roll_no: Mapped[str] = mapped_column(String(40), default="")
    program: Mapped[str] = mapped_column(String(80), default="MCA")
    semester: Mapped[int] = mapped_column(Integer, default=3)
    cgpa: Mapped[float] = mapped_column(Float, default=0)
    attendance: Mapped[float] = mapped_column(Float, default=0)  # percent
    backlogs: Mapped[int] = mapped_column(Integer, default=0)
    bio: Mapped[str] = mapped_column(Text, default="")
    github: Mapped[str] = mapped_column(String(200), default="")
    linkedin: Mapped[str] = mapped_column(String(200), default="")
    has_resume: Mapped[bool] = mapped_column(Boolean, default=False)
    mentor_name: Mapped[str] = mapped_column(String(120), default="")
    soft_communication: Mapped[int] = mapped_column(Integer, default=3)  # 1..5
    soft_teamwork: Mapped[int] = mapped_column(Integer, default=3)
    soft_problem_solving: Mapped[int] = mapped_column(Integer, default=3)
    target_role_id: Mapped[int | None] = mapped_column(ForeignKey("roles.id"), nullable=True)
    # False until the student finishes the onboarding questions; the score is shown only after that.
    onboarded: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())

    target_role: Mapped[Role | None] = relationship()
    skills: Mapped[list["StudentSkill"]] = relationship(cascade="all, delete-orphan", order_by="StudentSkill.id")
    projects: Mapped[list["Project"]] = relationship(cascade="all, delete-orphan", order_by="Project.id")
    certifications: Mapped[list["Certification"]] = relationship(cascade="all, delete-orphan", order_by="Certification.id")
    tasks: Mapped[list["PlanTask"]] = relationship(cascade="all, delete-orphan", order_by="PlanTask.id")
    snapshots: Mapped[list["ScoreSnapshot"]] = relationship(cascade="all, delete-orphan", order_by="ScoreSnapshot.created_at")
    quizzes: Mapped[list["QuizAttempt"]] = relationship(cascade="all, delete-orphan", order_by="QuizAttempt.id")


class StudentSkill(Base):
    __tablename__ = "student_skills"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    name: Mapped[str] = mapped_column(String(80))
    level: Mapped[int] = mapped_column(Integer)  # 1..5
    source: Mapped[str] = mapped_column(String(20), default="self")  # self | resume | verified


class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    tech: Mapped[str] = mapped_column(String(300), default="")  # comma separated
    link: Mapped[str] = mapped_column(String(300), default="")


class Certification(Base):
    __tablename__ = "certifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    name: Mapped[str] = mapped_column(String(200))
    issuer: Mapped[str] = mapped_column(String(120), default="")
    year: Mapped[int] = mapped_column(Integer, default=2026)
    tags: Mapped[str] = mapped_column(String(300), default="")  # comma separated skills it proves


class PlanTask(Base):
    __tablename__ = "plan_tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    kind: Mapped[str] = mapped_column(String(20))  # skill | project | cert | profile | soft
    title: Mapped[str] = mapped_column(String(200))
    detail: Mapped[str] = mapped_column(Text, default="")
    skill: Mapped[str] = mapped_column(String(80), default="")
    target_level: Mapped[int] = mapped_column(Integer, default=0)
    resource_title: Mapped[str] = mapped_column(String(200), default="")
    resource_url: Mapped[str] = mapped_column(String(300), default="")
    impact: Mapped[float] = mapped_column(Float, default=0)  # estimated score points
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    done_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class ScoreSnapshot(Base):
    __tablename__ = "score_snapshots"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    score: Mapped[float] = mapped_column(Float)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class QuizAttempt(Base):
    """One AI-generated skill quiz. The questions, with their correct answers, stay on the server."""
    __tablename__ = "quiz_attempts"
    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"))
    skill: Mapped[str] = mapped_column(String(80))
    level: Mapped[int] = mapped_column(Integer)  # the level this quiz checks, 1..5
    questions: Mapped[str] = mapped_column(Text)  # JSON: [{question, options, answer_index, explanation}]
    answers: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON list of chosen indexes
    correct: Mapped[int | None] = mapped_column(Integer, nullable=True)
    passed: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(20), default="student")  # student | staff
    student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AuthToken(Base):
    __tablename__ = "auth_tokens"
    token: Mapped[str] = mapped_column(String(80), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    expires_at: Mapped[datetime] = mapped_column(DateTime)
