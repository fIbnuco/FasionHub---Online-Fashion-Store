# FashionHub — Online Fashion Store

Aplikasi e-commerce pakaian pria dan wanita dengan frontend React + TypeScript dan backend REST API Flask + PostgreSQL.

Fitur utama:

- Katalog dengan pencarian, filter kategori/gender/ukuran/warna/harga, sorting, dan pagination.
- Detail produk dengan varian ukuran/warna, stok, harga diskon, dan produk terkait.
- Keranjang guest di localStorage + sinkron ke server saat login.
- Checkout dengan alamat tersimpan atau alamat baru; total dihitung ulang backend.
- Riwayat pesanan dan status pesanan.
- Panel admin: ringkasan, produk, varian/stok, kategori, pesanan, status pembayaran via webhook, pengguna.
- Session cookie HttpOnly + CSRF double-submit, role `customer`/`admin`.
- Migrasi Alembic, seeder data contoh lokal, pytest, Vitest.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| `docs/00-analysis.md` | Analisis kebutuhan, asumsi, dan keputusan arsitektur |
| `docs/02-database-and-flows.md` | Spesifikasi tabel, ERD, flowchart, struktur folder |
| `docs/api.md` | Endpoint, payload, CSRF, aturan bisnis, kode error |
| `docs/deployment.md` | Deployment produksi dengan PostgreSQL, Gunicorn, Nginx, HTTPS |
| `docs/diagrams/` | File Mermaid `.mmd` dan draw.io `.drawio` |

## Tech stack

**Frontend:** React 18, TypeScript, Vite, React Router, Tailwind CSS, shadcn-style UI, Radix UI, Lucide, TanStack Query, TanStack Table, Zustand, Vitest.

**Backend:** Flask, SQLAlchemy, Flask-Migrate (Alembic), Pydantic, Flask-CORS, PostgreSQL, pytest.

## Struktur singkat

```text
FashionHub/
├── backend/
│   ├── app/
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic request validation
│   │   ├── services/     # Business logic & DB transactions
│   │   ├── routes/       # Flask blueprints
│   │   └── utils/        # errors, responses, decorators, helpers
│   ├── migrations/
│   ├── tests/
│   ├── seed.py
│   ├── run.py
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/   # UI primitives & shared components
│   │   ├── layouts/      # MainLayout & AdminLayout
│   │   ├── pages/        # Public, auth, account, admin pages
│   │   ├── routes/       # AppRoutes & ProtectedRoute
│   │   ├── services/     # fetch client, CSRF, endpoint helpers
│   │   ├── hooks/        # useAuth, useCatalog, useDebounce
│   │   ├── store/        # Zustand stores
│   │   ├── types/        # Domain & API types
│   │   └── utils/        # format, validators, error helpers
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
└── docs/
```

## Menjalankan secara lokal

### 1. Backend

Gunakan Python 3.12. Python 3.15 saat pengembangan ini mengalami kegagalan build wheel `pydantic-core`.

**Windows PowerShell:**

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

Isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `backend/.env` sebelum menjalankan seeder. `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` boleh dikosongkan untuk development (secret dibuat otomatis per proses), tetapi wajib diisi minimal 32 karakter di produksi.

**macOS/Linux:**

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

Isi `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `PAYMENT_WEBHOOK_SECRET` di `backend/.env` sebelum menjalankan seeder atau menguji webhook.

`.env.example` sudah memakai SQLite untuk development cepat:

```dotenv
DATABASE_URL=sqlite:///dev.sqlite
FLASK_ENV=development
```

Lalu jalankan migrasi, seeder lokal, dan server. `seed.py` hanya untuk `development`/`testing` dan menolak `production`:

```powershell
$env:FLASK_APP="run.py"
$env:FLASK_ENV="development"
.\.venv\Scripts\flask.exe db upgrade
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe run.py
```

Seeder tidak membuat tabel; jalankan `flask db upgrade` terlebih dahulu. Seeder dapat diulang tanpa membuat duplikasi kategori, produk, varian, gambar, atau admin.

API tersedia di `http://localhost:5000`.

> Untuk PostgreSQL produksi, gunakan `DATABASE_URL=postgresql://user:password@host:5432/dbname` dan lihat `docs/deployment.md`.

### Konfigurasi environment backend

