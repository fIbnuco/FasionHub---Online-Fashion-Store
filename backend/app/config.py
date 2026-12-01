import os
import secrets
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
CONFIG_NAMES = ("development", "testing", "production")


class ConfigurationError(RuntimeError):
    pass


def load_environment(env_file: Path | None = None) -> None:
    load_dotenv(env_file or BASE_DIR / ".env")


load_environment()


def _env_value(name: str) -> str | None:
    value = os.getenv(name)
    if value is None:
        return None
    value = value.strip()
    return value or None


def resolve_config_name(config_name: str | None = None) -> str:
    from_env = config_name is None
    raw = config_name if config_name is not None else _env_value("FLASK_ENV")
    if raw is None:
        if from_env:
            raise ConfigurationError(
                "FLASK_ENV wajib diisi dengan salah satu: development, testing, production."
            )
        raise ConfigurationError(
            f"Nama konfigurasi wajib diisi dengan salah satu: {', '.join(CONFIG_NAMES)}."
        )
    key = raw.strip().lower()
    if key not in CONFIG_NAMES:
        if from_env:
            raise ConfigurationError(
                f"FLASK_ENV '{key}' tidak dikenal. Gunakan: {', '.join(CONFIG_NAMES)}."
            )
        raise ConfigurationError(
            f"Mode konfigurasi '{key}' tidak dikenal. Gunakan: {', '.join(CONFIG_NAMES)}."
        )
    return key


def _required(name: str, config_key: str, *, min_length: int | None = None) -> str:
    value = _env_value(name)
    if value is None:
        raise ConfigurationError(f"Variabel {name} wajib diisi untuk FLASK_ENV={config_key}.")
    if min_length is not None and len(value) < min_length:
        raise ConfigurationError(f"Variabel {name} harus minimal {min_length} karakter.")
    return value


def _int_env(name: str, default: int) -> int:
    value = _env_value(name)
    if value is None:
        return default
    try:
        return int(value)
    except ValueError as exc:
        raise ConfigurationError(f"Variabel {name} harus berupa angka.") from exc


def _payment_webhook_secret(config_key: str) -> str:
    if config_key == "production":
        return _required("PAYMENT_WEBHOOK_SECRET", config_key, min_length=32)
    return _env_value("PAYMENT_WEBHOOK_SECRET") or secrets.token_urlsafe(32)


def _cors_origins(config_key: str) -> list[str]:
    if config_key == "production":
        raw = _required("CORS_ORIGINS", config_key)
    else:
        raw = _env_value("CORS_ORIGINS")
        if raw is None:
            return ["http://localhost:5173", "http://127.0.0.1:5173"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _engine_options(database_uri: str) -> dict:
    if database_uri.startswith("sqlite:"):
        return {"connect_args": {"check_same_thread": False}}
    return {"pool_pre_ping": True}


def build_config(config_key: str) -> dict:
    if config_key not in CONFIG_NAMES:
        raise ConfigurationError(
            f"Mode konfigurasi '{config_key}' tidak dikenal. Gunakan: {', '.join(CONFIG_NAMES)}."
        )

    if config_key == "production":
        secret_key = _required("SECRET_KEY", config_key, min_length=32)
        database_uri = _required("DATABASE_URL", config_key)
        admin_email = _required("ADMIN_EMAIL", config_key)
        admin_password = _required("ADMIN_PASSWORD", config_key)
        webhook_secret = _payment_webhook_secret(config_key)
        cors_origins = _cors_origins(config_key)
        debug = False
        secure_cookie = True
    elif config_key == "testing":
        secret_key = secrets.token_urlsafe(32)
        database_uri = "sqlite:///:memory:"
        admin_email = _env_value("ADMIN_EMAIL")
        admin_password = _env_value("ADMIN_PASSWORD")
        webhook_secret = _payment_webhook_secret(config_key)
        cors_origins = ["http://localhost:5173"]
        debug = False
        secure_cookie = False
    else:
        secret_key = _env_value("SECRET_KEY") or secrets.token_urlsafe(32)
        database_uri = _env_value("DATABASE_URL") or "sqlite:///dev.sqlite"
        admin_email = _env_value("ADMIN_EMAIL")
        admin_password = _env_value("ADMIN_PASSWORD")
        webhook_secret = _payment_webhook_secret(config_key)
        cors_origins = _cors_origins(config_key)
        debug = True
        secure_cookie = False

    return {
        "SECRET_KEY": secret_key,
        "SQLALCHEMY_DATABASE_URI": database_uri,
        "SQLALCHEMY_TRACK_MODIFICATIONS": False,
        "SQLALCHEMY_ENGINE_OPTIONS": _engine_options(database_uri),
        "CORS_ORIGINS": cors_origins,
        "SESSION_COOKIE_HTTPONLY": True,
        "SESSION_COOKIE_SAMESITE": "Lax",
        "SESSION_COOKIE_SECURE": secure_cookie,
        "PERMANENT_SESSION_LIFETIME": timedelta(days=7),
        "FREE_SHIPPING_THRESHOLD": _int_env("FREE_SHIPPING_THRESHOLD", 500000),
        "SHIPPING_FEE": _int_env("SHIPPING_FEE", 20000),
        "COD_FEE": _int_env("COD_FEE", 5000),
        "ADMIN_EMAIL": admin_email,
        "ADMIN_PASSWORD": admin_password,
        "PAYMENT_WEBHOOK_SECRET": webhook_secret,
        "DEBUG": debug,
        "TESTING": config_key == "testing",
    }
