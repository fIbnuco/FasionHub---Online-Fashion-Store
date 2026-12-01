from . import admin_service, auth_service, cart_service, catalog_service, order_service

auth = auth_service
cart = cart_service
catalog = catalog_service
order = order_service

__all__ = [
    "admin_service",
    "auth",
    "auth_service",
    "cart",
    "cart_service",
    "catalog",
    "catalog_service",
    "order",
    "order_service",
]