`backend/.env` dibaca sebelum konfigurasi Flask dibuat. `FLASK_ENV` wajib diisi dan tidak ada fallback ke `development`.

| Mode | Perilaku |
|---|---|
| `development` | `DEBUG=True`, cookie tidak `Secure`, `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` acak per proses jika kosong, kredensial admin diambil dari `.env`. |
| `testing` | `DEBUG=False`, database SQLite in-memory, `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` acak per proses. |
| `production` | `DEBUG=False`, cookie `Secure`, `SECRET_KEY`/`DATABASE_URL`/`CORS_ORIGINS`/`ADMIN_EMAIL`/`ADMIN_PASSWORD`/`PAYMENT_WEBHOOK_SECRET` wajib ada; `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` minimal 32 karakter. |

Jika ada variabel wajib yang kurang, aplikasi berhenti dengan pesan yang menyebut nama variabel saja, tanpa menampilkan nilainya. Gunakan perintah berikut untuk membuat `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` produksi yang berbeda:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### 2. Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Aplikasi tersedia di `http://localhost:5173`. Vite mem-proxy `/api` ke `http://localhost:5000`, jadi `VITE_API_URL` bisa dikosongkan untuk development.

Jika backend berada di alamat lain, isi:

```dotenv
VITE_API_URL=https://api-domain-anda.example.com
```

### 3. Akun lokal setelah seed

| Role | Email | Password |
|---|---|---|
| Admin | nilai `ADMIN_EMAIL` di `.env` | nilai `ADMIN_PASSWORD` di `.env` (wajib diisi, tanpa default) |

Tidak ada akun customer demo publik. Seeder hanya membuat admin dari kredensial environment, 6 kategori, 12 produk, varian ukuran/warna, dan gambar dari Unsplash. Jika database lama sudah memiliki akun demo, seeder tidak menghapus atau mengubahnya.

## Halaman utama

| Path | Keterangan |
|---|---|
| `/` | Beranda & koleksi unggulan |
| `/catalog` | Katalog + filter/search |
| `/product/:slug` | Detail produk |
| `/cart` | Keranjang |
| `/login`, `/register` | Autentikasi |
| `/checkout` | Checkout (login required) |
| `/order/:orderNumber` | Konfirmasi/detail pesanan |
| `/orders` | Riwayat pesanan |
| `/account` | Profil & alamat |
| `/admin` | Dashboard admin |
| `/admin/products` | Produk & stok |
| `/admin/categories` | Kategori |
| `/admin/orders` | Pesanan & status (status `paid` dari webhook) |
| `/admin/users` | Pengguna |
| `/403`, `*` | Forbidden & 404 |

## Testing

Backend — 59 test:

```powershell
cd backend
$env:FLASK_ENV="testing"
.\.venv\Scripts\python.exe -m pytest -q
```

Frontend — 29 test:

```powershell
cd frontend
npm test
```

Build & type-check frontend:

```powershell
cd frontend
npm run build
```

## Aturan penting

- Harga disimpan sebagai integer Rupiah. Frontend menampilkan harga, backend menghitung ulang subtotal/diskon/ongkir/total saat checkout.
- Form produk admin memerlukan kategori yang sudah ada; tombol `Simpan Produk` dinonaktifkan sampai kategori tersedia agar tidak mengirim `category_id: 0`.
- Order baru berstatus `pending_payment` dan payment `pending`. Status `paid` hanya muncul setelah webhook pembayaran dengan signature HMAC-SHA256 valid; PATCH status admin dan klik frontend tidak dapat menandai lunas.
- Gateway pembayaran eksternal belum terhubung. `POST /api/payments/webhook` menerima callback bertanda tangan dari pengirim yang memiliki `PAYMENT_WEBHOOK_SECRET`; tanpa itu pesanan tetap `pending_payment`.
- Checkout memakai transaksi database, validasi stok terkini, dan `SELECT ... FOR UPDATE` pada PostgreSQL.
- Sinkron cart menolak quantity melebihi stok dengan detail `variant_id`, `requested_quantity`, dan `available_stock`; frontend menyesuaikan quantity ke stok lalu mencoba ulang tanpa menghapus item.
- Pembatalan pesanan mengembalikan stok.
- Jangan commit file `.env`, `.venv`, `node_modules`, `dist`, atau database SQLite.

## Lisensi

Proyek ini dibuat sebagai implementasi akhir FashionHub.
