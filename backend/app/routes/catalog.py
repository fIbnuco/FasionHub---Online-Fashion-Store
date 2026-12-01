from flask import Blueprint, request

from app import services
from app.schemas import ProductQuery
from app.utils.responses import ok, paginated

bp = Blueprint("catalog", __name__, url_prefix="/api")


@bp.get("/categories")
def categories():
    return ok(services.catalog.list_categories())


@bp.get("/products")
def products():
    params = {key: value for key, value in request.args.to_dict(flat=True).items() if value != ""}
    query = ProductQuery.model_validate(params)
    items, total = services.catalog.list_products(query)
    return paginated(items, total, query.page, query.per_page)


@bp.get("/products/<slug>")
def product_detail(slug: str):
    return ok(services.catalog.get_product(slug))
