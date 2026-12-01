from flask import Blueprint, request

from app import services
from app.models import Order
from app.schemas import CategoryIn, OrderStatusIn, ProductIn, VariantIn, VariantStockIn
from app.services import order_service
from app.utils.decorators import admin_required
from app.utils.errors import ApiError
from app.utils.responses import ok

bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@bp.get("/overview")
@admin_required
def overview():
    return ok(order_service.overview())


@bp.get("/products")
@admin_required
def products():
    return ok(services.admin_service.list_products())


@bp.post("/products")
@admin_required
def create_product():
    payload = ProductIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.create_product(payload), "Produk dibuat.", 201)


@bp.patch("/products/<int:product_id>")
@admin_required
def update_product(product_id: int):
    payload = ProductIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.update_product(product_id, payload), "Produk diperbarui.")


@bp.delete("/products/<int:product_id>")
@admin_required
def delete_product(product_id: int):
    services.admin_service.delete_product(product_id)
    return ok({"deleted": True}, "Produk dinonaktifkan.")


@bp.post("/products/<int:product_id>/variants")
@admin_required
def create_variant(product_id: int):
    payload = VariantIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.create_variant(product_id, payload), "Varian ditambahkan.", 201)


@bp.patch("/variants/<int:variant_id>")
@admin_required
def update_variant(variant_id: int):
    payload = VariantStockIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.update_variant(variant_id, payload), "Varian diperbarui.")


@bp.get("/categories")
@admin_required
def categories():
    return ok(services.admin_service.list_categories())


@bp.post("/categories")
@admin_required
def create_category():
    payload = CategoryIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.create_category(payload), "Kategori dibuat.", 201)


@bp.patch("/categories/<int:category_id>")
@admin_required
def update_category(category_id: int):
    payload = CategoryIn.model_validate(request.get_json(silent=True) or {})
    return ok(services.admin_service.update_category(category_id, payload), "Kategori diperbarui.")


@bp.delete("/categories/<int:category_id>")
@admin_required
def delete_category(category_id: int):
    services.admin_service.delete_category(category_id)
    return ok({"deleted": True}, "Kategori dinonaktifkan.")


@bp.get("/orders")
@admin_required
def orders():
    return ok(order_service.list_all_orders())


@bp.get("/orders/<int:order_id>")
@admin_required
def order_detail(order_id: int):
    order = order_service.get_order(order_id)
    return ok(order.to_dict(detail=True))


@bp.patch("/orders/<int:order_id>/status")
@admin_required
def order_status(order_id: int):
    payload = OrderStatusIn.model_validate(request.get_json(silent=True) or {})
    return ok(order_service.update_status(order_id, payload.status), "Status pesanan diperbarui.")


@bp.get("/users")
@admin_required
def users():
    return ok(services.admin_service.list_users())
