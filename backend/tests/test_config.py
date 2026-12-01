import os

import pytest

from app import config as app_config
from app import create_app

ENV_KEYS = (
    "FLASK_ENV",
    "SECRET_KEY",
    "DATABASE_URL",
    "CORS_ORIGINS",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "PAYMENT_WEBHOOK_SECRET",
    "DEBUG",
    "FREE_SHIPPING_THRESHOLD",
    "SHIPPING_FEE",
    "COD_FEE",
)

PRODUCTION_ENV = {
    "FLASK_ENV": "production",
    "SECRET_KEY": "x" * 40,
    "DATABASE_URL": "sqlite:///:memory:",
    "CORS_ORIGINS": "https://fashionhub.example.test",
    "ADMIN_EMAIL": "admin@example.test",
    "ADMIN_PASSWORD": "AdminPassword123!",
    "PAYMENT_WEBHOOK_SECRET": "w" * 40,
}


@pytest.fixture()
def isolated_env(monkeypatch):
    monkeypatch.setattr(app_config, "load_environment", lambda *args, **kwargs: None)
    for key in ENV_KEYS:
        monkeypatch.delenv(key, raising=False)


def set_env(monkeypatch, values):
    for key, value in values.items():
        monkeypatch.setenv(key, value)


def test_missing_flask_env_fails_closed(isolated_env):
    with pytest.raises(app_config.ConfigurationError, match="FLASK_ENV"):
        create_app()


@pytest.mark.parametrize("value", ["", "prod", "staging"])
def test_invalid_flask_env_fails_closed(isolated_env, monkeypatch, value):
    monkeypatch.setenv("FLASK_ENV", value)
    with pytest.raises(app_config.ConfigurationError, match="FLASK_ENV"):
        create_app()


def test_unknown_explicit_config_name_fails_closed(isolated_env):
    with pytest.raises(app_config.ConfigurationError, match="Mode konfigurasi"):
        create_app("staging")


@pytest.mark.parametrize(
    "missing",
    [
        "SECRET_KEY",
        "DATABASE_URL",
        "CORS_ORIGINS",
        "ADMIN_EMAIL",
        "ADMIN_PASSWORD",
        "PAYMENT_WEBHOOK_SECRET",
    ],
)
def test_production_requires_complete_environment(isolated_env, monkeypatch, missing):
    values = dict(PRODUCTION_ENV)
    values.pop(missing)
    set_env(monkeypatch, values)
    with pytest.raises(app_config.ConfigurationError, match=missing):
        create_app()


def test_production_rejects_short_secret(isolated_env, monkeypatch):
    values = dict(PRODUCTION_ENV)
    values["SECRET_KEY"] = "short"
    set_env(monkeypatch, values)
    with pytest.raises(app_config.ConfigurationError, match="SECRET_KEY"):
        create_app()


def test_production_never_enables_debug(isolated_env, monkeypatch):
    set_env(monkeypatch, PRODUCTION_ENV)
    monkeypatch.setenv("DEBUG", "1")
    application = create_app()
    assert application.config["DEBUG"] is False
    assert application.config["TESTING"] is False
    assert application.config["SESSION_COOKIE_SECURE"] is True


def test_development_stays_usable_without_static_defaults(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "development")
    application = create_app()
    config = application.config
    assert config["DEBUG"] is True
    assert config["TESTING"] is False
    assert config["SESSION_COOKIE_SECURE"] is False
    assert config["SQLALCHEMY_DATABASE_URI"] == "sqlite:///dev.sqlite"
    assert config["SECRET_KEY"]
    assert config["PAYMENT_WEBHOOK_SECRET"]
    assert create_app().config["SECRET_KEY"] != config["SECRET_KEY"]
    assert create_app().config["PAYMENT_WEBHOOK_SECRET"] != config["PAYMENT_WEBHOOK_SECRET"]
    assert not config.get("ADMIN_EMAIL")
    assert not config.get("ADMIN_PASSWORD")


def test_testing_config_stays_usable(isolated_env, monkeypatch):
    monkeypatch.setenv("FLASK_ENV", "testing")
    application = create_app()
    assert application.config["DEBUG"] is False
    assert application.config["TESTING"] is True
    assert application.config["SQLALCHEMY_DATABASE_URI"] == "sqlite:///:memory:"
    assert application.config["SESSION_COOKIE_SECURE"] is False
    assert application.config["PAYMENT_WEBHOOK_SECRET"]


def test_env_file_is_loaded_before_config(monkeypatch, tmp_path):
    for key in ENV_KEYS:
        monkeypatch.delenv(key, raising=False)
    env_file = tmp_path / ".env"
    env_file.write_text(
        "FLASK_ENV=development\nSECRET_KEY=env-file-secret-1234567890\nDATABASE_URL=sqlite:///env-file.sqlite\n",
        encoding="utf-8",
    )
    app_config.load_environment(env_file)
    assert os.getenv("FLASK_ENV") == "development"
    config_key = app_config.resolve_config_name()
    config = app_config.build_config(config_key)
    assert config["DEBUG"] is True
    assert config["SQLALCHEMY_DATABASE_URI"] == "sqlite:///env-file.sqlite"
