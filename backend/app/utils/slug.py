import re
import unicodedata

from sqlalchemy import select
from app.extensions import db


def slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    return slug or "item"


def unique_slug(model, value: str, exclude_id: int | None = None) -> str:
    base = slugify(value)
    candidate = base
    suffix = 1
    while True:
        stmt = select(model.id).where(model.slug == candidate)
        if exclude_id is not None:
            stmt = stmt.where(model.id != exclude_id)
        if db.session.execute(stmt).first() is None:
            return candidate
        suffix += 1
        candidate = f"{base}-{suffix}"
