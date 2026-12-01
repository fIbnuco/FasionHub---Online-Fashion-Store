import os

from sqlalchemy import inspect

from app import config as app_config
from app import create_app
from app.extensions import db
from app.models import User


def provision_admin() -> None:
    app_config.load_environment()
    config_key = app_config.resolve_config_name()
    if config_key != "production":
        raise RuntimeError("create_admin.py hanya boleh dijalankan dengan FLASK_ENV=production.")

    email = (os.getenv("ADMIN_EMAIL") or "").strip().lower()
    password = os.getenv("ADMIN_PASSWORD") or ""
    if not email or not password:
        raise RuntimeError(
            "ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi sebelum menjalankan create_admin.py."
        )

    app = create_app("production")
    with app.app_context():
        if "users" not in set(inspect(db.engine).get_table_names()):
            raise RuntimeError(
                "Skema database belum tersedia. Jalankan 'flask db upgrade' terlebih dahulu."
            )
        if User.query.filter_by(email=email).first():
            print("Admin sudah ada; password tidak diubah.")
            return
        admin = User(
            email=email,
            full_name="Administrator FashionHub",
            role="admin",
            is_active=True,
        )
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        print("Admin produksi dibuat.")


if __name__ == "__main__":
    provision_admin()
