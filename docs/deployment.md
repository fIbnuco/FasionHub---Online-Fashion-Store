# FashionHub — Panduan Deployment

Panduan ini menyiapkan FashionHub untuk lingkungan produksi dengan PostgreSQL, Flask API, dan static build React.

## 1. Prasyarat

- Python 3.12 (disarankan; Python 3.15 belum kompatibel dengan wheel `pydantic-core` yang dipakai).
- Node.js 20+ dan npm.
- PostgreSQL 14+.
- Reverse proxy HTTPS (Nginx/Caddy) dan domain.
- Process manager: systemd, Supervisor, atau container orchestrator.

## 2. Variabel lingkungan backend

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi nilai produksi:

```dotenv
FLASK_ENV=production
SECRET_KEY=<string-acak-minimal-32-karakter>
DATABASE_URL=postgresql://fashionhub:<password>@127.0.0.1:5432/fashionhub
CORS_ORIGINS=https://fashionhub.example.com
ADMIN_EMAIL=<email-admin-anda>
ADMIN_PASSWORD=<password-admin-yang-kuat>
PAYMENT_WEBHOOK_SECRET=<string-acak-webhook-minimal-32-karakter>
FREE_SHIPPING_THRESHOLD=500000
SHIPPING_FEE=20000
COD_FEE=5000
```

Catatan penting:

- `FLASK_ENV` wajib diisi. Nilai yang tidak dikenal tidak akan jatuh ke `development`.
- `FLASK_ENV=production` memaksa `DEBUG=False` dan `SESSION_COOKIE_SECURE=True`; cookie hanya dikirim lewat HTTPS.
- `SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `PAYMENT_WEBHOOK_SECRET` wajib diisi di produksi. Aplikasi berhenti dengan pesan nama variabel yang kurang tanpa menampilkan nilainya.
- `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` harus berbeda untuk setiap environment dan disimpan sebagai secret, bukan di Git.
- `PAYMENT_WEBHOOK_SECRET` dipakai untuk memverifikasi HMAC-SHA256 callback pada `POST /api/payments/webhook`. Jangan memakai `SECRET_KEY` session sebagai webhook secret.
- Jangan mengisi `ADMIN_PASSWORD` dengan nilai contoh tetap. Gunakan password unik yang dibuat dan disimpan di secret manager.
- `CORS_ORIGINS` boleh lebih dari satu origin, dipisah koma.
- Jika frontend dan API berada di domain sama lewat proxy, `CORS_ORIGINS` tetap boleh diisi domain tersebut.
- `backend/.env` dibaca otomatis sebelum konfigurasi aplikasi dibuat; variabel environment shell yang sudah ada tidak ditimpa.

Buat `SECRET_KEY` dan `PAYMENT_WEBHOOK_SECRET` secara terpisah:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

## 3. PostgreSQL

Buat database dan user:

```sql
CREATE USER fashionhub WITH PASSWORD 'ganti-dengan-password-kuat';
CREATE DATABASE fashionhub OWNER fashionhub;
GRANT ALL PRIVILEGES ON DATABASE fashionhub TO fashionhub;
```

Pastikan `DATABASE_URL` memakai driver `postgresql://` (psycopg binary sudah ada di `requirements.txt`).

## 4. Pasang backend

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

Pastikan semua variabel wajib di bagian 2 sudah terisi, lalu jalankan migrasi dan provisioning admin sekali saat deployment awal:

```bash
export FLASK_APP=run.py
export FLASK_ENV=production
flask db upgrade
python create_admin.py
```

`flask db upgrade` adalah satu-satunya mekanisme pembuatan skema produksi. Jangan jalankan `seed.py` di produksi; seeder menolak `FLASK_ENV=production` dan hanya untuk data contoh `development`/`testing`. `create_admin.py` membuat admin hanya dari `ADMIN_EMAIL`/`ADMIN_PASSWORD`, tidak mengubah password yang sudah ada, tidak membuat akun demo, dan tidak memanggil `db.create_all()`. Skrip dapat dijalankan ulang tanpa duplikasi.

Verifikasi:

```bash
curl https://fashionhub.example.com/api/health
```

Response yang diharapkan:

```json
{ "data": { "status": "ok", "service": "fashionhub-api" } }
```

## 5. Jalankan API dengan Gunicorn

Tambahkan gunicorn ke environment produksi:

