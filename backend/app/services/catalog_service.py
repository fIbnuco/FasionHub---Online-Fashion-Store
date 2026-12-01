from sqlalchemy import and_, func, or_, select

from app.extensions import db
from app.models import Category, Product, ProductVariant
from app.utils.errors import ApiError


def _price_expression():
    return Product.base_price * (100 - Product.discount_percent) / 100.0


def list_products(query) -> tuple[list[dict], int]:
    stmt = select(Product).join(Category).where(Product.is_active.is_(True), Category.is_active.is_(True))

    if query.search:
        pattern = f"%{query.search}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(pattern),
                Product.description.ilike(pattern),
                Category.name.ilike(pattern),
            )
        )
    if query.category:
        stmt = stmt.where(Category.slug == query.category)
    if query.gender:
        stmt = stmt.where(Product.gender == query.gender)
    if query.size:
        stmt = stmt.where(
            Product.variants.any(and_(ProductVariant.size == query.size, ProductVariant.is_active.is_(True)))
        )
    if query.color:
        stmt = stmt.where(
            Product.variants.any(
                and_(
                    ProductVariant.color.ilike(f"%{query.color}%"),
                    ProductVariant.is_active.is_(True),
                )
            )
        )
    if query.min_price is not None:
        stmt = stmt.where(_price_expression() >= query.min_price)
    if query.max_price is not None:
        stmt = stmt.where(_price_expression() <= query.max_price)

    sort_map = {
        "newest": Product.created_at.desc(),
        "price_asc": _price_expression().asc(),
        "price_desc": _price_expression().desc(),
        "popular": (Product.is_featured.desc(), Product.created_at.desc()),
    }
    order_by = sort_map[query.sort]
    if isinstance(order_by, tuple):
        stmt = stmt.order_by(*order_by)
    else:
        stmt = stmt.order_by(order_by)

    total = db.session.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.session.scalars(stmt.offset((query.page - 1) * query.per_page).limit(query.per_page)).all()
    return [product.to_dict() for product in rows], total


def get_product(slug: str) -> dict:
    product = Product.query.filter_by(slug=slug, is_active=True).first()
    if not product:
        raise ApiError(404, "PRODUCT_NOT_FOUND", "Produk tidak ditemukan.")
    related = (
        Product.query.filter(
            Product.category_id == product.category_id,
            Product.id != product.id,
            Product.is_active.is_(True),
        )
        .order_by(Product.created_at.desc())
        .limit(4)
        .all()
    )
    return product.to_dict(detail=True, related=[item.to_dict() for item in related])


def list_categories() -> list[dict]:
    categories = Category.query.filter_by(is_active=True).order_by(Category.name).all()
    return [category.to_dict(with_count=True) for category in categories]
