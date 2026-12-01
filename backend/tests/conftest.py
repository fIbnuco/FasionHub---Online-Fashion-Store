import hashlib
import hmac
import json

import pytest

from app import create_app
from app.extensions import db
from app.models import Category, Product, ProductImage, ProductVariant, User


@pytest.fixture()
def app():
    application = create_app("testing")
    with application.app_context():
        db.create_all()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def headers(client):
    token = client.get("/api/auth/csrf").get_json()["csrf_token"]
    return {"X-CSRF-Token": token}


@pytest.fixture()
def catalog(app):
    category = Category(name="Kaos", slug="kaos", is_active=True)
    db.session.add(category)
    db.session.flush()
    product = Product(
        category_id=category.id,
        name="Kaos Cotton Combed",
        slug="kaos-cotton-combed",
        description="Kaos katun combed nyaman dipakai setiap hari.",
        gender="men",
        base_price=100000,
        discount_percent=10,
        is_featured=True,
        is_active=True,
    )
    db.session.add(product)
    db.session.flush()
    variants = []
    for color, hex_code in (("Hitam", "#111111"), ("Putih", "#FFFFFF")):
        for size in ("M", "L"):
            variant = ProductVariant(
                product_id=product.id,
                sku=f"TEST-{color[:2].upper()}-{size}",
                size=size,
                color=color,
                color_hex=hex_code,
                stock=3,
                is_active=True,
            )
            db.session.add(variant)
            variants.append(variant)
    db.session.add(
        ProductImage(
            product_id=product.id, url="https://images.unsplash.com/photo-1", sort_order=0
        )
    )
    db.session.commit()
    return {"category": category, "product": product, "variants": variants}


def signed_webhook(app, payload):
    body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    signature = hmac.new(
        app.config["PAYMENT_WEBHOOK_SECRET"].encode("utf-8"), body, hashlib.sha256
    ).hexdigest()
    return body, {"Content-Type": "application/json", "X-Payment-Signature": signature}


def register(client, headers, email="buyer@example.com", password="Password123!"):
    return client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "full_name": "Pelanggan Uji"},
        headers=headers,
    )


def login(client, headers, email="buyer@example.com", password="Password123!"):
    return client.post(
        "/api/auth/login", json={"email": email, "password": password}, headers=headers
    )


def make_admin(app, email="admin@example.com"):
    with app.app_context():
        user = User(email=email, full_name="Admin Uji", role="admin", is_active=True)
        user.set_password("Password123!")
        db.session.add(user)
        db.session.commit()
        return user.id
