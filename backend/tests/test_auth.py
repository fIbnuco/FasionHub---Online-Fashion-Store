from app.extensions import db
from app.models import User
from tests.conftest import login, make_admin, register


def test_register_login_me_logout(client, headers):
    response = register(client, headers)
    assert response.status_code == 201
    assert response.get_json()["data"]["role"] == "customer"

    assert client.get("/api/auth/me").get_json()["data"]["user"]["email"] == "buyer@example.com"

    client.post("/api/auth/logout", headers=headers)
    assert client.get("/api/auth/me").get_json()["data"]["user"] is None

    assert login(client, headers).status_code == 200
    assert login(client, headers, password="salah").status_code == 401
    assert register(client, headers).status_code == 409


def test_password_is_hashed(app, client, headers):
    register(client, headers)
    with app.app_context():
        user = User.query.filter_by(email="buyer@example.com").first()
        assert user.password_hash != "Password123!"
        assert user.check_password("Password123!")


def test_admin_access_control(client, headers, app):
    register(client, headers)
    assert client.get("/api/admin/overview").status_code == 403

    client.post("/api/auth/logout", headers=headers)
    make_admin(app)
    assert login(client, headers, email="admin@example.com").status_code == 200
    response = client.get("/api/admin/overview")
    assert response.status_code == 200
    assert response.get_json()["data"]["products"] == 0


def test_csrf_required(client, app):
    response = client.post(
        "/api/auth/register",
        json={"email": "x@example.com", "password": "Password123!", "full_name": "X Uji"},
    )
    assert response.status_code == 403
    assert response.get_json()["error"]["code"] == "CSRF_INVALID"
