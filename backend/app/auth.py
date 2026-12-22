"""Email + password login. Passwords are stored as salted PBKDF2-SHA256 hashes; sessions are random bearer tokens."""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .db import get_db
from .models import AuthToken, User

ITERATIONS = 200_000
TOKEN_DAYS = 7


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), ITERATIONS).hex()
    return f"pbkdf2_sha256${ITERATIONS}${salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iters, salt, digest = stored.split("$")
    except ValueError:
        return False
    check = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(iters)).hex()
    return hmac.compare_digest(check, digest)


def issue_token(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    db.add(AuthToken(token=token, user_id=user.id, expires_at=datetime.utcnow() + timedelta(days=TOKEN_DAYS)))
    db.commit()
    return token


def current_user(authorization: str = Header(default=""), db: Session = Depends(get_db)) -> User:
    token = authorization.removeprefix("Bearer ").strip()
    row = db.get(AuthToken, token) if token else None
    if not row or row.expires_at < datetime.utcnow():
        raise HTTPException(401, "Please log in again")
    user = db.get(User, row.user_id)
    if not user:
        raise HTTPException(401, "Please log in again")
    return user


def require_staff(user: User = Depends(current_user)) -> User:
    if user.role != "staff":
        raise HTTPException(403, "Only mentors / staff can do this")
    return user


def check_access(user: User, student_id: int) -> None:
    if user.role != "staff" and user.student_id != student_id:
        raise HTTPException(403, "You can only see your own dashboard")


def user_out(u: User) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role, "student_id": u.student_id}
