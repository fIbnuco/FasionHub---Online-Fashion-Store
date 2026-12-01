import hashlib
import hmac
import secrets
from datetime import datetime, timezone

from sqlalchemy import func, select, update

from app.extensions import db
from app.models import Address, CartItem, Order, OrderItem, Payment, Product, ProductVariant
from app.schemas import PaymentWebhookIn
from app.utils.errors import ApiError
from app.utils.money import shipping_fee

ALLOWED_TRANSITIONS = {
    "pending_payment": {"cancelled"},
    "paid": {"processing", "cancelled"},
    "processing": {"shipped", "cancelled"},
    "shipped": {"completed"},
    "completed": set(),
    "cancelled": set(),
}


def _locked_variants(variant_ids: list[int]) -> dict[int, ProductVariant]:
    stmt = select(ProductVariant).where(ProductVariant.id.in_(variant_ids))
    if db.engine.dialect.name != "sqlite":
        stmt = stmt.with_for_update()
    variants = db.session.execute(stmt).scalars().all()
    return {variant.id: variant for variant in variants}


def _address_snapshot(user, payload) -> dict:
    if payload.address_id is not None:
        address = Address.query.filter_by(id=payload.address_id, user_id=user.id).first()
        if not address:
            raise ApiError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
        return {
            "recipient_name": address.recipient_name,
            "phone": address.phone,
            "address_text": f"{address.detail}, {address.district}, {address.city}, {address.province}",
            "city": address.city,
            "postal_code": address.postal_code,
        }
    return {
        "recipient_name": payload.recipient_name,
        "phone": payload.phone,
        "address_text": payload.address_text,
        "city": payload.city,
        "postal_code": payload.postal_code,
    }


def create_order(user, payload, settings: dict) -> Order:
    cart_items = CartItem.query.filter_by(user_id=user.id).all()
    if not cart_items:
        raise ApiError(400, "EMPTY_CART", "Keranjang belanja kosong.")
    variant_ids = [item.variant_id for item in cart_items]
    if len(variant_ids) != len(set(variant_ids)):
        raise ApiError(422, "DUPLICATE_VARIANT", "Terdapat varian duplikat di keranjang.")

    snapshot = _address_snapshot(user, payload)
    variants = _locked_variants(variant_ids)
    if len(variants) != len(variant_ids):
        raise ApiError(409, "PRODUCT_UNAVAILABLE", "Sebagian produk tidak lagi tersedia.")
    product_ids = list({variant.product_id for variant in variants.values()})
    products = {
        product.id: product
        for product in db.session.execute(
            select(Product).where(Product.id.in_(product_ids)).execution_options(populate_existing=True)
        ).scalars().all()
    }

    order_lines = []
    subtotal = 0
    discount_amount = 0
    for item in cart_items:
        variant = variants[item.variant_id]
        product = products[variant.product_id]
        if not product.is_active or not variant.is_active:
            raise ApiError(409, "PRODUCT_UNAVAILABLE", f"{product.name} tidak tersedia.")
        if item.quantity > variant.stock:
            raise ApiError(
                409,
                "INSUFFICIENT_STOCK",
                f"Stok {product.name} ({variant.size}/{variant.color}) tinggal {variant.stock}.",
            )
        unit_price = variant.price_override if variant.price_override is not None else product.effective_price
        subtotal += unit_price * item.quantity
        discount_amount += (product.base_price - unit_price) * item.quantity
        order_lines.append(
            {
                "variant": variant,
                "quantity": item.quantity,
                "unit_price": unit_price,
                "product_name": product.name,
                "size": variant.size,
                "color": variant.color,
                "sku": variant.sku,
            }
        )

    fee = shipping_fee(subtotal, payload.payment_method, settings)
    total = subtotal + fee
    now = datetime.now(timezone.utc)
    order = Order(
        order_number=f"FH-{now.strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}",
        user_id=user.id,
        status="pending_payment",
        subtotal=subtotal,
        discount_amount=discount_amount,
        shipping_fee=fee,
        total_amount=total,
        currency="IDR",
        recipient_name=snapshot["recipient_name"],
        phone=snapshot["phone"],
        address_text=snapshot["address_text"],
        city=snapshot["city"],
        postal_code=snapshot["postal_code"],
        payment_method=payload.payment_method,
        notes=payload.notes,
        placed_at=now,
    )
    try:
        db.session.add(order)
        db.session.flush()
        for line in order_lines:
            db.session.add(
                OrderItem(
                    order_id=order.id,
                    variant_id=line["variant"].id,
                    product_name=line["product_name"],
                    size=line["size"],
                    color=line["color"],
                    sku=line["sku"],
                    unit_price=line["unit_price"],
                    quantity=line["quantity"],
                    line_total=line["unit_price"] * line["quantity"],
                )
            )
            result = db.session.execute(
                update(ProductVariant)
                .where(
                    ProductVariant.id == line["variant"].id,
                    ProductVariant.stock >= line["quantity"],
                )
                .values(stock=ProductVariant.stock - line["quantity"])
            )
            if result.rowcount != 1:
                raise ApiError(409, "INSUFFICIENT_STOCK", "Stok berubah saat checkout.")
        for item in cart_items:
            db.session.delete(item)
        db.session.add(
            Payment(
                order_id=order.id,
                method=payload.payment_method,
                amount=total,
                status="pending",
            )
        )
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return order


