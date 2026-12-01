from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import CartItem, ProductVariant
from app.utils.errors import ApiError


def get_cart(user) -> list[dict]:
    items = CartItem.query.filter_by(user_id=user.id).order_by(CartItem.created_at).all()
    return [item.to_dict() for item in items]


def _variant_or_404(variant_id: int) -> ProductVariant:
    variant = db.session.get(ProductVariant, variant_id)
    if not variant or not variant.is_active or not variant.product.is_active:
        raise ApiError(404, "VARIANT_NOT_FOUND", "Varian produk tidak tersedia.")
    return variant


def _sync_cart_once(user, items: list) -> list[dict]:
    prepared: dict[int, int] = {}
    for line in items:
        variant = _variant_or_404(line.variant_id)
        if line.variant_id in prepared:
            raise ApiError(422, "DUPLICATE_VARIANT", "Varian duplikat dalam keranjang.")
        if line.quantity > variant.stock:
            raise ApiError(
                409,
                "INSUFFICIENT_STOCK",
                f"Stok {variant.product.name} ({variant.size}/{variant.color}) hanya {variant.stock}.",
                {
                    "variant_id": variant.id,
                    "requested_quantity": line.quantity,
                    "available_stock": variant.stock,
                },
            )
        prepared[line.variant_id] = line.quantity

    existing = {item.variant_id: item for item in CartItem.query.filter_by(user_id=user.id).all()}
    for variant_id, item in existing.items():
        if variant_id not in prepared:
            db.session.delete(item)
    for variant_id, quantity in prepared.items():
        item = existing.get(variant_id)
        if item is None:
            item = CartItem.query.filter_by(user_id=user.id, variant_id=variant_id).first()
        if item is None:
            db.session.add(CartItem(user_id=user.id, variant_id=variant_id, quantity=quantity))
        else:
            item.quantity = quantity
    db.session.commit()
    return get_cart(user)


def sync_cart(user, items: list) -> list[dict]:
    for attempt in range(3):
        try:
            return _sync_cart_once(user, items)
        except IntegrityError:
            db.session.rollback()
            if attempt < 2:
                continue
            raise ApiError(
                409,
                "CART_SYNC_CONFLICT",
                "Keranjang berubah bersamaan. Silakan coba lagi.",
            )


def set_quantity(user, item_id: int, quantity: int) -> dict:
    item = CartItem.query.filter_by(id=item_id, user_id=user.id).first()
    if not item:
        raise ApiError(404, "CART_ITEM_NOT_FOUND", "Item keranjang tidak ditemukan.")
    if quantity > item.variant.stock:
        raise ApiError(409, "INSUFFICIENT_STOCK", "Jumlah melebihi stok yang tersedia.")
    item.quantity = quantity
    db.session.commit()
    return item.to_dict()


def remove_item(user, item_id: int) -> None:
    item = CartItem.query.filter_by(id=item_id, user_id=user.id).first()
    if not item:
        raise ApiError(404, "CART_ITEM_NOT_FOUND", "Item keranjang tidak ditemukan.")
    db.session.delete(item)
    db.session.commit()
