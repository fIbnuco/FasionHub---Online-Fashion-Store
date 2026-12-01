# FashionHub — Tahap 2: Database, ERD, Flowchart, Struktur Folder

## 1. Spesifikasi tabel (sumber kebenaran untuk model SQLAlchemy & migrasi)

Semua `id` adalah `INTEGER PRIMARY KEY` (portable antara PostgreSQL dan SQLite untuk tes). Semua `created_at`/`updated_at` adalah `TIMESTAMP WITH TIME ZONE` (SQLite menyimpannya sebagai teks ISO). Harga dalam integer rupiah.

### users
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| email | varchar(255) | UNIQUE, NOT NULL | lowercase, validated Pydantic |
| password_hash | varchar(255) | NOT NULL | PBKDF2-SHA256, bukan plaintext |
| full_name | varchar(120) | NOT NULL | |
| role | varchar(20) | NOT NULL, default `customer` | `customer` / `admin` |
| is_active | boolean | NOT NULL, default true | |
| created_at / updated_at | timestamptz | NOT NULL | |

### addresses
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id ON DELETE CASCADE, NOT NULL | |
| label | varchar(50) | NOT NULL | Rumah/Kantor |
| recipient_name | varchar(120) | NOT NULL | |
| phone | varchar(30) | NOT NULL | |
| province, city, district | varchar(100) | NOT NULL | |
| postal_code | varchar(10) | NOT NULL | |
| detail | text | NOT NULL | Jalan, nomor, patokan |
| is_default | boolean | NOT NULL, default false | |
| created_at / updated_at | timestamptz | NOT NULL | |

### categories
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| name | varchar(100) | UNIQUE, NOT NULL | Kaos, Kemeja, ... |
| slug | varchar(120) | UNIQUE, NOT NULL | |
| description | text | nullable | |
| image_url | varchar(500) | nullable | |
| is_active | boolean | NOT NULL, default true | |
| created_at / updated_at | timestamptz | NOT NULL | |

### products
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| category_id | integer | FK → categories.id ON DELETE RESTRICT, NOT NULL | |
| name | varchar(180) | NOT NULL | |
| slug | varchar(200) | UNIQUE, NOT NULL | |
| description | text | NOT NULL | |
| material | varchar(120) | nullable | |
| care_instructions | varchar(255) | nullable | |
| gender | varchar(10) | NOT NULL | `men` / `women` / `unisex` |
| base_price | integer | NOT NULL, CHECK >= 0 | harga normal |
| discount_percent | integer | NOT NULL, default 0, CHECK 0..100 | |
| is_featured | boolean | NOT NULL, default false | |
| is_active | boolean | NOT NULL, default true | |
| created_at / updated_at | timestamptz | NOT NULL | |
| INDEX | (category_id, is_active), (is_featured, is_active) | | |

### product_variants
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| product_id | integer | FK → products.id ON DELETE CASCADE, NOT NULL | |
| sku | varchar(80) | UNIQUE, NOT NULL | FH-... |
| size | varchar(10) | NOT NULL | S/M/L/XL/XXL |
| color | varchar(40) | NOT NULL | Hitam, Putih, ... |
| color_hex | varchar(7) | NOT NULL, default `#000000` | untuk swatch UI |
| stock | integer | NOT NULL, CHECK >= 0 | stok per kombinasi |
| price_override | integer | nullable, CHECK >= 0 | harga khusus varian |
| is_active | boolean | NOT NULL, default true | |
| created_at / updated_at | timestamptz | NOT NULL | |
| UNIQUE | (product_id, size, color) | | satu kombinasi hanya satu baris |

### product_images
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| product_id | integer | FK → products.id ON DELETE CASCADE, NOT NULL | |
| url | varchar(500) | NOT NULL | |
| alt_text | varchar(180) | nullable | |
| sort_order | integer | NOT NULL, default 0 | |
| created_at | timestamptz | NOT NULL | |

### cart_items (hanya untuk user login; guest memakai localStorage)
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id ON DELETE CASCADE, NOT NULL | |
| variant_id | integer | FK → product_variants.id ON DELETE CASCADE, NOT NULL | |
| quantity | integer | NOT NULL, CHECK > 0 | |
| created_at / updated_at | timestamptz | NOT NULL | |
| UNIQUE | (user_id, variant_id) | | |

