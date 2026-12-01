import secrets
from typing import Any

from flask import jsonify, request
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.extensions import db


class ApiError(Exception):
    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or {}


def register_error_handlers(app: Any) -> None:
    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        return (
            jsonify(
                {
                    "error": {
                        "code": error.code,
                        "message": error.message,
                        "details": error.details,
                    }
                }
            ),
            error.status_code,
        )

    @app.errorhandler(ValidationError)
    def handle_validation_error(error: ValidationError):
        return (
            jsonify(
                {
                    "error": {
                        "code": "VALIDATION_ERROR",
                        "message": "Data request tidak valid.",
                        "details": _clean_errors(error.errors()),
                    }
                }
            ),
            422,
        )

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(error: IntegrityError):
        db.session.rollback()
        app.logger.warning("Integrity error: %s", error)
        return (
            jsonify(
                {
                    "error": {
                        "code": "CONFLICT",
                        "message": "Data bentrok dengan data yang sudah ada.",
                        "details": {},
                    }
                }
            ),
            409,
        )

    @app.errorhandler(404)
    def handle_not_found(error):
        if request.path.startswith("/api/"):
            return (
                jsonify(
                    {
                        "error": {
                            "code": "NOT_FOUND",
                            "message": "Endpoint atau data tidak ditemukan.",
                            "details": {},
                        }
                    }
                ),
                404,
            )
        return error

    @app.errorhandler(405)
    def handle_method_not_allowed(error):
        return (
            jsonify(
                {
                    "error": {
                        "code": "METHOD_NOT_ALLOWED",
                        "message": "Metode HTTP tidak diizinkan.",
                        "details": {},
                    }
                }
            ),
            405,
        )

    @app.errorhandler(Exception)
    def handle_unexpected(error: Exception):
        db.session.rollback()
        app.logger.exception("Unhandled error: %s", error)
        return (
            jsonify(
                {
                    "error": {
                        "code": "INTERNAL_ERROR",
                        "message": "Terjadi kesalahan pada server.",
                        "details": {},
                    }
                }
            ),
            500,
        )


def _clean_errors(errors: list[dict[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for item in errors:
        key = ".".join(str(part) for part in item.get("loc", ())[1:]) or "body"
        result[key] = item.get("msg", "Tidak valid")
    return result


def csrf_token() -> str:
    return secrets.token_urlsafe(32)
