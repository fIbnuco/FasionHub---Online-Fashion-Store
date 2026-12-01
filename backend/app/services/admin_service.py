from sqlalchemy import func

from app.extensions import db
from app.models import Category, Product, ProductImage, ProductVariant, User
from app.utils.errors import ApiError
from app.utils.slug import unique_slug


def _category_or_404(category_id: int) -> Category:
    category = db.session.get(Category, category_id)
    if not category:
        raise ApiError(404, "CATEGORY_NOT_FOUND", "Kategori tidak ditemukan.")
    return category


def _product_or_404(product_id: int) -> Product:
    product = db.session.get(Product, product_id)
    if not product:
        raise ApiError(404, "PRODUCT_NOT_FOUND", "Produk tidak ditemukan.")
    return product


def create_category(payload) -> dict:
    if Category.query.filter_by(name=payload.name.strip()).first():
        raise ApiError(409, "CATEGORY_EXISTS", "Nama kategori sudah digunakan.")
    category = Category(
        name=payload.name.strip(),
        slug=unique_slug(Category, payload.name),
        description=payload.description,
        image_url=payload.image_url,
        is_active=payload.is_active,
    )
    db.session.add(category)
    db.session.commit()
    return category.to_dict()


def update_category(category_id: int, payload) -> dict:
    category = _category_or_404(category_id)
    duplicate = Category.query.filter(Category.name == payload.name.strip(), Category.id != category_id).first()
    if duplicate:
        raise ApiError(409, "CATEGORY_EXISTS", "Nama kategori sudah digunakan.")
    category.name = payload.name.strip()
    category.slug = unique_slug(Category, payload.name, exclude_id=category_id)
    category.description = payload.description
    category.image_url = payload.image_url
    category.is_active = payload.is_active
    db.session.commit()
    return category.to_dict()


def delete_category(category_id: int) -> None:
    category = _category_or_404(category_id)
    category.is_active = False
    db.session.commit()


def _variant_values(item) -> dict:
    return {
        "id": getattr(item, "id", None),
        "sku": item.sku.strip().upper(),
        "size": item.size.strip().upper(),
        "color": item.color.strip(),
        "color_hex": item.color_hex,
        "stock": item.stock,
        "price_override": item.price_override,
        "is_active": item.is_active,
    }


def _variant_conflict(values: dict, product_id: int | None, *, check_combo: bool, exclude_id: int | None) -> None:
    sku_query = ProductVariant.query.filter(ProductVariant.sku == values["sku"])
    if exclude_id is not None:
        sku_query = sku_query.filter(ProductVariant.id != exclude_id)
    if sku_query.first():
        raise ApiError(409, "VARIANT_SKU_EXISTS", "SKU varian sudah digunakan.")

    if not check_combo or product_id is None:
        return
    combo_query = ProductVariant.query.filter(
        ProductVariant.product_id == product_id,
        ProductVariant.size == values["size"],
        func.lower(ProductVariant.color) == values["color"].casefold(),
    )
    if exclude_id is not None:
        combo_query = combo_query.filter(ProductVariant.id != exclude_id)
    if combo_query.first():
        raise ApiError(409, "VARIANT_EXISTS", "Kombinasi ukuran dan warna sudah digunakan.")


def _validate_variant_batch(values_list: list[dict], product_id: int | None, *, check_combo: bool) -> None:
    seen_skus: set[str] = set()
    seen_combos: set[tuple[str, str]] = set()
    seen_ids: set[int] = set()

    for values in values_list:
        variant_id = values["id"]
        if variant_id is not None:
            variant = db.session.get(ProductVariant, variant_id)
            if not variant or (check_combo and variant.product_id != product_id):
                raise ApiError(404, "VARIANT_NOT_FOUND", "Varian tidak ditemukan pada produk ini.")
            if variant_id in seen_ids:
                raise ApiError(409, "VARIANT_DUPLICATE", "Varian yang sama dikirim lebih dari sekali.")
            seen_ids.add(variant_id)

        combo = (values["size"], values["color"].casefold())
        if values["sku"] in seen_skus:
            raise ApiError(409, "VARIANT_SKU_EXISTS", "SKU varian duplikat dalam payload.")
        if combo in seen_combos:
            raise ApiError(409, "VARIANT_EXISTS", "Kombinasi ukuran dan warna duplikat dalam payload.")
        seen_skus.add(values["sku"])
        seen_combos.add(combo)
        _variant_conflict(
            values,
            product_id,
            check_combo=check_combo,
            exclude_id=variant_id,
        )


