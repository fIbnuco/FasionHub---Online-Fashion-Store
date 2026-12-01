import os

from sqlalchemy import inspect

from app import config as app_config
from app import create_app
from app.extensions import db
from app.models import Category, Product, ProductImage, ProductVariant, User
from app.utils.slug import unique_slug

CATEGORIES = [
    ("Kaos", "Kaos casual dan premium untuk pria dan wanita.", "photo-1521572163474-6864f9cf17ab"),
    ("Kemeja", "Kemeja formal dan casual dengan bahan pilihan.", "photo-1596755094514-f87e34085b2c"),
    ("Celana", "Celana jeans, chino, dan trouser yang nyaman.", "photo-1541099649105-f69ad21f3246"),
    ("Jaket", "Jaket denim, bomber, dan outerwear pilihan.", "photo-1551028719-00167b16eac5"),
    ("Gaun", "Gaun wanita untuk berbagai acara.", "photo-1515372039744-b8f02a3ae446"),
    ("Hoodie", "Hoodie hangat dengan potongan modern.", "photo-1556821840-3a63f95609a7"),
]

PRODUCTS = [
    ("Kaos Cotton Combed Pria", "Kaos", "men", 129000, 10, "Kaos katun combed 30s dengan potongan regular fit, jahitan rantai, dan sablon minimalis. Nyaman dipakai sehari-hari.", "100% Cotton Combed 30s", "Cuci mesin 30°C, jangan gunakan pemutih."),
    ("Kaos Polo Premium Pria", "Kaos", "men", 189000, 0, "Kaos polo berbahan pique premium dengan kancing kayu dan detail leher yang rapi. Cocok untuk tampilan smart casual.", "Cotton Pique 220gsm", "Cuci tangan disarankan, setrika suhu rendah."),
    ("Kemeja Flannel Pria", "Kemeja", "men", 249000, 15, "Kemeja flannel motif kotak dengan potongan relaxed fit. Cocok untuk layered look di musim hujan.", "100% Cotton Flannel", "Cuci mesin 30°C dengan warna sejenis."),
    ("Kemeja Linen Wanita", "Kemeja", "women", 279000, 0, "Kemeja linen ringan dengan potongan oversized dan detail kerah klasik. Ideal untuk musim panas.", "55% Linen, 45% Cotton", "Cuci tangan, jemur di tempat teduh."),
    ("Celana Chino Pria Slim Fit", "Celana", "men", 299000, 20, "Celana chino slim fit dengan bahan twill yang kuat dan elastis. Tersedia dalam tiga warna netral.", "98% Cotton, 2% Elastane", "Cuci mesin 30°C, jangan pengering panas."),
    ("Celana Jeans Skinny Wanita", "Celana", "women", 329000, 0, "Jeans skinny dengan stretch tinggi, pinggang high rise, dan warna biru klasik yang mudah dipadukan.", "Cotton Denim dengan Elastane", "Cuci dalam air dingin dan balik saat mencuci."),
    ("Jaket Denim Unisex", "Jaket", "unisex", 459000, 10, "Jaket denim potongan boxy dengan lima saku dan kancing logam. Cocok untuk pria maupun wanita.", "100% Cotton Denim 12oz", "Cuci mesin 30°C, hindari pemutih."),
    ("Jaket Bomber Pria", "Jaket", "men", 399000, 0, "Jaket bomber ringan dengan ritsler halus, manset elastis, dan lapisan dalam yang nyaman.", "Polyester ringan", "Cuci tangan atau dry clean."),
    ("Dress Midi Floral Wanita", "Gaun", "women", 349000, 15, "Dress midi motif floral dengan lengan balon dan pinggang yang membentuk siluet. Cocok untuk acara semi formal.", "Rayon prints", "Cuci tangan air dingin, jemur di teduh."),
    ("Dress Satin Wanita", "Gaun", "women", 419000, 0, "Dress satin berkilau dengan potongan slip yang elegan. Cocok untuk dinner dan acara khusus.", "Polyester Satin", "Dry clean disarankan."),
    ("Hoodie Oversized Unisex", "Hoodie", "unisex", 289000, 10, "Hoodie oversized dengan fleece tebal, kantong depan, dan tali serut yang adjustable.", "Cotton Fleece 320gsm", "Cuci mesin 30°C, jangan gunakan pemutih."),
    ("Hoodie Wanita Pastel", "Hoodie", "women", 269000, 0, "Hoodie wanita warna pastel dengan potongan crop dan bahan fleece lembut. Tampil manis dan nyaman.", "Cotton Blend Fleece", "Cuci mesin 30°C dengan warna sejenis."),
]

