"""Background jobs (Celery + Redis).

With REDIS_URL set, run a worker:  celery -A app.tasks worker --pool=solo --loglevel=info
Without it, Celery runs tasks eagerly in the API process, so the prototype needs no Redis.
"""
import os

from celery import Celery

REDIS_URL = os.getenv("REDIS_URL", "")

celery_app = Celery("studentpulse", broker=REDIS_URL or "memory://", backend=REDIS_URL or "cache+memory://")
celery_app.conf.task_always_eager = not REDIS_URL
celery_app.conf.task_eager_propagates = True


def mode() -> str:
    return "celery + redis" if REDIS_URL else "celery (eager, no redis)"


@celery_app.task(name="recompute_cohort")
def recompute_cohort() -> dict:
    """Nightly job: recompute every student's score, refresh their plan and store a snapshot."""
    from .db import SessionLocal
    from .models import Student
    from . import planner

    db = SessionLocal()
    try:
        n = 0
        for s in db.query(Student).all():
            planner.regenerate_plan(db, s)
            planner.snapshot(db, s)
            n += 1
        return {"students": n}
    finally:
        db.close()
