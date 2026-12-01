# FashionHub — Dokumentasi REST API

Base URL lokal: `http://localhost:5000`. Semua response JSON. Format sukses umum:

```json
{
  "data": { "...": "..." },
  "message": "Pesan opsional"
}
```

Response list katalog menambahkan `meta`:

```json
{
  "data": [],
  "meta": { "total": 0, "page": 1, "per_page": 12, "total_pages": 1 }
}
```

Format error umum:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data request tidak valid.",
    "details": { "email": "Not a valid email address." }
  }
}
```

## 1. Autentikasi & CSRF

Backend memakai session cookie `HttpOnly` dengan `SameSite=Lax` (dikonfigurasi di `app/config.py`) dan CSRF double-submit:

1. Frontend memanggil `GET /api/auth/csrf`.
2. Backend mengirim token di body `csrf_token` dan cookie `fh_csrf` (`HttpOnly=false`, `SameSite=Lax`).
3. Setiap `POST`, `PATCH`, `PUT`, `DELETE` ke `/api/*` wajib mengirim header `X-CSRF-Token` yang sama dengan cookie.
4. Jika token hilang/tidak cocok: `403 CSRF_INVALID`.
5. Client `frontend/src/services/api.ts` melakukan ini otomatis dan retry sekali setelah mengambil token baru.

Agar cookie terkirim dari browser:

- Gunakan `credentials: 'include'` (sudah ada di api client).
- Saat development, Vite proxy `/api` → `http://localhost:5000` sehingga origin sama.
- Saat production, sebaiknya serve frontend dan API di satu domain yang sama melalui reverse proxy.

Tabel role:

| Role | Akses |
|---|---|
| anonymous | katalog, produk, keranjang lokal, register/login, `/api/payments/webhook` dengan HMAC |
| `customer` | alamat, cart server, orders, profile |
| `admin` | semua endpoint customer + `/api/admin/*`; `/api/payments/*/confirm` dinonaktifkan |

## 2. Ringkasan endpoint

### Publik

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/auth/csrf` | Membuat cookie + token CSRF |
| POST | `/api/auth/register` | Daftar customer baru, langsung login |
| POST | `/api/auth/login` | Login, membuat session |
| POST | `/api/auth/logout` | Menghapus session |
| GET | `/api/auth/me` | User saat ini atau `null` |
| GET | `/api/categories` | Daftar kategori aktif |
| GET | `/api/products` | Daftar produk dengan filter & pagination |
| GET | `/api/products/<slug>` | Detail produk + varian + gambar + related |
| POST | `/api/payments/webhook` | Callback pembayaran bertanda tangan HMAC-SHA256 |

### Customer (login required)

| Method | Endpoint | Keterangan |
|---|---|---|
| PATCH | `/api/auth/profile` | Ubah `full_name` |
| GET | `/api/addresses` | Daftar alamat user |
| POST | `/api/addresses` | Tambah alamat |
| PATCH | `/api/addresses/<id>` | Ubah alamat |
| DELETE | `/api/addresses/<id>` | Hapus alamat |
| GET | `/api/cart` | Cart server user |
| POST | `/api/cart/sync` | Sinkron cart localStorage ke server |
| PATCH | `/api/cart/items/<id>` | Ubah quantity (`1..99`) |
| DELETE | `/api/cart/items/<id>` | Hapus item cart |
| POST | `/api/orders` | Checkout |
| GET | `/api/orders` | Riwayat pesanan |
| GET | `/api/orders/<order_number>` | Detail pesanan milik user |

### Admin

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/overview` | Ringkasan toko |
| GET | `/api/admin/products` | Semua produk |
| POST | `/api/admin/products` | Buat produk + varian + gambar |
| PATCH | `/api/admin/products/<id>` | Ubah produk + varian + gambar |
| DELETE | `/api/admin/products/<id>` | Nonaktifkan produk |
| POST | `/api/admin/products/<id>/variants` | Tambah varian |
| PATCH | `/api/admin/variants/<id>` | Ubah stok/harga/status varian |
| GET | `/api/admin/categories` | Semua kategori |
| POST | `/api/admin/categories` | Buat kategori |
| PATCH | `/api/admin/categories/<id>` | Ubah kategori |
| DELETE | `/api/admin/categories/<id>` | Nonaktifkan kategori |
| GET | `/api/admin/orders` | Semua pesanan |
| GET | `/api/admin/orders/<id>` | Detail pesanan |
| PATCH | `/api/admin/orders/<id>/status` | Ubah status pesanan |
| GET | `/api/admin/users` | Daftar pengguna |
| POST | `/api/payments/<id>/confirm` | Selalu `403 MANUAL_CONFIRMATION_DISABLED` |

## 3. Contoh request

### Register

```bash
curl -c cookies.txt -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email":"beli@fashionhub.local","password":"Password123!","full_name":"Pembeli Baru"}' \
  http://localhost:5000/api/auth/register
