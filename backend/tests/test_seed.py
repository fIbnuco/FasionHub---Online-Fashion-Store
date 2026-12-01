import pytest

import create_admin
import seed
from app import config as app_config
from app import create_app
from app.extensions import db
from app.models import Category, Product, ProductImage, ProductVariant, User

ENV_KEYS = (
    "FLASK_ENV",
    "SECRET_KEY",
    "DATABASE_URL",
    "CORS_ORIGINS",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "DEBUG",
)


@pytest.fixture()
def isolated_env(monkeypatch):
    monkeypatch.setattr(app_config, "load_environment", lambda *args, **kwargs: None)
    for key in ENV_KEYS:
        monkeypatch.delenv(key, raising=False)


@pytest.fixture()
def development_app(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("ADMIN_EMAIL", "admin-seed@example.test")
    monkeypatch.setenv("ADMIN_PASSWORD", "SeedAdmin123!")
    application = create_app("development")
    with application.app_context():
        db.create_all()
    monkeypatch.setattr(seed, "create_app", lambda config_name=None: application)
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def production_app(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "x" * 40)
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("CORS_ORIGINS", "https://fashionhub.example.test")
    monkeypatch.setenv("ADMIN_EMAIL", "prod-admin@example.test")
    monkeypatch.setenv("ADMIN_PASSWORD", "ProdAdmin123!")
    monkeypatch.setenv("PAYMENT_WEBHOOK_SECRET", "w" * 40)
    application = create_app("production")
    with application.app_context():
        db.create_all()
    monkeypatch.setattr(create_admin, "create_app", lambda config_name=None: application)
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


def fail_create_all(*args, **kwargs):
    pytest.fail("seed.py dan create_admin.py tidak boleh memanggil db.create_all()")


def model_counts():
    return (
        User.query.count(),
        Category.query.count(),
        Product.query.count(),
        ProductVariant.query.count(),
        ProductImage.query.count(),
    )


def test_seed_refuses_production_before_create_app(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "production")
    called = []
    monkeypatch.setattr(seed, "create_app", lambda *args, **kwargs: called.append(True))
    with pytest.raises(RuntimeError, match="production"):
        seed.seed()
    assert called == []


def test_seed_requires_flask_env(isolated_env):
    with pytest.raises(app_config.ConfigurationError, match="FLASK_ENV"):
        seed.seed()


def test_seed_requires_explicit_admin_credentials(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "development")
    called = []
    monkeypatch.setattr(seed, "create_app", lambda *args, **kwargs: called.append(True))
    with pytest.raises(RuntimeError, match="ADMIN_EMAIL"):
        seed.seed()
    assert called == []


def test_seed_requires_migrated_schema(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "development")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("ADMIN_EMAIL", "admin-seed@example.test")
    monkeypatch.setenv("ADMIN_PASSWORD", "SeedAdmin123!")
    application = create_app("development")
    monkeypatch.setattr(seed, "create_app", lambda config_name=None: application)
    with pytest.raises(RuntimeError, match="flask db upgrade"):
        seed.seed()


def test_seed_creates_admin_without_demo_account(development_app, monkeypatch):
    monkeypatch.setattr(seed.db, "create_all", fail_create_all)
    seed.seed()
    with development_app.app_context():
        admin = User.query.filter_by(email="admin-seed@example.test").first()
        assert admin is not None
        assert admin.role == "admin"
        assert admin.check_password("SeedAdmin123!")
        assert User.query.filter_by(email="demo@fashionhub.local").first() is None
        assert User.query.count() == 1
        assert Category.query.count() == 6
        assert Product.query.count() == 12


def test_seed_is_idempotent(development_app, monkeypatch):
    monkeypatch.setattr(seed.db, "create_all", fail_create_all)
    seed.seed()
    with development_app.app_context():
        first_counts = model_counts()
    seed.seed()
    with development_app.app_context():
        assert model_counts() == first_counts


def test_seed_does_not_change_existing_admin_password(development_app, monkeypatch):
    with development_app.app_context():
        existing = User(
            email="admin-seed@example.test",
            full_name="Adminexisting",
            role="admin",
            is_active=True,
        )
        existing.set_password("ExistingAdmin123!")
        db.session.add(existing)
        db.session.commit()

    monkeypatch.setattr(seed.db, "create_all", fail_create_all)
    seed.seed()
    with development_app.app_context():
        admin = User.query.filter_by(email="admin-seed@example.test").first()
        assert admin.check_password("ExistingAdmin123!")
        assert not admin.check_password("SeedAdmin123!")
        assert User.query.count() == 1


def test_create_admin_only_runs_in_production(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "development")
    with pytest.raises(RuntimeError, match="production"):
        create_admin.provision_admin()


def test_create_admin_uses_explicit_env_credentials(production_app, monkeypatch):
    monkeypatch.setattr(create_admin.db, "create_all", fail_create_all)
    create_admin.provision_admin()
    with production_app.app_context():
        admin = User.query.first()
        assert admin is not None
        assert admin.email == "prod-admin@example.test"
        assert admin.role == "admin"
        assert admin.check_password("ProdAdmin123!")
        assert User.query.filter_by(email="demo@fashionhub.local").first() is None
        assert User.query.count() == 1


def test_create_admin_does_not_change_existing_password(production_app, monkeypatch):
    with production_app.app_context():
        existing = User(
            email="prod-admin@example.test",
            full_name="Adminexisting",
            role="admin",
            is_active=True,
        )
        existing.set_password("ExistingProd123!")
        db.session.add(existing)
        db.session.commit()

    monkeypatch.setattr(create_admin.db, "create_all", fail_create_all)
    create_admin.provision_admin()
    with production_app.app_context():
        admin = User.query.filter_by(email="prod-admin@example.test").first()
        assert admin.check_password("ExistingProd123!")
        assert not admin.check_password("ProdAdmin123!")
        assert User.query.count() == 1
