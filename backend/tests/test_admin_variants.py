import copy
from datetime import datetime, timezone

from app.extensions import db
from app.models import CartItem, Order, OrderItem, ProductImage, ProductVariant, User
from tests.conftest import login, make_admin, register

CATEGORY = {"name": "Jaket", "description": "Outerwear pilihan", "image_url": None, "is_active": True}

PRODUCT = {
    "category_id": 1,
    "name": "Jaket Denim Pria",
    "description": "Jaket denim potongan boxy dengan lima saku dan kancing logam.",
    "material": "100% Cotton Denim",
    "care_instructions": "Cuci mesin 30°C.",
    "gender": "men",
    "base_price": 450000,
    "discount_percent": 10,
    "is_featured": True,
    "is_active": True,
    "images": ["https://images.unsplash.com/photo-old"],
    "variants": [
        {
            "sku": "FH-JKT-HIT-M",
            "size": "M",
            "color": "Hitam",
            "color_hex": "#111111",
            "stock": 5,
            "price_override": None,
            "is_active": True,
        }
    ],
}


def _create_product(client, headers, app):
    category = client.post("/api/admin/categories", json=CATEGORY, headers=headers)
    assert category.status_code == 201
    payload = copy.deepcopy(PRODUCT)
    payload["category_id"] = category.get_json()["data"]["id"]
    response = client.post("/api/admin/products", json=payload, headers=headers)
    assert response.status_code == 201, response.get_json()
    return payload, response.get_json()["data"]


def _prepare_admin(client, headers, app):
    make_admin(app)
    assert login(client, headers, email="admin@example.com").status_code == 200


def _add_cart_and_order(app, variant_id, product_name, sku):
    with app.app_context():
        user = User.query.filter_by(email="buyer@example.com").first()
        assert user is not None
        order = Order(
            order_number="FH-HISTORY-1",
            user_id=user.id,
            status="paid",
            subtotal=450000,
            discount_amount=45000,
            shipping_fee=0,
            total_amount=405000,
            currency="IDR",
            recipient_name="Pembeli Uji",
            phone="08123456789",
            address_text="Jalan Uji 1",
            city="Bandung",
            postal_code="40111",
            payment_method="cod",
            placed_at=datetime.now(timezone.utc).replace(tzinfo=None),
        )
        db.session.add(order)
        db.session.flush()
        db.session.add(
            OrderItem(
                order_id=order.id,
                variant_id=variant_id,
                product_name=product_name,
                size="M",
                color="Hitam",
                sku=sku,
                unit_price=405000,
                quantity=1,
                line_total=405000,
            )
        )
        db.session.add(CartItem(user_id=user.id, variant_id=variant_id, quantity=2))
        db.session.commit()


def test_update_product_keeps_existing_variant_cart_and_order_history(client, headers, app):
    register(client, headers)
    _prepare_admin(client, headers, app)
    payload, product = _create_product(client, headers, app)
    variant_id = product["variants"][0]["id"]
    _add_cart_and_order(app, variant_id, product["name"], product["variants"][0]["sku"])

    updated = copy.deepcopy(payload)
    updated["name"] = "Jaket Denim Pria Edit"
    updated["images"] = ["https://images.unsplash.com/photo-new"]
    updated["variants"] = [
        {
            "sku": "FH-JKT-BIR-M",
            "size": "M",
            "color": "Biru",
            "color_hex": "#1E3A8A",
            "stock": 4,
            "price_override": None,
            "is_active": True,
        }
    ]

    response = client.patch(f"/api/admin/products/{product['id']}", json=updated, headers=headers)
    assert response.status_code == 200, response.get_json()
    variant_ids = {item["id"] for item in response.get_json()["data"]["variants"]}
    assert variant_id in variant_ids

    with app.app_context():
        old_variant = db.session.get(ProductVariant, variant_id)
        assert old_variant is not None
        assert old_variant.is_active is True
        assert CartItem.query.filter_by(variant_id=variant_id).count() == 1
        item = OrderItem.query.filter_by(variant_id=variant_id).one()
        assert item.product_name == "Jaket Denim Pria"
        assert item.sku == "FH-JKT-HIT-M"
        assert ProductImage.query.filter_by(product_id=product["id"]).count() == 2


def test_update_product_rejects_duplicate_sku_and_attribute_combo(client, headers, app):
    _prepare_admin(client, headers, app)
    payload, product = _create_product(client, headers, app)

    duplicate_sku = copy.deepcopy(payload)
    duplicate_sku["variants"] = [
        {
            "sku": "FH-JKT-HIT-M",
            "size": "L",
            "color": "Putih",
            "color_hex": "#FFFFFF",
            "stock": 3,
            "price_override": None,
            "is_active": True,
        }
    ]
    response = client.patch(f"/api/admin/products/{product['id']}", json=duplicate_sku, headers=headers)
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "VARIANT_SKU_EXISTS"

    duplicate_combo = copy.deepcopy(payload)
    duplicate_combo["variants"] = [
        {
            "sku": "FH-JKT-HIT-M-NEW",
            "size": "M",
            "color": "hitam",
            "color_hex": "#111111",
            "stock": 3,
            "price_override": None,
            "is_active": True,
        }
    ]
    response = client.patch(f"/api/admin/products/{product['id']}", json=duplicate_combo, headers=headers)
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "VARIANT_EXISTS"


def test_update_existing_variant_by_id_keeps_order_snapshot(client, headers, app):
    register(client, headers)
    _prepare_admin(client, headers, app)
    payload, product = _create_product(client, headers, app)
    variant_id = product["variants"][0]["id"]
    _add_cart_and_order(app, variant_id, product["name"], product["variants"][0]["sku"])

    updated = copy.deepcopy(payload)
    updated["variants"][0]["id"] = variant_id
    updated["variants"][0]["sku"] = "FH-JKT-HIT-L"
    updated["variants"][0]["size"] = "L"

    response = client.patch(f"/api/admin/products/{product['id']}", json=updated, headers=headers)
    assert response.status_code == 200, response.get_json()
    assert response.get_json()["data"]["variants"][0]["id"] == variant_id

    with app.app_context():
        variant = db.session.get(ProductVariant, variant_id)
        assert variant.sku == "FH-JKT-HIT-L"
        assert variant.size == "L"
        item = OrderItem.query.filter_by(variant_id=variant_id).one()
        assert item.sku == "FH-JKT-HIT-M"
        assert item.size == "M"


def test_create_variant_endpoint_rejects_duplicates(client, headers, app):
    _prepare_admin(client, headers, app)
    _, product = _create_product(client, headers, app)

    response = client.post(
        f"/api/admin/products/{product['id']}/variants",
        json={**PRODUCT["variants"][0], "size": "L", "color": "Putih"},
        headers=headers,
    )
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "VARIANT_SKU_EXISTS"

    response = client.post(
        f"/api/admin/products/{product['id']}/variants",
        json={**PRODUCT["variants"][0], "sku": "FH-JKT-HIT-M-NEW", "color": "hitam"},
        headers=headers,
    )
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "VARIANT_EXISTS"


def test_product_update_rejects_duplicates_inside_payload(client, headers, app):
    _prepare_admin(client, headers, app)
    payload, product = _create_product(client, headers, app)

    duplicate = copy.deepcopy(payload)
    duplicate["variants"] = [copy.deepcopy(PRODUCT["variants"][0]) for _ in range(2)]
    response = client.patch(f"/api/admin/products/{product['id']}", json=duplicate, headers=headers)
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "VARIANT_SKU_EXISTS"
