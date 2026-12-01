from tests.conftest import login, make_admin

CATEGORY = {"name": "Jaket", "description": "Outerwear pilihan", "image_url": None, "is_active": True}

PRODUCT = {
    "category_id": 1,
    "name": "Jaket Denim Pria",
    "description": "Jaket denim potongan boxy dengan lima saku dan kancing logam.",
    "material": "100% Cotton Denim",
    "care_instructions": "Cuci mesin 30°C.",
    "gender": "men",
    "base_price": 450000,
    "discount_percent": 10,
    "is_featured": True,
    "is_active": True,
    "images": ["https://images.unsplash.com/photo-1551028719-00167b16eac5"],
    "variants": [
        {
            "sku": "FH-JKT-HIT-M",
            "size": "M",
            "color": "Hitam",
            "color_hex": "#111111",
            "stock": 5,
            "price_override": None,
            "is_active": True,
        }
    ],
}


def test_admin_crud_product_category_stock(client, headers, app):
    make_admin(app)
    assert login(client, headers, email="admin@example.com").status_code == 200

    category = client.post("/api/admin/categories", json=CATEGORY, headers=headers)
    assert category.status_code == 201
    assert category.get_json()["data"]["slug"] == "jaket"

    product = client.post("/api/admin/products", json=PRODUCT, headers=headers)
    assert product.status_code == 201, product.get_json()
    created = product.get_json()["data"]
    assert len(created["variants"]) == 1
    assert len(created["images"]) == 1

    public = client.get("/api/products?category=jaket").get_json()
    assert public["meta"]["total"] == 1

    variant_id = created["variants"][0]["id"]
    stock = client.patch(
        f"/api/admin/variants/{variant_id}",
        json={"stock": 0, "is_active": False},
        headers=headers,
    )
    assert stock.status_code == 200
    assert stock.get_json()["data"]["stock"] == 0
    detail = client.get(f"/api/products/{created['slug']}").get_json()["data"]
    assert detail["variants"] == []

    deleted = client.delete(f"/api/admin/products/{created['id']}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/products/{created['slug']}").status_code == 404


def test_admin_endpoints_require_admin_role(client, headers):
    from tests.conftest import register

    register(client, headers)
    assert client.get("/api/admin/products").status_code == 403
    assert client.post("/api/admin/categories", json=CATEGORY, headers=headers).status_code == 403
