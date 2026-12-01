# FashionHub — Tahap 1: Analisis Kebutuhan, Stack, dan Arsitektur

## 1. Analisis kebutuhan

### Aktor
| Aktor | Kebutuhan utama |
|---|---|
| Guest | Melihat katalog, mencari/filter/sortir produk, melihat detail, menyimpan keranjang lokal, registrasi/login |
| Customer | Checkout, alamat pengiriman, riwayat & status pesanan, profil |
| Admin | CRUD kategori/produk/varian/gambar, stok & harga/diskon, daftar pesanan + ubah status, daftar pelanggan |

### Alur inti (MVP)
1. Guest membuka katalog → pilih produk → pilih kombinasi ukuran + warna yang stoknya > 0 → tambah ke keranjang (Zustand, persist localStorage).
2. Guest/customer membuka keranjang → ubah qty → checkout.
3. Backend memvalidasi **ulang** harga, varian, dan stok di dalam transaksi → membuat `orders` + `order_items` + `payments`, menurunkan stok dengan aman (lock baris / update bersyarat).
4. Payment berstatus `pending` sampai webhook pembayaran bertanda tangan diterima. Frontend hanya menampilkan "menunggu konfirmasi pembayaran".
5. Admin mengelola katalog dan status pesanan.

### Asumsi desain (eksplisit)
- Mata uang: IDR, disimpan sebagai integer rupiah (menghindari floating point).
- Gambar produk: URL gambar fashion nyata (Unsplash) yang dikelola admin via field URL; tidak ada upload biner pada MVP.
- Pembayaran: gateway eksternal belum terhubung. Status `paid` hanya dari `POST /api/payments/webhook` dengan HMAC-SHA256; konfirmasi manual admin dinonaktifkan.
- Keranjang customer yang login tetap disimpan lokal dan **disinkronkan** ke endpoint `/api/cart` saat login; source of truth untuk checkout tetap backend.
- Tidak ada reservasi stok berbasis TTL; stok dipotong saat pesanan dibuat.
- Akun admin dibuat hanya dari environment variable: `seed.py` untuk lokal, `create_admin.py` untuk produksi; tidak ada kredensial default.
- Semua data contoh bersifat fiktif (tidak ada data pelanggan asli).

### Kriteria kualitas
- Validasi dua lapis (frontend untuk UX, backend/Pydantic untuk keamanan).
- Hashing password memakai PBKDF2-SHA256 dari `werkzeug.security` (salted, thousands of iterations).
- Session cookie: `HttpOnly`, `SameSite=Lax`, `Secure=1` di produksi; CSRF double-submit token untuk semua request mutasi.
- CORS hanya untuk origin yang ditentukan di env, dengan `supports_credentials=True`.
- ErrorResponse seragam: `{ "error": { "code": "...", "message": "...", "details": {} } }` + HTTP status yang tepat.
- Gunakan transaksi DB untuk checkout; tidak pernah mempercayai total harga dari klien.

## 2. Technology stack dan alasan pemilihan

### Frontend
| Teknologi | Fungsi | Alasan |
|---|---|---|
| React 18 + TypeScript | Antarmuka SPA | Komponen reusable, type-safe, ekosistem besar |
| Vite | Dev server & bundler | HMR cepat, konfigurasi ringan |
| React Router v7 | Routing halaman | Standar SPA routing dengan patch keamanan terkini; TanStack Router sengaja tidak dipakai |
| Tailwind CSS | Styling utility | Konsistensi spacing/warna, responsif tanpa CSS besar |
| shadcn/ui (Radix primitives + CVA + clsx + tailwind-merge) | Button, Input, Select, Dialog, Badge, Skeleton, dll | Komponen accessible, dapat disalin/dimodifikasi, bukan dependency UI tertutup |
| Lucide React | Ikon | Ikon ringan, konsisten, tree-shakeable |
| TanStack Query v5 | Server state | Cache, retry, loading/error state, invalidasi setelah mutasi |
| Zustand | Client state | Keranjang persist localStorage & state UI/toast tanpa boilerplate |
| TanStack Table v8 | Tabel admin | Sorting/filter/pagination headless, mudah dipakai dengan shadcn |

### Backend
| Teknologi | Fungsi | Alasan |
|---|---|---|
| Python 3 + Flask | REST API | Ringan, modular via blueprint, cocok untuk API + session |
| SQLAlchemy 2.x | ORM | Query aman (parameterized), transaksi & relationship jelas |
| Flask-Migrate (Alembic) | Migrasi skema | Perubahan skema terdokumentasi & reproducible |
| Pydantic v2 | Validasi body/query | Deklaratif, tipe jelas, error terstruktur |
| Flask-CORS | CORS | Origin frontend dibatasi melalui env |
| werkzeug.security | Password hashing | PBKDF2-SHA256 bawaan Flask, salt otomatis |
| pytest | Testing backend | Setup/fixture mudah untuk API & DB |

### Database
- **PostgreSQL** sebagai database utama (integritas constraint, `SELECT ... FOR UPDATE` untuk konkurensi checkout, JSON/INDEX yang matang).
- **SQLite in-memory** hanya untuk pengujian otomatis (`TESTING=1`); tidak dipakai sebagai database produksi.
- Kode services mendeteksi dialek SQLite untuk melewati `FOR UPDATE` (SQLite mengunci seluruh write secara alami).

## 3. Arsitektur pertukaran data

```mermaid
flowchart LR
  U[Browser pengguna] --> R[React SPA - Vite]
  R --> Q[TanStack Query + Zustand]
  Q -->|fetch JSON + cookie + X-CSRF-Token| API[Flask REST API]
  API --> V[Pydantic validation + role guard]
  V --> S[Service layer / transaksi]
  S --> ORM[SQLAlchemy models]
  ORM --> DB[(PostgreSQL)]
  DB --> ORM --> S --> V --> API --> Q --> R
```

Prinsip:
- Route tipis → service melakukan logika bisnis → model melakukan pemetaan DB.
- Frontend tidak pernah mengirim `total`; backend menghitung ulang dari DB.
- Semua endpoint admin diawali decorator `@admin_required`.
- Session&CSRF: `GET /api/auth/csrf` mengembalikan token; token dikirim pada header `X-CSRF-Token` untuk POST/PATCH/PUT/DELETE.

## 4. Struktur folder ringkas (detail di Tahap 2)

```
FashionHub/
├── backend/
│   ├── app/{config,extensions,models,schemas,services,routes,utils}
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   └── seed.py
├── frontend/
│   └── src/{components,ui,pages,layouts,hooks,services,store,types,utils,routes}
├── docs/
└── README.md
```

## 5. Tahap berikutnya
Tahap 2: ERD + flowchart + struktur folder final + schema tabel lengkap.