```

Response `201`:

```json
{
  "data": {
    "id": 3,
    "email": "beli@fashionhub.local",
    "full_name": "Pembeli Baru",
    "role": "customer",
    "is_active": true
  },
  "message": "Akun berhasil dibuat."
}
```

### Login + CSRF

```bash
TOKEN=$(curl -c cookies.txt -b cookies.txt http://localhost:5000/api/auth/csrf | jq -r .csrf_token)

curl -c cookies.txt -b cookies.txt \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $TOKEN" \
  -d '{"email":"<email-pengguna-terdaftar>","password":"<password-pengguna>"}' \
  http://localhost:5000/api/auth/login
```

### Katalog dengan filter

```bash
curl "http://localhost:5000/api/products?gender=men&category=kaos&sort=price_asc&page=1&per_page=8"
```

Query parameters yang didukung:

| Parameter | Tipe | Keterangan |
|---|---|---|
| `page` | int `>=1` | Default `1` |
| `per_page` | int `1..48` | Default `12` |
| `search` | string | Nama/deskripsi produk |
| `category` | string | Slug kategori |
| `gender` | `men` / `women` / `unisex` | Filter jenis |
| `size`, `color` | string | Filter varian |
| `min_price`, `max_price` | int rupiah | Rentang harga akhir |
| `sort` | `newest` / `price_asc` / `price_desc` / `popular` | Default `newest` |

`min_price` tidak boleh lebih besar dari `max_price` (`422 VALIDATION_ERROR`).

### Sinkron cart

```bash
curl -X POST -c cookies.txt -b cookies.txt \
  -H "Content-Type: application/json" -H "X-CSRF-Token: $TOKEN" \
  -d '{"items":[{"variant_id":1,"quantity":2}]}' \
  http://localhost:5000/api/cart/sync
```

Jika quantity tersimpan melebihi stok terkini, response `409 INSUFFICIENT_STOCK` menyertakan `variant_id`, `requested_quantity`, dan `available_stock`. Frontend menyesuaikan quantity ke stok tersebut lalu mengulang sinkronisasi; jika stok `0`, error tetap ditampilkan dan item tidak dihapus.

Sinkronisasi melakukan pengecekan ulang sebelum INSERT dan mencoba ulang transaksi jika dua permintaan bersamaan memicu konflik `UNIQUE(user_id, variant_id)`; constraint tetap dipertahankan.

### Checkout

```bash
curl -X POST -c cookies.txt -b cookies.txt \
  -H "Content-Type: application/json" -H "X-CSRF-Token: $TOKEN" \
  -d '{
    "address_id": 1,
    "payment_method": "transfer_bca",
    "notes": "Tolong dikirim siang hari"
  }' \
  http://localhost:5000/api/orders
