import secrets

from flask import Flask, request

from app import config as app_config
from app.extensions import cors, db, migrate
from app.routes import admin, addresses, auth, cart, catalog, orders, payments
from app.utils.errors import ApiError, register_error_handlers
from app.utils.responses import ok


def create_app(config_name: str | None = None) -> Flask:
    app_config.load_environment()
    config_key = app_config.resolve_config_name(config_name)
    app = Flask(__name__)
    app.config.from_mapping(app_config.build_config(config_key))

    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )
    register_error_handlers(app)

    @app.before_request
    def verify_csrf():
        if request.method in ("GET", "HEAD", "OPTIONS") or not request.path.startswith("/api/"):
            return
        if request.endpoint == "payments.webhook":
            return
        cookie = request.cookies.get("fh_csrf", "")
        header = request.headers.get("X-CSRF-Token", "")
        if not cookie or not header or not secrets.compare_digest(cookie, header):
            raise ApiError(403, "CSRF_INVALID", "Token CSRF tidak valid atau hilang.")

    app.register_blueprint(auth.bp)
    app.register_blueprint(addresses.bp)
    app.register_blueprint(catalog.bp)
    app.register_blueprint(cart.bp)
    app.register_blueprint(orders.bp)
    app.register_blueprint(payments.bp)
    app.register_blueprint(admin.bp)

    @app.get("/api/health")
    def health():
        return ok({"status": "ok", "service": "fashionhub-api"})

    return app