IMAGE_IDS = [
    ("photo-1521572163474-6864f9cf17ab", "photo-1503342217505-b0a15ec3261c"),
    ("photo-1586790170083-2f9ceadc732d", "photo-1503341455253-b2e723bb3dbb"),
    ("photo-1596755094514-f87e34085b2c", "photo-1602810318383-e386cc2a3ccf"),
    ("photo-1598033129183-c4f50c736f10", "photo-1564257577-7c91f5bfd247"),
    ("photo-1541099649105-f69ad21f3246", "photo-1542272604-787c3835535d"),
    ("photo-1541099649105-f69ad21f3246", "photo-1582418702059-97ebafb35d09"),
    ("photo-1551028719-00167b16eac5", "photo-1591047139829-d91aecb6caea"),
    ("photo-1551537482-f2075a1d41f2", "photo-1523398002811-999ca8dec234"),
    ("photo-1515372039744-b8f02a3ae446", "photo-1539008835659-9e8e9680c956"),
    ("photo-1595777457583-95e059d581b8", "photo-1566174053879-31528523f8ae"),
    ("photo-1556821840-3a63f95609a7", "photo-1578681994506-b8f463449011"),
    ("photo-1512436991641-6745cdb1723f", "photo-1525507119028-ed4c62960a3"),
]

REQUIRED_TABLES = {"users", "categories", "products", "product_variants", "product_images"}


def _image_url(photo_id: str) -> str:
    return f"https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=900&q=80"


def _seed_config() -> tuple[str, str, str]:
    app_config.load_environment()
    config_key = app_config.resolve_config_name()
    if config_key == "production":
        raise RuntimeError("Seeder tidak boleh dijalankan pada FLASK_ENV=production.")
    admin_email = (os.getenv("ADMIN_EMAIL") or "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD") or ""
    if not admin_email or not admin_password:
        raise RuntimeError(
            "ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi di .env sebelum menjalankan seed.py."
        )
    return config_key, admin_email, admin_password


def _ensure_schema() -> None:
    existing = set(inspect(db.engine).get_table_names())
    missing = sorted(REQUIRED_TABLES - existing)
    if missing:
        raise RuntimeError(
            "Skema database belum tersedia. Jalankan 'flask db upgrade' sebelum seed.py."
        )


def _ensure_admin(email: str, password: str) -> None:
    if User.query.filter_by(email=email).first():
        return
    admin = User(
        email=email,
        full_name="Administrator FashionHub",
        role="admin",
        is_active=True,
    )
    admin.set_password(password)
    db.session.add(admin)


def _ensure_categories() -> dict[str, int]:
    category_map: dict[str, int] = {}
    for name, description, photo_id in CATEGORIES:
        category = Category.query.filter_by(name=name).first()
        if category is None:
            category = Category(
                name=name,
                slug=unique_slug(Category, name),
                description=description,
                image_url=_image_url(photo_id),
                is_active=True,
            )
            db.session.add(category)
            db.session.flush()
        category_map[name] = category.id
    return category_map


def _ensure_products(category_map: dict[str, int]) -> None:
    for index, item in enumerate(PRODUCTS):
        name, category_name, gender, price, discount, description, material, care = item
        product = Product.query.filter_by(name=name).first()
        if product is None:
            product = Product(
                category_id=category_map[category_name],
                name=name,
                slug=unique_slug(Product, name),
                description=description,
                material=material,
                care_instructions=care,
                gender=gender,
                base_price=price,
                discount_percent=discount,
                is_featured=index in (0, 2, 4, 6, 8, 10),
                is_active=True,
            )
            db.session.add(product)
            db.session.flush()

        colors = (
            [("Hitam", "#111827"), ("Putih", "#F9FAFB"), ("Navy", "#1E3A8A")]
            if gender in ("men", "unisex")
            else [("Hitam", "#111827"), ("Putih", "#F9FAFB"), ("Sage", "#86A789")]
        )
        for color, color_hex in colors:
            for size in ("S", "M", "L", "XL"):
                sku = f"FH-{index + 1:03d}-{color[:2].upper()}-{size}"
                if ProductVariant.query.filter_by(product_id=product.id, sku=sku).first():
                    continue
                db.session.add(
                    ProductVariant(
                        product_id=product.id,
                        sku=sku,
                        size=size,
                        color=color,
                        color_hex=color_hex,
                        stock=6 + ((index + len(size) + len(color)) % 10),
                        price_override=None,
                        is_active=True,
                    )
                )

        for order, photo_id in enumerate(IMAGE_IDS[index]):
            url = _image_url(photo_id)
            if ProductImage.query.filter_by(product_id=product.id, url=url).first():
                continue
            db.session.add(
                ProductImage(
                    product_id=product.id,
                    url=url,
                    alt_text=f"{name} - tampilan {order + 1}",
                    sort_order=order,
                )
            )


def seed() -> None:
    config_key, admin_email, admin_password = _seed_config()
    app = create_app(config_key)
    with app.app_context():
        _ensure_schema()
        _ensure_admin(admin_email, admin_password)
        category_map = _ensure_categories()
        _ensure_products(category_map)
        db.session.commit()
    print("Seed selesai: admin, kategori, produk, varian, dan gambar.")


if __name__ == "__main__":
    seed()
