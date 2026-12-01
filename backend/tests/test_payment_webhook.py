import pytest

from app.extensions import db
from app.models import Order, Payment
from tests.conftest import login, make_admin, register, signed_webhook


def create_test_order(client, headers, catalog):
    register(client, headers)
    response = client.post(
        "/api/cart/sync",
        json={"items": [{"variant_id": catalog["variants"][0].id, "quantity": 2}]},
        headers=headers,
    )
    assert response.status_code == 200
    order = client.post(
        "/api/orders",
        json={
            "recipient_name": "Pelanggan Uji",
            "phone": "081234567890",
            "address_text": "Jalan Mawar No. 12, Jakarta Selatan",
            "city": "Jakarta",
            "postal_code": "12910",
            "payment_method": "transfer_bca",
        },
        headers=headers,
    ).get_json()["data"]
    return order


def webhook_payload(order, **overrides):
    payload = {
        "event_id": "evt-payment-1",
        "event": "payment.succeeded",
        "payment_id": order["payment"]["id"],
        "order_number": order["order_number"],
        "amount": order["total_amount"],
    }
    payload.update(overrides)
    return payload


def post_webhook(client, app, payload, *, signature=None):
    body, headers = signed_webhook(app, payload)
    if signature is not None:
        headers["X-Payment-Signature"] = signature
    return client.post("/api/payments/webhook", data=body, headers=headers)


def login_admin(client, headers, app):
    client.post("/api/auth/logout", headers=headers)
    make_admin(app)
    assert login(client, headers, email="admin@example.com").status_code == 200


def persisted_status(order_id):
    order = db.session.get(Order, order_id)
    payment = db.session.get(Payment, order.payment.id)
    return order.status, payment.status


def test_manual_status_patch_cannot_set_paid(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)
    login_admin(client, headers, app)

    response = client.patch(
        f"/api/admin/orders/{order['id']}/status", json={"status": "paid"}, headers=headers
    )

    assert response.status_code == 422
    assert response.get_json()["error"]["code"] == "INVALID_TRANSITION"
    assert persisted_status(order["id"]) == ("pending_payment", "pending")


def test_admin_confirm_endpoint_cannot_set_paid(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)
    login_admin(client, headers, app)

    response = client.post(f"/api/payments/{order['payment']['id']}/confirm", headers=headers)

    assert response.status_code == 403
    assert response.get_json()["error"]["code"] == "MANUAL_CONFIRMATION_DISABLED"
    assert persisted_status(order["id"]) == ("pending_payment", "pending")


def test_valid_signed_webhook_sets_paid(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)

    response = post_webhook(client, app, webhook_payload(order))

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["duplicate"] is False
    assert data["order"]["status"] == "paid"
    assert data["payment"]["status"] == "paid"
    assert data["payment"]["paid_at"]
    assert persisted_status(order["id"]) == ("paid", "paid")


def test_invalid_webhook_signature_is_rejected(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)

    response = post_webhook(client, app, webhook_payload(order), signature="bad-signature")

    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "INVALID_SIGNATURE"
    assert persisted_status(order["id"]) == ("pending_payment", "pending")


def test_duplicate_webhook_is_idempotent(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)
    payload = webhook_payload(order)

    first = post_webhook(client, app, payload)
    second = post_webhook(client, app, payload)

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.get_json()["data"]["duplicate"] is True
    assert (
        second.get_json()["data"]["payment"]["paid_at"]
        == first.get_json()["data"]["payment"]["paid_at"]
    )
    assert persisted_status(order["id"]) == ("paid", "paid")


def test_webhook_amount_mismatch_is_rejected(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)

    response = post_webhook(client, app, webhook_payload(order, amount=1))

    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "PAYMENT_WEBHOOK_MISMATCH"
    assert persisted_status(order["id"]) == ("pending_payment", "pending")


def test_failed_payment_webhook_keeps_order_pending(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)

    response = post_webhook(
        client,
        app,
        webhook_payload(order, event_id="evt-failed-1", event="payment.failed"),
    )

    assert response.status_code == 200
    assert response.get_json()["data"]["order"]["status"] == "pending_payment"
    assert response.get_json()["data"]["payment"]["status"] == "failed"
    assert persisted_status(order["id"]) == ("pending_payment", "failed")


def test_webhook_commit_failure_does_not_mark_paid(client, headers, app, catalog, monkeypatch):
    order = create_test_order(client, headers, catalog)

    def fail_commit():
        raise RuntimeError("database unavailable")

    monkeypatch.setattr(db.session, "commit", fail_commit)
    payload = webhook_payload(order)
    body, webhook_headers = signed_webhook(app, payload)
    response = client.post("/api/payments/webhook", data=body, headers=webhook_headers)

    assert response.status_code == 500
    assert persisted_status(order["id"]) == ("pending_payment", "pending")


def test_other_valid_order_transitions_still_work(client, headers, app, catalog):
    order = create_test_order(client, headers, catalog)
    login_admin(client, headers, app)
    assert post_webhook(client, app, webhook_payload(order)).status_code == 200

    for status in ("processing", "shipped", "completed"):
        response = client.patch(
            f"/api/admin/orders/{order['id']}/status", json={"status": status}, headers=headers
        )
        assert response.status_code == 200
        assert response.get_json()["data"]["status"] == status