```

Payload juga memperbolehkan alamat baru tanpa `address_id`:

```json
{
  "recipient_name": "Pembeli Baru",
  "phone": "081234567890",
  "address_text": "Jl. Mawar No. 12",
  "city": "Bandung",
  "postal_code": "40111",
  "payment_method": "cod"
}
```

Response `201` berisi `order_number`, `status: "pending_payment"`, ringkasan harga, `items`, dan `payment` dengan status `pending`.

## 4. Aturan bisnis penting

### Harga

- `base_price`, `discount_percent`, `price_override`, ongkir, dan total semuanya dalam integer Rupiah.
- Harga jual produk = `base_price - (base_price * discount_percent / 100)`, dibulatkan.
- Harga varian = `price_override` jika ada, jika tidak harga jual produk.
- Frontend menampilkan harga, tetapi backend **menghitung ulang subtotal, diskon, ongkir, dan total** saat checkout.
- `order_items.unit_price` adalah snapshot harga saat checkout; perubahan harga setelahnya tidak mengubah order lama.

### Stok & checkout

- Cart guest disimpan di Zustand/localStorage; cart user login disinkron ke `/api/cart/sync`.
- Backend memvalidasi setiap varian: aktif, stok mencukupi, dan harga terkini.
- PostgreSQL memakai `SELECT ... FOR UPDATE`; SQLite (testing) memakai conditional `UPDATE ... WHERE stock >= quantity`.
- Jika stok berubah setelah sinkron, checkout gagal dengan `409 INSUFFICIENT_STOCK`.

### Ongkir

- Default `FREE_SHIPPING_THRESHOLD=500000`, `SHIPPING_FEE=20000`, `COD_FEE=5000`.
- Jika subtotal ≥ threshold → ongkir `0`.
- COD menambah biaya layanan `COD_FEE` sesuai konfigurasi backend.

### Status pesanan

Transisi yang diizinkan:

```text
pending_payment -> cancelled
paid            -> processing | cancelled
processing      -> shipped | cancelled
shipped         -> completed
completed       -> terminal
cancelled       -> terminal
```

Catatan: `paid` tidak dapat dipilih lewat PATCH status admin. Transisi `pending_payment -> paid` hanya terjadi dari webhook bertanda tangan. `completed` dan `cancelled` tidak bisa diubah lagi. Transisi ke `cancelled` hanya diizinkan dari `pending_payment`, `paid`, atau `processing`, dan mengembalikan stok dari `order_items` dalam satu transaksi.

### Pembayaran

- Order baru selalu `pending_payment`; payment baru selalu `pending`.
- Frontend tidak boleh menampilkan status “Lunas” hanya karena order dibuat.
- `PATCH /api/admin/orders/<id>/status` tidak bisa mengirim `paid` (422 `INVALID_TRANSITION`).
- `POST /api/payments/<id>/confirm` selalu ditolak (403 `MANUAL_CONFIRMATION_DISABLED`).
- `POST /api/payments/webhook` memakai header `X-Payment-Signature: sha256=<hex>` atau `<hex>`. Nilainya adalah HMAC-SHA256 dari raw body menggunakan `PAYMENT_WEBHOOK_SECRET`.
- Payload webhook: `event_id`, `event` (`payment.succeeded`/`payment.failed`), `payment_id`, `order_number`, dan `amount`.
- Backend memvalidasi signature, lalu mencocokkan `payment_id`, `order_number`, `amount`, dan `order.total_amount` sebelum mengubah data.
- `payment.succeeded` mengubah payment dan order menjadi `paid` dalam satu transaksi. `payment.failed` hanya mengubah payment menjadi `failed`; order tetap `pending_payment`.
- Callback yang sudah memproses events tersebut tidak mengubah `paid_at` lagi (idempotent berdasarkan status).
- Gateway pembayaran eksternal belum terhubung. Produksi harus mengarahkan callback resmi penyedia ke endpoint ini dengan secret yang sama; tanpa callback, pesanan tetap `pending_payment`.

## 5. Kode error

| HTTP | Code | Arti |
|---|---|---|
| 400 | `BAD_REQUEST` | Request tidak dapat diproses |
| 401 | `UNAUTHORIZED` | Session/login required |
| 401 | `INVALID_SIGNATURE` | Signature webhook pembayaran tidak valid |
| 403 | `FORBIDDEN` | Role tidak diizinkan |
| 403 | `CSRF_INVALID` | Token CSRF hilang/tidak cocok |
| 404 | `NOT_FOUND` | Endpoint/data tidak ada |
| 409 | `CONFLICT` | Pelanggaran unique/constraint DB |
| 409 | `INSUFFICIENT_STOCK` | Stok tidak cukup saat checkout/update |
| 409 | `PRODUCT_UNAVAILABLE` | Produk/varian tidak aktif saat checkout |
| 403 | `MANUAL_CONFIRMATION_DISABLED` | Konfirmasi pembayaran manual dinonaktifkan |
| 409 | `PAYMENT_STATE_INVALID` | Payment/order bukan status yang diharapkan webhook |
| 409 | `PAYMENT_WEBHOOK_MISMATCH` | Data webhook tidak cocok dengan payment/order |
| 503 | `PAYMENT_WEBHOOK_UNAVAILABLE` | Secret webhook belum dikonfigurasi |
| 422 | `INVALID_TRANSITION` | Transisi status pesanan tidak valid |
| 422 | `VALIDATION_ERROR` | Pydantic menolak payload/query |
| 500 | `INTERNAL_ERROR` | Error server tak terduga |

## 6. Akun dan data contoh lokal

| Role | Email | Password |
|---|---|---|
| Admin | nilai `ADMIN_EMAIL` di `.env` | nilai `ADMIN_PASSWORD` di `.env` |

Tidak ada akun customer demo publik. `backend/seed.py` hanya untuk `development`/`testing`: membuat admin dari kredensial environment serta 6 kategori, 12 produk, varian, dan gambar contoh. Untuk produksi, jalankan `flask db upgrade` lalu `python create_admin.py`.