```bash
pip install gunicorn
```

Jalankan:

```bash
gunicorn --bind 127.0.0.1:5000 --workers 3 --timeout 60 --access-logfile - --error-logfile - run:app
```

Contoh unit systemd (`/etc/systemd/system/fashionhub-api.service`):

```ini
[Unit]
Description=FashionHub Flask API
After=network.target postgresql.service

[Service]
Type=simple
User=fashionhub
Group=fashionhub
WorkingDirectory=/srv/fashionhub/backend
EnvironmentFile=/srv/fashionhub/backend/.env
ExecStart=/srv/fashionhub/backend/.venv/bin/gunicorn --bind 127.0.0.1:5000 --workers 3 --timeout 60 run:app
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Aktifkan:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now fashionhub-api
sudo systemctl status fashionhub-api
```

## 6. Build frontend

Salin `frontend/.env.example` menjadi `frontend/.env`. Untuk deployment dengan proxy yang sama domain, biarkan `VITE_API_URL=` kosong agar request memakai path relatif `/api`.

```bash
cd frontend
npm ci
npm run build
```

Hasil build ada di `frontend/dist`. Verifikasi TypeScript dan test sebelum build:

```bash
npm test
npm run build
```

## 7. Nginx — satu domain untuk frontend dan API

Contoh konfigurasi `/etc/nginx/sites-available/fashionhub`:

```nginx
server {
    listen 80;
    server_name fashionhub.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name fashionhub.example.com;

    ssl_certificate     /etc/letsencrypt/live/fashionhub.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/fashionhub.example.com/privkey.pem;

    root /srv/fashionhub/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cookie_path / /;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|svg|webp|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

Aktifkan dan reload:

```bash
sudo ln -s /etc/nginx/sites-available/fashionhub /etc/nginx/sites-enabled/fashionhub
sudo nginx -t
sudo systemctl reload nginx
```

Mengapa satu domain penting: session cookie dan cookie CSRF `fh_csrf` dikirim otomatis ke `/api/*`, sehingga browser tidak memblock cookie lintas-site. Jika frontend dan backend berbeda domain, sesuaikan `SameSite`, `Secure`, CORS, dan penanganan cookie secara eksplisit.

## 8. HTTPS dengan Certbot

```bash
sudo certbot --nginx -d fashionhub.example.com
sudo certbot renew --dry-run
```

## 9. Backup & operasional

- Backup `DATABASE_URL` secara berkala (`pg_dump`).
- Simpan `SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`, dan `ADMIN_PASSWORD` sebagai secret manager.
- Jangan simpan file `.env`, `.venv`, `node_modules`, `dist`, atau `*.sqlite` di Git.
- Pantau log Gunicorn/Nginx dan endpoint `/api/health`.
- Sebelum deploy ulang backend: jalankan `flask db upgrade` lebih dulu, lalu restart worker.
- Setelah deploy ulang frontend: `frontend/dist` bisa ditimpa tanpa memengaruhi database.

Contoh backup:

```bash
pg_dump -U fashionhub fashionhub > backup-$(date +%F).sql
```

## 10. Checklist go-live

- [ ] `FLASK_ENV=production`, `SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`, `DATABASE_URL`, `CORS_ORIGINS`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` terisi tanpa nilai contoh.
- [ ] PostgreSQL dapat diakses dan migrasi `flask db upgrade` sukses.
- [ ] `python create_admin.py` dijalankan sekali; akun admin diverifikasi; `seed.py` tidak dijalankan di produksi.
- [ ] `npm run build` sukses; `npm test` dan pytest lulus.
- [ ] HTTPS aktif; cookie `Secure` terkirim.
- [ ] `/api/health` mengembalikan `status: ok`.
- [ ] Alur checkout, webhook bertanda tangan, dan update stok diuji di staging; konfirmasi manual tetap ditolak.
- [ ] Backup database otomatis diaktifkan.

## 11. Diagram terkait

- Arsitektur deployment: `docs/diagrams/architecture.mmd` / `architecture.drawio`
- Alur checkout: `docs/diagrams/checkout-flow.mmd` / `checkout-flow.drawio`
- Alur autentikasi: `docs/diagrams/auth-flow.mmd` / `auth-flow.drawio`
- ERD database: `docs/diagrams/erd.mmd` / `erd.drawio`
