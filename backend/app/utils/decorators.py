from functools import wraps
from typing import Any, Callable

from flask import session

from app.extensions import db
from app.utils.errors import ApiError


def get_current_user():
    from app.models import User

    user_id = session.get("user_id")
    if not user_id:
        return None
    return db.session.get(User, user_id)


def login_required(fn: Callable) -> Callable:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any):
        user = get_current_user()
        if user is None:
            raise ApiError(401, "UNAUTHENTICATED", "Silakan login terlebih dahulu.")
        if not user.is_active:
            raise ApiError(403, "ACCOUNT_INACTIVE", "Akun tidak aktif.")
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn: Callable) -> Callable:
    @wraps(fn)
    @login_required
    def wrapper(*args: Any, **kwargs: Any):
        user = get_current_user()
        if user.role != "admin":
            raise ApiError(403, "FORBIDDEN", "Akses admin diperlukan.")
        return fn(*args, **kwargs)

    return wrapper
