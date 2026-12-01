from app.extensions import db
from app.models import Address, User
from app.utils.errors import ApiError


def register(payload):
    email = payload.email.lower().strip()
    if db.session.query(User.id).filter(User.email == email).first():
        raise ApiError(409, "EMAIL_EXISTS", "Email sudah terdaftar.")
    user = User(email=email, full_name=payload.full_name.strip(), role="customer", is_active=True)
    user.set_password(payload.password)
    db.session.add(user)
    db.session.commit()
    return user


def authenticate(email: str, password: str) -> User:
    user = User.query.filter_by(email=email.lower().strip()).first()
    if not user or not user.check_password(password):
        raise ApiError(401, "INVALID_CREDENTIALS", "Email atau password salah.")
    if not user.is_active:
        raise ApiError(403, "ACCOUNT_INACTIVE", "Akun tidak aktif.")
    return user


def update_profile(user: User, payload) -> User:
    user.full_name = payload.full_name.strip()
    db.session.commit()
    return user


def list_addresses(user: User) -> list[dict]:
    addresses = Address.query.filter_by(user_id=user.id).order_by(Address.is_default.desc(), Address.id).all()
    return [address.to_dict() for address in addresses]


def _apply_address(address: Address, payload) -> None:
    for field in (
        "label",
        "recipient_name",
        "phone",
        "province",
        "city",
        "district",
        "postal_code",
        "detail",
        "is_default",
    ):
        setattr(address, field, getattr(payload, field))
    if address.is_default:
        others = Address.query.filter(Address.user_id == address.user_id, Address.id != address.id).all()
        for other in others:
            other.is_default = False


def create_address(user: User, payload) -> dict:
    address = Address(user_id=user.id)
    _apply_address(address, payload)
    db.session.add(address)
    db.session.commit()
    return address.to_dict()


def update_address(user: User, address_id: int, payload) -> dict:
    address = Address.query.filter_by(id=address_id, user_id=user.id).first()
    if not address:
        raise ApiError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
    _apply_address(address, payload)
    db.session.commit()
    return address.to_dict()


def delete_address(user: User, address_id: int) -> None:
    address = Address.query.filter_by(id=address_id, user_id=user.id).first()
    if not address:
        raise ApiError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
    db.session.delete(address)
    db.session.commit()