def _apply_variant_batch(product: Product, values_list: list[dict]) -> None:
    for values in values_list:
        variant_id = values["id"]
        if variant_id is None:
            db.session.add(
                ProductVariant(
                    product_id=product.id,
                    sku=values["sku"],
                    size=values["size"],
                    color=values["color"],
                    color_hex=values["color_hex"],
                    stock=values["stock"],
                    price_override=values["price_override"],
                    is_active=values["is_active"],
                )
            )
            continue

        variant = db.session.get(ProductVariant, variant_id)
        variant.sku = values["sku"]
        variant.size = values["size"]
        variant.color = values["color"]
        variant.color_hex = values["color_hex"]
        variant.stock = values["stock"]
        variant.price_override = values["price_override"]
        variant.is_active = values["is_active"]


def _sync_variants(product: Product, variants: list, *, check_combo: bool = True, ignore_ids: bool = False) -> None:
    values_list = [_variant_values(item) for item in variants]
    if ignore_ids:
        for values in values_list:
            values["id"] = None
    _validate_variant_batch(values_list, product.id, check_combo=check_combo)
    _apply_variant_batch(product, values_list)


def _sync_images(product: Product, images: list[str]) -> None:
    existing = {image.url: image for image in product.images}
    used: set[str] = set()
    for index, url in enumerate(images):
        if url in used:
            continue
        used.add(url)
        image = existing.get(url)
        if image is None:
            image = ProductImage(product_id=product.id, url=url)
            db.session.add(image)
        image.alt_text = f"{product.name} - tampilan {index + 1}"
        image.sort_order = index


def create_product(payload) -> dict:
    _category_or_404(payload.category_id)
    product = Product(
        category_id=payload.category_id,
        name=payload.name.strip(),
        slug=unique_slug(Product, payload.name),
        description=payload.description,
        material=payload.material,
        care_instructions=payload.care_instructions,
        gender=payload.gender,
        base_price=payload.base_price,
        discount_percent=payload.discount_percent,
        is_featured=payload.is_featured,
        is_active=payload.is_active,
    )
    db.session.add(product)
    db.session.flush()
    _sync_variants(product, payload.variants, check_combo=False, ignore_ids=True)
    _sync_images(product, payload.images)
    db.session.commit()
    return product.to_dict(detail=True)


def update_product(product_id: int, payload) -> dict:
    product = _product_or_404(product_id)
    _category_or_404(payload.category_id)
    product.category_id = payload.category_id
    product.name = payload.name.strip()
    product.slug = unique_slug(Product, payload.name, exclude_id=product_id)
    product.description = payload.description
    product.material = payload.material
    product.care_instructions = payload.care_instructions
    product.gender = payload.gender
    product.base_price = payload.base_price
    product.discount_percent = payload.discount_percent
    product.is_featured = payload.is_featured
    product.is_active = payload.is_active
    _sync_variants(product, payload.variants)
    _sync_images(product, payload.images)
    db.session.commit()
    return product.to_dict(detail=True)


def delete_product(product_id: int) -> None:
    product = _product_or_404(product_id)
    product.is_active = False
    for variant in product.variants:
        variant.is_active = False
    db.session.commit()


def list_products() -> list[dict]:
    products = Product.query.order_by(Product.created_at.desc()).all()
    return [product.to_dict(detail=True) for product in products]


def list_categories() -> list[dict]:
    return [category.to_dict(with_count=True) for category in Category.query.order_by(Category.name).all()]


def create_variant(product_id: int, payload) -> dict:
    product = _product_or_404(product_id)
    values = _variant_values(payload)
    values["id"] = None
    _validate_variant_batch([values], product.id, check_combo=True)
    variant = ProductVariant(
        product_id=product.id,
        sku=values["sku"],
        size=values["size"],
        color=values["color"],
        color_hex=values["color_hex"],
        stock=values["stock"],
        price_override=values["price_override"],
        is_active=values["is_active"],
    )
    db.session.add(variant)
    db.session.commit()
    return variant.to_dict()


def update_variant(variant_id: int, payload) -> dict:
    variant = db.session.get(ProductVariant, variant_id)
    if not variant:
        raise ApiError(404, "VARIANT_NOT_FOUND", "Varian tidak ditemukan.")
    if payload.stock is not None:
        variant.stock = payload.stock
    if payload.price_override is not None:
        variant.price_override = payload.price_override
    if payload.is_active is not None:
        variant.is_active = payload.is_active
    db.session.commit()
    return variant.to_dict()


def list_users() -> list[dict]:
    users = User.query.order_by(User.created_at.desc()).all()
    return [user.to_dict() for user in users]
