from flask import Blueprint, current_app, jsonify, request, session

from app import services
from app.schemas import LoginIn, ProfileIn, RegisterIn
from app.utils.decorators import get_current_user, login_required
from app.utils.errors import csrf_token
from app.utils.responses import ok

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.get("/csrf")
def issue_csrf():
    token = csrf_token()
    response = jsonify({"csrf_token": token})
    response.set_cookie(
        "fh_csrf",
        token,
        httponly=False,
        samesite="Lax",
        secure=current_app.config["SESSION_COOKIE_SECURE"],
        path="/",
    )
    return response


def _start_session(user) -> None:
    session.clear()
    session["user_id"] = user.id
    session.permanent = True


@bp.post("/register")
def register():
    payload = RegisterIn.model_validate(request.get_json(silent=True) or {})
    user = services.auth.register(payload)
    _start_session(user)
    return ok(user.to_dict(), "Akun berhasil dibuat.", 201)


@bp.post("/login")
def login():
    payload = LoginIn.model_validate(request.get_json(silent=True) or {})
    user = services.auth.authenticate(payload.email, payload.password)
    _start_session(user)
    return ok(user.to_dict(), "Login berhasil.")


@bp.post("/logout")
def logout():
    session.clear()
    return ok({"logged_out": True}, "Logout berhasil.")


@bp.get("/me")
def me():
    user = get_current_user()
    return ok({"user": user.to_dict() if user else None})


@bp.patch("/profile")
@login_required
def update_profile():
    payload = ProfileIn.model_validate(request.get_json(silent=True) or {})
    user = services.auth.update_profile(get_current_user(), payload)
    return ok(user.to_dict(), "Profil diperbarui.")