def list_for_user(user) -> list[dict]:
    orders = Order.query.filter_by(user_id=user.id).order_by(Order.placed_at.desc()).all()
    return [order.to_dict() for order in orders]


def get_for_user(user, order_number: str) -> dict:
    order = Order.query.filter_by(order_number=order_number, user_id=user.id).first()
    if not order:
        raise ApiError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    return order.to_dict(detail=True)


def list_all_orders() -> list[dict]:
    orders = Order.query.order_by(Order.placed_at.desc()).all()
    return [order.to_dict() for order in orders]


def get_order(order_id: int) -> Order:
    order = db.session.get(Order, order_id)
    if not order:
        raise ApiError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    return order


def confirm_payment(payment_id: int, admin_id: int) -> dict:
    raise ApiError(
        403,
        "MANUAL_CONFIRMATION_DISABLED",
        "Konfirmasi manual tidak dapat menandai pembayaran sebagai lunas.",
    )


def verify_payment_webhook_signature(raw_body: bytes, signature: str, secret: str) -> None:
    if not secret:
        raise ApiError(
            503,
            "PAYMENT_WEBHOOK_UNAVAILABLE",
            "Webhook pembayaran belum dikonfigurasi.",
        )
    if not signature:
        raise ApiError(401, "INVALID_SIGNATURE", "Signature webhook tidak valid.")
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    provided = signature[7:] if signature.startswith("sha256=") else signature
    if not secrets.compare_digest(expected, provided):
        raise ApiError(401, "INVALID_SIGNATURE", "Signature webhook tidak valid.")


def _payment_webhook_result(payment: Payment, order: Order, event_id: str, duplicate: bool) -> dict:
    return {
        "event_id": event_id,
        "duplicate": duplicate,
        "payment": payment.to_dict(),
        "order": order.to_dict(),
    }


def process_payment_webhook(
    payload: PaymentWebhookIn,
    raw_body: bytes,
    signature: str,
    secret: str,
) -> dict:
    verify_payment_webhook_signature(raw_body, signature, secret)
    payment = db.session.get(Payment, payload.payment_id)
    if not payment:
        raise ApiError(404, "PAYMENT_NOT_FOUND", "Pembayaran tidak ditemukan.")
    order = payment.order
    if (
        order.order_number != payload.order_number
        or payment.amount != payload.amount
        or payment.amount != order.total_amount
    ):
        raise ApiError(
            409,
            "PAYMENT_WEBHOOK_MISMATCH",
            "Data webhook tidak cocok dengan pembayaran dan pesanan.",
        )

    if payload.event == "payment.succeeded":
        if payment.status == "paid":
            if order.status in ("paid", "processing", "shipped", "completed"):
                return _payment_webhook_result(payment, order, payload.event_id, True)
            raise ApiError(409, "PAYMENT_STATE_INVALID", "Pesanan tidak dalam status lunas.")
        if payment.status != "pending" or order.status != "pending_payment":
            raise ApiError(409, "PAYMENT_STATE_INVALID", "Pembayaran tidak dalam status menunggu.")
    elif payment.status == "failed" and order.status == "pending_payment":
        return _payment_webhook_result(payment, order, payload.event_id, True)
    elif payment.status != "pending" or order.status != "pending_payment":
        raise ApiError(409, "PAYMENT_STATE_INVALID", "Pembayaran tidak dalam status menunggu.")

    try:
        if payload.event == "payment.succeeded":
            payment.status = "paid"
            payment.paid_at = datetime.now(timezone.utc)
            order.status = "paid"
        else:
            payment.status = "failed"
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return _payment_webhook_result(payment, order, payload.event_id, False)


def update_status(order_id: int, new_status: str) -> dict:
    order = get_order(order_id)
    if new_status not in ALLOWED_TRANSITIONS.get(order.status, set()):
        raise ApiError(
            422,
            "INVALID_TRANSITION",
            f"Transisi {order.status} -> {new_status} tidak diizinkan.",
        )
    try:
        if new_status == "cancelled":
            for item in order.items:
                db.session.execute(
                    update(ProductVariant)
                    .where(ProductVariant.id == item.variant_id)
                    .values(stock=ProductVariant.stock + item.quantity)
                )
            if order.payment:
                order.payment.status = "refunded" if order.payment.status == "paid" else "failed"
        order.status = new_status
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return order.to_dict(detail=True)


def overview() -> dict:
    revenue = (
        db.session.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.status.in_(("paid", "processing", "shipped", "completed")))
        .scalar()
    )
    from app.models import Product, User

    return {
        "products": Product.query.count(),
        "customers": User.query.filter_by(role="customer").count(),
        "orders": Order.query.count(),
        "revenue": int(revenue or 0),
        "low_stock_variants": ProductVariant.query.filter(ProductVariant.stock < 5).count(),
        "recent_orders": [order.to_dict() for order in Order.query.order_by(Order.placed_at.desc()).limit(5).all()],
    }