### orders
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| order_number | varchar(30) | UNIQUE, NOT NULL | FH-YYYYMMDD-XXXXXX |
| user_id | integer | FK → users.id ON DELETE RESTRICT, NOT NULL | |
| status | varchar(24) | NOT NULL | pending_payment/paid/processing/shipped/completed/cancelled |
| subtotal, discount_amount, shipping_fee, total_amount | integer | NOT NULL, CHECK >= 0 | dihitung backend |
| currency | varchar(3) | NOT NULL, default `IDR` | |
| recipient_name, phone, address_text, city, postal_code | varchar | NOT NULL | snapshot alamat |
| payment_method | varchar(40) | NOT NULL | transfer_bca / klik_bca / cod |
| notes | text | nullable | |
| placed_at / updated_at | timestamptz | NOT NULL | |

### order_items (snapshot harga)
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| order_id | integer | FK → orders.id ON DELETE CASCADE, NOT NULL | |
| variant_id | integer | FK → product_variants.id ON DELETE RESTRICT, NOT NULL | |
| product_name | varchar(180) | NOT NULL | snapshot |
| size, color, sku | varchar | NOT NULL | snapshot |
| unit_price | integer | NOT NULL, CHECK >= 0 | snapshot harga saat checkout |
| quantity | integer | NOT NULL, CHECK > 0 | |
| line_total | integer | NOT NULL, CHECK >= 0 | unit_price * quantity |

### payments
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| order_id | integer | FK → orders.id ON DELETE CASCADE, UNIQUE, NOT NULL | |
| method | varchar(40) | NOT NULL | |
| amount | integer | NOT NULL, CHECK >= 0 | harus sama dengan orders.total_amount |
| status | varchar(20) | NOT NULL, default `pending` | pending/paid/failed/refunded |
| paid_at | timestamptz | nullable | diisi backend saat konfirmasi |
| confirmed_by | integer | FK → users.id ON DELETE SET NULL, nullable | admin yang konfirmasi |
| created_at / updated_at | timestamptz | NOT NULL | |

