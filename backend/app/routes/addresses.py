from flask import Blueprint, request

from app import services
from app.schemas import AddressIn
from app.utils.decorators import get_current_user, login_required
from app.utils.responses import ok

bp = Blueprint("addresses", __name__, url_prefix="/api/addresses")


@bp.get("")
@login_required
def index():
    return ok(services.auth.list_addresses(get_current_user()))


@bp.post("")
@login_required
def create():
    payload = AddressIn.model_validate(request.get_json(silent=True) or {})
    address = services.auth.create_address(get_current_user(), payload)
    return ok(address, "Alamat ditambahkan.", 201)


@bp.patch("/<int:address_id>")
@login_required
def update(address_id: int):
    payload = AddressIn.model_validate(request.get_json(silent=True) or {})
    address = services.auth.update_address(get_current_user(), address_id, payload)
    return ok(address, "Alamat diperbarui.")


@bp.delete("/<int:address_id>")
@login_required
def delete(address_id: int):
    services.auth.delete_address(get_current_user(), address_id)
    return ok({"deleted": True}, "Alamat dihapus.")
