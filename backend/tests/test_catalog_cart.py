from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import CartItem
from tests.conftest import catalog, register


def test_product_list_detail_search_filter_and_sort(client, app, catalog):
    response = client.get("/api/products")
    assert response.status_code == 200
    body = response.get_json()
    assert body["meta"]["total"] == 1
    assert body["data"][0]["price"] == 90000

    assert client.get("/api/products?search=cotton").get_json()["data"][0]["slug"] == "kaos-cotton-combed"
    assert client.get("/api/products?search=jaket").get_json()["data"] == []
    assert len(client.get("/api/products?size=L").get_json()["data"]) == 1
    assert len(client.get("/api/products?size=XXL").get_json()["data"]) == 0
    assert len(client.get("/api/products?min_price=95000").get_json()["data"]) == 0
    assert len(client.get("/api/products?gender=men&sort=price_desc").get_json()["data"]) == 1

    detail = client.get("/api/products/kaos-cotton-combed").get_json()["data"]
    assert len(detail["variants"]) == 4
    assert detail["variants"][0]["stock"] == 3
    assert detail["related"] == []


def test_invalid_query_returns_422(client):
    response = client.get("/api/products?min_price=abc")
    assert response.status_code == 422
    assert response.get_json()["error"]["code"] == "VALIDATION_ERROR"


def test_cart_sync_set_quantity_and_remove(client, headers, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id

    too_many = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 10}]}, headers=headers
    )
    assert too_many.status_code == 409
    assert too_many.get_json()["error"]["code"] == "INSUFFICIENT_STOCK"
    assert too_many.get_json()["error"]["details"] == {
        "variant_id": variant_id,
        "requested_quantity": 10,
        "available_stock": 3,
    }

    response = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers
    )
    assert response.status_code == 200
    cart = response.get_json()["data"]
    assert cart[0]["line_total"] == 180000

    item_id = cart[0]["id"]
    updated = client.patch(
        f"/api/cart/items/{item_id}", json={"quantity": 1}, headers=headers
    )
    assert updated.get_json()["data"]["quantity"] == 1

    assert client.delete(f"/api/cart/items/{item_id}", headers=headers).status_code == 200
    assert client.get("/api/cart").get_json()["data"] == []


def test_cart_sync_reports_stock_drop_without_deleting_item(client, headers, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id

    initial = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 3}]}, headers=headers
    )
    assert initial.status_code == 200
    item_id = initial.get_json()["data"][0]["id"]

    catalog["variants"][0].stock = 1
    db.session.commit()

    stale = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 3}]}, headers=headers
    )
    assert stale.status_code == 409
    assert stale.get_json()["error"]["details"] == {
        "variant_id": variant_id,
        "requested_quantity": 3,
        "available_stock": 1,
    }
    assert client.get("/api/cart").get_json()["data"][0]["id"] == item_id

    adjusted = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 1}]}, headers=headers
    )
    assert adjusted.status_code == 200
    assert adjusted.get_json()["data"][0]["quantity"] == 1


def test_cart_sync_updates_existing_item_without_duplicate(client, headers, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id

    first = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 1}]}, headers=headers
    )
    assert first.status_code == 200
    item_id = first.get_json()["data"][0]["id"]

    second = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers
    )
    assert second.status_code == 200
    cart = second.get_json()["data"]
    assert len(cart) == 1
    assert cart[0]["id"] == item_id
    assert cart[0]["quantity"] == 2
    assert CartItem.query.count() == 1


def test_cart_sync_inserts_new_variant(client, headers, catalog):
    register(client, headers)
    variant_id = catalog["variants"][1].id

    response = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers
    )
    assert response.status_code == 200
    cart = response.get_json()["data"]
    assert len(cart) == 1
    assert cart[0]["variant_id"] == variant_id
    assert cart[0]["quantity"] == 2
    assert CartItem.query.count() == 1


def test_cart_sync_keeps_stock_validation(client, headers, catalog):
    register(client, headers)
    variant_id = catalog["variants"][0].id

    response = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 4}]}, headers=headers
    )
    assert response.status_code == 409
    assert response.get_json()["error"]["code"] == "INSUFFICIENT_STOCK"
    assert CartItem.query.count() == 0


def test_cart_sync_retries_concurrent_insert_conflict(client, headers, catalog, monkeypatch):
    register(client, headers)
    variant_id = catalog["variants"][0].id
    session = db.session()
    original_commit = session.commit
    commits = []

    def commit_once_then_real():
        commits.append(1)
        if len(commits) == 1:
            raise IntegrityError(
                "INSERT INTO cart_items",
                {"user_id": 2, "variant_id": variant_id},
                Exception("UNIQUE constraint failed: cart_items.user_id, cart_items.variant_id"),
            )
        return original_commit()

    monkeypatch.setattr(session, "commit", commit_once_then_real)

    response = client.post(
        "/api/cart/sync", json={"items": [{"variant_id": variant_id, "quantity": 2}]}, headers=headers
    )
    assert response.status_code == 200
    assert len(commits) == 2
    cart = response.get_json()["data"]
    assert len(cart) == 1
    assert cart[0]["quantity"] == 2
    assert CartItem.query.count() == 1
