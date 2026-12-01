from app.extensions import db
from app.models import CartItem, Order, Product, ProductVariant
from tests.conftest import login, make_admin, register, signed_webhook

ADDRESS = {
    "recipient_name": "Pelanggan Uji",
    "phone": "081234567890",
    "address_text": "Jalan Mawar No. 12, Jakarta Selatan",
    "city": "Jakarta",
    "postal_code": "12910",
    "payment_method": "transfer_bca",
}

CHECKOUT = dict(ADDRESS, notes="Mohon dikirim siang hari.")

SAVED_ADDRESS = {
    "label": "Rumah",
    "recipient_name": "Penerima Tersimpan",
    "phone": "081987654321",
    "province": "DKI Jakarta",
    "city": "Jakarta Selatan",
    "district": "Tebet",
    "postal_code": "12810",
    "detail": "Jalan Saved No. 9",
    "is_default": True,
}


def test_checkout_recalculates_price_snapshot_and_stock(client, headers, app, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id
    assert client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers
    ).status_code == 200

    with app.app_context():
        product = db.session.get(Product, catalog["product"].id)
        product.base_price = 120000
        product.name = "Kaos Cotton Combed Edition 2"
        db.session.commit()

    response = client.post("/api/orders", json=CHECKOUT, headers=headers)
    assert response.status_code == 201, response.get_json()
    order = response.get_json()["data"]
    assert order["status"] == "pending_payment"
    assert order["subtotal"] == 216000
    assert order["shipping_fee"] == 20000
    assert order["total_amount"] == 236000
    assert order["items"][0]["unit_price"] == 108000
    assert order["items"][0]["product_name"] == "Kaos Cotton Combed Edition 2"
    assert order["payment"]["status"] == "pending"

    with app.app_context():
        assert db.session.get(ProductVariant, variant_id).stock == 1
        assert CartItem.query.count() == 0
        assert Order.query.count() == 1

    assert client.get(f"/api/orders/{order['order_number']}").get_json()["data"]["items"][0]["quantity"] == 2


def test_checkout_uses_saved_address_without_inline_address_fields(client, headers, catalog):
    register(client, headers)
    address_response = client.post("/api/addresses", json=SAVED_ADDRESS, headers=headers)
    assert address_response.status_code == 201, address_response.get_json()
    address = address_response.get_json()["data"]

    client.post(
        "/api/cart/sync",
        json={"items": [{"variant_id": catalog["variants"][0].id, "quantity": 1}]},
        headers=headers,
    )
    response = client.post(
        "/api/orders",
        json={"address_id": address["id"], "payment_method": "transfer_bca"},
        headers=headers,
    )
    assert response.status_code == 201, response.get_json()
    order = response.get_json()["data"]
    assert order["status"] == "pending_payment"
    assert order["recipient_name"] == SAVED_ADDRESS["recipient_name"]
    assert order["phone"] == SAVED_ADDRESS["phone"]
    assert order["address_text"] == "Jalan Saved No. 9, Tebet, Jakarta Selatan, DKI Jakarta"
    assert order["city"] == SAVED_ADDRESS["city"]
    assert order["postal_code"] == SAVED_ADDRESS["postal_code"]
    assert order["payment"]["status"] == "pending"

    invalid = client.post("/api/orders", json={"payment_method": "transfer_bca"}, headers=headers)
    assert invalid.status_code == 422
    assert invalid.get_json()["error"]["code"] == "VALIDATION_ERROR"


def test_checkout_rejects_insufficient_stock(client, headers, app, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id
    client.post("/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers)

    with app.app_context():
        item = CartItem.query.first()
        item.quantity = 99
        db.session.commit()

    response = client.post("/api/orders", json=CHECKOUT, headers=headers)
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "INSUFFICIENT_STOCK"
    with app.app_context():
        assert db.session.get(ProductVariant, variant_id).stock == 3
        assert Order.query.count() == 0


def test_empty_cart_checkout_rejected(client, headers, catalog):
    register(client, headers)
    response = client.post("/api/orders", json=CHECKOUT, headers=headers)
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "EMPTY_CART"


def test_payment_webhook_status_transition_and_cancellation(client, headers, app, catalog):
    register(client, headers)
    client.post(
        "/api/cart/sync",
        json={"items": [{"variant_id": catalog["variants"][0].id, "quantity": 2}]},
        headers=headers,
    )
    order = client.post("/api/orders", json=CHECKOUT, headers=headers).get_json()["data"]

    client.post("/api/auth/logout", headers=headers)
    make_admin(app)
    assert login(client, headers, email="admin@example.com").status_code == 200

    manual_status = client.patch(
        f"/api/admin/orders/{order['id']}/status", json={"status": "paid"}, headers=headers
    )
    assert manual_status.status_code == 422
    assert manual_status.get_json()["error"]["code"] == "INVALID_TRANSITION"

    manual_confirm = client.post(f"/api/payments/{order['payment']['id']}/confirm", headers=headers)
    assert manual_confirm.status_code == 403
    assert manual_confirm.get_json()["error"]["code"] == "MANUAL_CONFIRMATION_DISABLED"

    payload = {
        "event_id": "evt-success-1",
        "event": "payment.succeeded",
        "payment_id": order["payment"]["id"],
        "order_number": order["order_number"],
        "amount": order["total_amount"],
    }
    body, webhook_headers = signed_webhook(app, payload)
    confirm = client.post("/api/payments/webhook", data=body, headers=webhook_headers)
    assert confirm.status_code == 200
    confirmed = confirm.get_json()["data"]
    assert confirmed["order"]["status"] == "paid"
    assert confirmed["payment"]["status"] == "paid"

    duplicate = client.post("/api/payments/webhook", data=body, headers=webhook_headers)
    assert duplicate.status_code == 200
    assert duplicate.get_json()["data"]["duplicate"] is True
    assert duplicate.get_json()["data"]["payment"]["paid_at"] == confirmed["payment"]["paid_at"]

    order_id = order["id"]
    invalid = client.patch(
        f"/api/admin/orders/{order_id}/status", json={"status": "completed"}, headers=headers
    )
    assert invalid.status_code == 422

    shipped = client.patch(
        f"/api/admin/orders/{order_id}/status", json={"status": "processing"}, headers=headers
    )
    assert shipped.status_code == 200

    cancelled = client.patch(
        f"/api/admin/orders/{order_id}/status", json={"status": "cancelled"}, headers=headers
    )
    assert cancelled.status_code == 200
    assert cancelled.get_json()["data"]["payment"]["status"] == "refunded"

    with app.app_context():
        assert db.session.get(ProductVariant, catalog["variants"][0].id).stock == 3
