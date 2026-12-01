from flask import Blueprint, current_app, request

from app import services
from app.schemas import OrderCreateIn
from app.utils.decorators import get_current_user, login_required
from app.utils.responses import ok, paginated

bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@bp.post("")
@login_required
def create():
    payload = OrderCreateIn.model_validate(request.get_json(silent=True) or {})
    settings = {
        "FREE_SHIPPING_THRESHOLD": current_app.config["FREE_SHIPPING_THRESHOLD"],
        "SHIPPING_FEE": current_app.config["SHIPPING_FEE"],
        "COD_FEE": current_app.config["COD_FEE"],
    }
    order = services.order.create_order(get_current_user(), payload, settings)
    return ok(order.to_dict(detail=True), "Pesanan berhasil dibuat.", 201)


@bp.get("")
@login_required
def index():
    return ok(services.order.list_for_user(get_current_user()))


@bp.get("/<order_number>")
@login_required
def detail(order_number: str):
    return ok(services.order.get_for_user(get_current_user(), order_number))
