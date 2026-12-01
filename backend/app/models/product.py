from __future__ import annotations

from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Product(TimestampMixin, Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    category_id: Mapped[int] = mapped_column(
        ForeignKey("categories.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    slug: Mapped[str] = mapped_column(String(200), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    material: Mapped[str | None] = mapped_column(String(120))
    care_instructions: Mapped[str | None] = mapped_column(String(255))
    gender: Mapped[str] = mapped_column(String(10), nullable=False)
    base_price: Mapped[int] = mapped_column(Integer, nullable=False)
    discount_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    __table_args__ = (
        CheckConstraint("base_price >= 0", name="ck_products_price"),
        CheckConstraint("discount_percent BETWEEN 0 AND 100", name="ck_products_discount"),
        CheckConstraint("gender IN ('men', 'women', 'unisex')", name="ck_products_gender"),
        Index("ix_products_category_active", "category_id", "is_active"),
        Index("ix_products_featured_active", "is_featured", "is_active"),
    )

    category: Mapped[Category] = relationship(back_populates="products")
    variants: Mapped[list[ProductVariant]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )
    images: Mapped[list[ProductImage]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )

    @property
    def effective_price(self) -> int:
        if self.discount_percent:
            return round(self.base_price * (100 - self.discount_percent) / 100)
        return self.base_price

    def to_dict(self, detail: bool = False, related: list[dict] | None = None) -> dict:
        data = {
            "id": self.id,
            "name": self.name,
            "slug": self.slug,
            "description": self.description,
            "material": self.material,
            "care_instructions": self.care_instructions,
            "gender": self.gender,
            "base_price": self.base_price,
            "discount_percent": self.discount_percent,
            "price": self.effective_price,
            "is_featured": self.is_featured,
            "is_active": self.is_active,
            "category": self.category.to_dict() if self.category else None,
            "images": [image.to_dict() for image in sorted(self.images, key=lambda i: i.sort_order)],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if detail:
            data["variants"] = [variant.to_dict() for variant in self.variants if variant.is_active]
            data["related"] = related or []
        return data


class ProductVariant(TimestampMixin, Base):
    __tablename__ = "product_variants"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sku: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    size: Mapped[str] = mapped_column(String(10), nullable=False)
    color: Mapped[str] = mapped_column(String(40), nullable=False)
    color_hex: Mapped[str] = mapped_column(String(7), default="#000000", nullable=False)
    stock: Mapped[int] = mapped_column(Integer, nullable=False)
    price_override: Mapped[int | None] = mapped_column(Integer)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    __table_args__ = (
        UniqueConstraint("product_id", "size", "color", name="uq_variant_product_size_color"),
        CheckConstraint("stock >= 0", name="ck_variant_stock"),
        CheckConstraint("price_override IS NULL OR price_override >= 0", name="ck_variant_price"),
    )

    product: Mapped[Product] = relationship(back_populates="variants")

    def price(self) -> int:
        if self.price_override is not None:
            return self.price_override
        return self.product.effective_price

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "product_id": self.product_id,
            "sku": self.sku,
            "size": self.size,
            "color": self.color,
            "color_hex": self.color_hex,
            "stock": self.stock,
            "price_override": self.price_override,
            "price": self.price(),
            "is_active": self.is_active,
        }


class ProductImage(TimestampMixin, Base):
    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    alt_text: Mapped[str | None] = mapped_column(String(180))
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    product: Mapped[Product] = relationship(back_populates="images")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "url": self.url,
            "alt_text": self.alt_text,
            "sort_order": self.sort_order,
        }
