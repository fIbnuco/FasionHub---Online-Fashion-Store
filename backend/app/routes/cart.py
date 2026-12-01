from flask import Blueprint, request

from app import services
from app.schemas import CartSyncIn
from app.utils.decorators import get_current_user, login_required
from app.utils.responses import ok
from pydantic import BaseModel, Field

bp = Blueprint("cart", __name__, url_prefix="/api/cart")


class QuantityIn(BaseModel):
    quantity: int = Field(ge=1, le=99)


@bp.get("")
@login_required
def index():
    return ok(services.cart.get_cart(get_current_user()))


@bp.post("/sync")
@login_required
def sync():
    payload = CartSyncIn.model_validate(request.get_json(silent=True) or {})
    items = services.cart.sync_cart(get_current_user(), payload.items)
    return ok(items, "Keranjang tersinkron.")


@bp.patch("/items/<int:item_id>")
@login_required
def set_quantity(item_id: int):
    payload = QuantityIn.model_validate(request.get_json(silent=True) or {})
    item = services.cart.set_quantity(get_current_user(), item_id, payload.quantity)
    return ok(item, "Jumlah diperbarui.")


@bp.delete("/items/<int:item_id>")
@login_required
def remove(item_id: int):
    services.cart.remove_item(get_current_user(), item_id)
    return ok({"deleted": True}, "Item dihapus.")
