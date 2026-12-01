from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ProductQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=12, ge=1, le=48)
    search: str | None = Field(default=None, max_length=100)
    category: str | None = Field(default=None, max_length=120)
    gender: Literal["men", "women", "unisex"] | None = None
    size: str | None = Field(default=None, max_length=10)
    color: str | None = Field(default=None, max_length=40)
    min_price: int | None = Field(default=None, ge=0)
    max_price: int | None = Field(default=None, ge=0)
    sort: Literal["newest", "price_asc", "price_desc", "popular"] = "newest"

    @model_validator(mode="after")
    def validate_price_range(self):
        if self.min_price is not None and self.max_price is not None:
            if self.min_price > self.max_price:
                raise ValueError("min_price tidak boleh lebih besar dari max_price")
        return self


class VariantIn(BaseModel):
    id: int | None = Field(default=None, gt=0)
    sku: str = Field(min_length=2, max_length=80)
    size: str = Field(min_length=1, max_length=10)
    color: str = Field(min_length=1, max_length=40)
    color_hex: str = Field(default="#000000", pattern=r"^#[0-9A-Fa-f]{6}$")
    stock: int = Field(default=0, ge=0)
    price_override: int | None = Field(default=None, ge=0)
    is_active: bool = True


class ProductIn(BaseModel):
    category_id: int = Field(gt=0)
    name: str = Field(min_length=2, max_length=180)
    description: str = Field(min_length=10, max_length=4000)
    material: str | None = Field(default=None, max_length=120)
    care_instructions: str | None = Field(default=None, max_length=255)
    gender: Literal["men", "women", "unisex"]
    base_price: int = Field(ge=0)
    discount_percent: int = Field(default=0, ge=0, le=100)
    is_featured: bool = False
    is_active: bool = True
    images: list[str] = Field(default_factory=list, max_length=8)
    variants: list[VariantIn] = Field(default_factory=list, max_length=40)


class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=1000)
    image_url: str | None = Field(default=None, max_length=500)
    is_active: bool = True


class VariantStockIn(BaseModel):
    stock: int | None = Field(default=None, ge=0)
    price_override: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
