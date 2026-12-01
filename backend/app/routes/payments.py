from flask import Blueprint, current_app, request

from app import services
from app.schemas import PaymentWebhookIn
from app.utils.decorators import admin_required, get_current_user
from app.utils.responses import ok

bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@bp.post("/<int:payment_id>/confirm")
@admin_required
def confirm(payment_id: int):
    result = services.order.confirm_payment(payment_id, get_current_user().id)
    return ok(result, "Pembayaran dikonfirmasi.")


@bp.post("/webhook")
def webhook():
    raw_body = request.get_data(cache=True)
    signature = request.headers.get("X-Payment-Signature", "")
    payload = PaymentWebhookIn.model_validate(request.get_json(silent=True) or {})
    result = services.order.process_payment_webhook(
        payload,
        raw_body,
        signature,
        current_app.config["PAYMENT_WEBHOOK_SECRET"],
    )
    return ok(result, "Webhook pembayaran diproses.")
