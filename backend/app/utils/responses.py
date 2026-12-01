from typing import Any

from flask import jsonify


def ok(data: Any, message: str | None = None, status: int = 200):
    body: dict[str, Any] = {"data": data}
    if message:
        body["message"] = message
    return jsonify(body), status


def paginated(items: list[Any], total: int, page: int, per_page: int, message: str | None = None):
    body = {
        "data": items,
        "meta": {
            "total": total,
            "page": page,
            "per_page": per_page,
            "total_pages": max(1, (total + per_page - 1) // per_page),
        },
    }
    if message:
        body["message"] = message
    return jsonify(body), 200
