from __future__ import annotations

from sqlalchemy import CheckConstraint, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class CartItem(TimestampMixin, Base):
    __tablename__ = "cart_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    variant_id: Mapped[int] = mapped_column(
        ForeignKey("product_variants.id", ondelete="CASCADE"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "variant_id", name="uq_cart_user_variant"),
        CheckConstraint("quantity > 0", name="ck_cart_quantity"),
    )

    user: Mapped[User] = relationship(back_populates="cart_items")
    variant: Mapped[ProductVariant] = relationship()

    def to_dict(self) -> dict:
        product = self.variant.product
        image = next(iter(sorted(product.images, key=lambda i: i.sort_order)), None)
        unit_price = self.variant.price()
        return {
            "id": self.id,
            "variant_id": self.variant_id,
            "product_id": product.id,
            "product_slug": product.slug,
            "product_name": product.name,
            "image_url": image.url if image else None,
            "size": self.variant.size,
            "color": self.variant.color,
            "color_hex": self.variant.color_hex,
            "sku": self.variant.sku,
            "unit_price": unit_price,
            "line_total": unit_price * self.quantity,
            "available_stock": self.variant.stock,
            "quantity": self.quantity,
        }