## 2. ERD Mermaid (sesuai model di atas)

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : has
    USERS ||--o{ CART_ITEMS : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ PAYMENTS : confirms
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : stored_in
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : purchased_as
    ORDERS ||--o{ ORDER_ITEMS : includes
    ORDERS ||--|| PAYMENTS : settled_by

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    ADDRESSES {
        int id PK
        int user_id FK
        string label
        string recipient_name
        string phone
        string province
        string city
        string district
        string postal_code
        string detail
        boolean is_default
    }
    CATEGORIES {
        int id PK
        string name UK
        string slug UK
        string description
        string image_url
        boolean is_active
    }
    PRODUCTS {
        int id PK
        int category_id FK
        string name
        string slug UK
        string description
        string material
        string care_instructions
        string gender
        int base_price
        int discount_percent
        boolean is_featured
        boolean is_active
    }
    PRODUCT_VARIANTS {
        int id PK
        int product_id FK
        string sku UK
        string size
        string color
        string color_hex
        int stock
        int price_override
        boolean is_active
    }
    PRODUCT_IMAGES {
        int id PK
        int product_id FK
        string url
        string alt_text
        int sort_order
    }
    CART_ITEMS {
        int id PK
        int user_id FK
        int variant_id FK
        int quantity
    }
    ORDERS {
        int id PK
        string order_number UK
        int user_id FK
        string status
        int subtotal
        int discount_amount
        int shipping_fee
        int total_amount
        string currency
        string recipient_name
        string phone
        string address_text
        string city
        string postal_code
        string payment_method
        string notes
        datetime placed_at
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int variant_id FK
        string product_name
        string size
        string color
        string sku
        int unit_price
        int quantity
        int line_total
    }
    PAYMENTS {
        int id PK
        int order_id FK
        string method
        int amount
        string status
        datetime paid_at
        int confirmed_by FK
    }
```

## 3. Flowchart 1 — Alur pelanggan (katalog → checkout)

```mermaid
flowchart TD
    A["Pelanggan membuka FashionHub"] --> B["React: Home / Catalog page"]
    B --> C["React: TanStack Query GET /api/products + filter, search, sort"]
    C --> D{"Flask: query valid?"}
    D -- Tidak --> E["Flask: 422 error JSON"] --> F["React: error state + pesan"]
    D -- Ya --> G["React: grid produk + filters"]
    G --> H["Pelanggan pilih produk"] --> I["React: GET /api/products/:slug"]
    I --> J["React: pilih ukuran & warna"]
    J --> K{"Flask/UI: stok varian > 0?"}
    K -- Tidak --> L["React: tombol disabled + info stok habis"]
    K -- Ya --> M["Pelanggan tambah ke keranjang"]
    M --> N["Zustand: persist localStorage + toast sukses"]
    N --> O{"Pelanggan login?"}
    O -- Tidak --> P["React: halaman login/register"] --> Q["Flask POST /api/auth/register or /login"]
    Q --> R{"Kredensial valid?"}
    R -- Tidak --> S["Flask 401 + React: pesan error"]
    R -- Ya --> T["Flask: session cookie + CSRF token"] --> U["React: sinkron POST /api/cart/sync"]
    O -- Ya --> U
    U --> V["React: halaman cart, qty bisa diubah"]
    V --> W["Pelanggan checkout"] --> X["React: form alamat + metode bayar"]
    X --> Y["React POST /api/orders dengan variant_id & qty"]
    Y --> Z{"Flask: transaksi - cek harga & stok terkini"}
    Z -- Gagal --> AA["Flask 409: stok tidak cukup/harga berubah"] --> AB["React: error + arah update keranjang"]
    Z -- Berhasil --> AC["Flask: INSERT order + items + payment, UPDATE stock (FOR UPDATE)"]
    AC --> AD["Flask 201: order_number + ringkasan"] --> AE["React: halaman konfirmasi + kosongkan keranjang"]
```

## 4. Flowchart 2 — Alur autentikasi & role

```mermaid
flowchart TD
    A["Pengguna klik Login / Register"] --> B["React: form email & password"]
    B --> C{"Frontend valid?"}
    C -- Tidak --> D["React: inline error"] --> B
    C -- Ya --> E["Flask: Pydantic validasi"]
    E --> F{"Valid?"}
    F -- Tidak --> G["Flask 422 + React error"]
    F -- Ya --> H{"Register?"}
    H -- Ya --> I["Flask: cek email unik"]
    I --> J{"Email tersedia?"}
    J -- Tidak --> K["Flask 409 + React error"]
    J -- Ya --> L["Flask: generate_password_hash + INSERT users"] --> M["Flask 201 created"]
    H -- Tidak --> N["Flask: cari user + verify_password"]
    N --> O{"Password & is_active OK?"}
    O -- Tidak --> P["Flask 401 + React error"]
    O -- Ya --> Q["Flask: session user_id + role, set CSRF cookie"]
    M --> Q
    Q --> R["React: TanStack Query invalidate /api/auth/me"]
    R --> S{"Role?"}
    S -- customer --> T["React: redirect ke katalog / akun"]
    S -- admin --> U["React: redirect ke /admin"]
    T --> V["Akses /admin ditolak: 403 + halaman Forbidden"]
    U --> W["Setiap request admin: @admin_required cek session role"]
    W --> X{"role == admin?"}
    X -- Ya --> Y["Endpoint dijalankan"]
    X -- Tidak --> Z["Flask 403 + React: Forbidden"]
```

## 5. Flowchart 3 — Pembayaran & status pesanan

```mermaid
flowchart TD
    A["Order dibuat: status pending_payment"] --> B["Flask: INSERT payments status pending, amount = total"]
    B --> C["React: tampil 'Menunggu konfirmasi pembayaran', bukan 'Lunas'"]
    C --> D["Customer: GET /api/orders/:number - lihat instruksi transfer"]
    D --> E{"Webhook payment.succeeded diterima?"}
    E -- "Tidak / payment.failed" --> Q["Webhook gagal: payments.failed, order tetap pending_payment"]
    E -- "Ya" --> F{"HMAC valid & amount/order cocok?"}
    F -- Tidak --> H["Flask 401/409 + error"]
    F -- Ya --> I["Flask: transaksi - payments.paid + paid_at"]
    I --> J["Flask: orders.status = paid"]
    J --> K["React invalidate query: status paid"]
    K --> L["Admin ubah status: processing -> shipped -> completed"]
    L --> M["Setiap perubahan: PATCH /api/admin/orders/:id/status"]
    M --> N["Flask: transisi status valid?"]
    N -- Tidak --> O["Flask 422 + error"]
    N -- Ya --> P["Flask: UPDATE orders + React invalidate query"]
    Q --> R["Admin: PATCH /api/admin/orders/:id/status dengan cancelled"]
    R --> S["Flask: orders.cancelled, payments.failed"]
    S --> T["Flask: transaksi - kembalikan stok order_items"]
    T --> U["React: status dibatalkan + stok tersedia lagi"]
```

## 6. Flowchart 4 — Admin kelola produk, stok, pesanan

```mermaid
flowchart TD
    A["Admin buka /admin"] --> B["React: cek /api/auth/me"]
    B --> C{"role admin?"}
    C -- Tidak --> D["React: Forbidden 403"]
    C -- Ya --> E["Admin Dashboard: GET /api/admin/overview"]
    E --> F["TanStack Table: produk, kategori, pesanan, pelanggan"]
    F --> G{"Pilihan admin"}
    G -- "Produk / Kategori" --> H["React form -> POST/PATCH/DELETE /api/admin/products|categories"]
    H --> I["Flask: Pydantic + @admin_required"]
    I --> J{"Valid & slug unik?"}
    J -- Tidak --> K["Flask 409/422 + React toast error"]
    J -- Ya --> L["Flask: INSERT/UPDATE/DELETE + commit"] --> M["React invalidate + toast sukses"]
    G -- "Varian & stok" --> N["React form varian -> PATCH /api/admin/variants/:id/stock"]
    N --> O["Flask: PATCH /api/admin/variants/:id - cek stok akhir >= 0"]
    O -- Tidak --> P["Flask 422 + error"]
    O -- Ya --> Q["Flask: UPDATE stock + commit + React refresh"]
    G -- "Pesanan" --> R["React: GET /api/admin/orders + detail"]
    R --> S["Admin ubah status / konfirmasi bayar"]
    S --> T["Flask: validasi transisi + transaksi DB"]
    T --> U["React: tabel terbaru + notifikasi"]
```

## 7. Struktur folder final

```
FashionHub/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # create_app, registrasi blueprint & error handler
│   │   ├── config.py            # konfigurasi env (dev/test/prod)
│   │   ├── extensions.py        # db, migrate, cors, login state helpers
│   │   ├── models/              # user, address, category, product, variant,
│   │   │                        # cart, order, payment (satu file per entitas)
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # logika bisnis + transaksi (core: order_service)
│   │   ├── routes/              # blueprint REST API tipis
│   │   └── utils/               # errors, decorators, responses, slug, money
│   ├── migrations/              # revisi Alembic (Flask-Migrate)
│   ├── tests/                   # pytest: auth, products, cart, orders, admin
│   ├── requirements.txt
│   ├── .env.example
│   ├── seed.py                  # data contoh lokal; bukan produksi
│   ├── create_admin.py          # admin produksi dari environment
│   └── run.py                   # entrypoint dev server
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/ui/       # shadcn-style primitives
│   │   ├── components/          # header, footer, product-card, filters, toast
│   │   ├── layouts/             # MainLayout, AdminLayout
│   │   ├── pages/               # Home, Catalog, ProductDetail, Cart, Checkout,
│   │   │                        # OrderConfirmation, Auth, Account, admin/*
│   │   ├── routes/              # AppRoutes + ProtectedRoute/AdminRoute
│   │   ├── services/            # api client (fetch + CSRF), endpoint helpers
│   │   ├── hooks/               # useProducts, useAuth, useDebounce, ...
│   │   ├── store/               # cartStore, uiStore (Zustand)
│   │   ├── types/               # tipe domain & API
│   │   └── utils/               # formatPrice, cn, validators
│   ├── index.html
│   ├── package.json
│   ├── tsconfig*.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.example
│   └── src/test/setup.ts    # Vitest setup & cleanup state
├── docs/
│   ├── 00-analysis.md, 02-database-and-flows.md, api.md, deployment.md
│   └── diagrams/ (file .mmd & .drawio)
└── README.md
```

Fungsi folder penting:
- `services/`: satu tempat aturan bisnis (harga, stok, transisi status) → route tidak mengandung logika kompleks.
- `schemas/`: batas validasi request; Pydantic menolak input berbahaya sebelum service.
- `store/` (frontend): state klien yang tidak perlu cache server; TanStack Query tetap source of truth data API.
- `migrations/`: skema DB versi; seeder terpisah agar data contoh tidak bercampur dengan skema.

## 8. Tahap berikutnya
Tahap 3: implementasi backend Flask lengkap sesuai spesifikasi ini.
