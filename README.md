# ZeScore Frontend

Frontend web app untuk **ZeScore** - sistem penilaian & voting expo PT3 (Zetech).  
Dibangun dengan React + Vite + TypeScript, dipakai untuk halaman publik (landing, pendaftaran karya, kiosk penilaian) dan dashboard admin.

> Backend API: repo `zescore-api` (Express + Prisma + PostgreSQL), base URL default `http://localhost:3000/api/v1`.

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Tech Stack](#tech-stack)
- [Struktur Project](#struktur-project)
- [Prasyarat](#prasyarat)
- [Quick Start (Local Development)](#quick-start-local-development)
- [Konfigurasi Environment](#konfigurasi-environment)
- [Scripts](#scripts)
- [Routing & Halaman](#routing--halaman)
- [Alur Kiosk (Cara Kerja)](#alur-kiosk-cara-kerja)
- [Fitur Admin](#fitur-admin)
- [Konfigurasi Environment di Build-Time](#konfigurasi-environment-di-build-time)
- [Deploy ke Vercel (Recommended)](#deploy-ke-vercel-recommended)
- [Integrasi dengan Backend](#integrasi-dengan-backend)
- [Troubleshooting](#troubleshooting)

---

## Fitur Utama

### Publik
- **Landing page** (`/`) - halaman utama.
- **Pendaftaran karya expo** (`/register`) - submit data tim/produk/dokumen.
- **Kiosk penilaian** (`/kiosk`) - mesin kasir penilaian publik (tanpa login akun), dipakai saat expo.

### Kiosk Penilaian
- Input identitas penilai (NIM mahasiswa / NIDN dosen).
- Pilih tim dari grid (tampil **`Nama Tim | Nama Project`**).
- **Mahasiswa**: vote 2 kategori global (POSTER & PRODUCT), 1 vote per kategori, tidak boleh vote tim sendiri.
- **Dosen**: input nilai 0–100 per kategori (POSTER/PRODUCT) per tim.
- Auto-check progress dosen (jika sudah menilai semua, kembali ke awal).
- Kiosk bisa dibuka/tutup dari admin.

### Admin
- Login admin (`/login`).
- Dashboard statistik + chart.
- **Manajemen Tim** (CRUD, status submission, approve/reject, edit stand).
- **Manajemen Penilai** (CRUD mahasiswa/dosen) + **Import CSV/Excel** dengan validasi duplikat.
- **Rekap & Ranking** (juara dosen, favorit poster/product/overall, export Excel).
- Kontrol buka/tutup kiosk dan mode demo.

---

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** (build tool)
- **Tailwind CSS v4**
- **React Router v7**
- **TanStack Query** (data fetching/cache)
- **Zustand** (state kiosk)
- **Axios** (HTTP client)
- **Recharts** (chart dashboard)
- **XLSX** (export/import CSV/Excel)
- **Vitest** (test)

---

## Struktur Project

```text
.
├── public/
├── src/
│   ├── assets/                # Logo/icon
│   ├── components/
│   │   └── common/            # Navbar, Sidebar, ProtectedRoute, dll
│   ├── config/
│   │   └── api.ts             # Axios instance + interceptor token/401
│   ├── features/
│   │   ├── landing/           # Landing page
│   │   ├── auth/              # Login admin
│   │   ├── registration/      # Form pendaftaran karya
│   │   ├── kiosk/             # Flow kiosk (identitas, pilih tim, vote/nilai)
│   │   └── admin/             # Dashboard, Teams, Users, Recap
│   │       └── components/    # Komponen admin (CsvImportModal, StatCard, dll)
│   ├── layouts/               # AdminLayout, KioskLayout
│   ├── store/                 # Zustand store (kiosk session)
│   ├── types/                 # TypeScript types
│   ├── utils/                 # toast, helpers
│   ├── App.tsx                # Routing
│   └── main.tsx               # Entry point
├── .env.example
├── vite.config.ts
└── package.json
```

---

## Prasyarat

- **Node.js** 20+ (disarankan 22)
- **npm**
- Backend ZeScore API sudah jalan (untuk fitur yang butuh data)

---

## Quick Start (Local Development)

### 1. Clone & install
```bash
git clone https://github.com/Research-and-Creativity/zescore.git
cd zescore
npm install
```

### 2. Buat file env
```bash
cp .env.example .env
```
Edit `VITE_API_BASE_URL` sesuai alamat backend.

### 3. Jalankan
```bash
npm run dev
```

Buka: `http://localhost:5173`

> Pastikan backend berjalan dan CORS backend mengizinkan origin frontend (`http://localhost:5173`).

---
## Konfigurasi Environment

File: `.env` (lihat `.env.example`)

| Variable | Wajib | Contoh | Keterangan |
|---|---:|---|---|
| `VITE_API_BASE_URL` | ya | `http://localhost:3000/api/v1` | Base URL backend API |

Catatan:
- Vite hanya membaca env dengan prefix `VITE_`.
- Jika `VITE_API_BASE_URL` tidak diset, app fallback ke `http://localhost:3000/api/v1` (lihat `src/config/api.ts`).
- **Env ini dibaca saat build**, bukan runtime. Kalau ganti URL API, perlu **build ulang** (lintas semua deployment, termasuk Vercel).

## Konfigurasi Environment di Build-Time

`VITE_API_BASE_URL` adalah **build-time variable**. Pastikan nilainya diatur sebelum `npm run build`:
- Lokal: isi di `.env` atau `.env.local`.
- Vercel: atur di dashboard Vercel → **Settings → Environment Variables**, lalu redeploy.

Jangan nyimpan secrets sensitif di sini; ini hanya URL API publik.

---

## Scripts

```bash
npm run dev      # jalankan dev server Vite
npm run build    # typecheck (tsc -b) + build production
npm run preview  # preview hasil build
npm run lint     # eslint
npm run test     # vitest run
```

---

## Routing & Halaman

| Path | Akses | Keterangan |
|---|---|---|
| `/` | Publik | Landing page |
| `/register` | Publik | Pendaftaran karya expo |
| `/kiosk` | Publik | Kiosk penilaian (mahasiswa/dosen) |
| `/login` | Publik | Login admin |
| `/admin/dashboard` | Admin (JWT) | Dashboard statistik & chart |
| `/admin/teams` | Admin (JWT) | Manajemen tim/submission |
| `/admin/users` | Admin (JWT) | Manajemen user + import CSV |
| `/admin/recap` | Admin (JWT) | Rekap & ranking + export |

> Route admin diproteksi oleh `ProtectedRoute` (cek token/session di store). Token disimpan di `localStorage` key `zescore_token`.

---

## Alur Kiosk (Cara Kerja)

1. User buka `/kiosk`.
2. Sistem cek status kiosk ke backend (`/kiosk/status`). Jika ditutup, tampilkan pesan terkunci.
3. Penilai input NIM/NIDN (`/kiosk/check-identity`).
4. Pilih tim dari grid (`/kiosk/teams`).
5. Sistem cek kategori tersisa (`/kiosk/check-remaining`).
6. **Mahasiswa**: pilih kategori POSTER/PRODUCT lalu vote (`/kiosk/vote-student`).  
   - Total 2 voucher global (1 per kategori). Bisa dipakai di tim berbeda.
7. **Dosen**: input nilai 0–100 per kategori (`/kiosk/score-lecturer`).
8. Selesai → kembali ke pilih tim / reset sesuai kondisi.

UI menampilkan nama tim sebagai: **`NamaTim | NamaProject`** (jika project ada).

---

## Fitur Admin

### Dashboard
- Total tim, total vote, total assessor, rata-rata nilai.
- Chart bar nilai per stand & vote per stand.
- Pie distribusi partisipasi.
- Kontrol buka/tutup kiosk.
- Mode demo (aktif/nonaktif, seed, reset data demo).

### Manajemen Tim
- CRUD tim manual.
- Lihat submission pendaftaran masuk.
- Approve/Reject submission.
- Edit nomor stand.
- Hapus permanen (dengan konfirmasi).

### Manajemen Penilai (Users)
- CRUD user mahasiswa/dosen.
- **Import CSV/Excel**:
  - Pilih tipe: Mahasiswa / Dosen
  - Download template
  - Preview data
  - Validasi header
  - Duplikat (NIM/NIDN) otomatis dilewati + ditampilkan nama/ID-nya
  - Error per baris ditampilkan

### Rekap
- Ranking juara (berdasarkan nilai dosen).
- Favorit poster/product/overall (berdasarkan vote).
- Export Excel.

---

## Deploy ke Vercel (Recommended)

Frontend ZeScore dirancang untuk di-deploy di **Vercel** (bukan Docker/Nginx). Repo sudah menyertakan `vercel.json` untuk SPA rewrite.

### 1) Push ke GitHub
```bash
git add -A
git commit -m "chore: siap deploy vercel"
git push origin main
```

### 2) Import ke Vercel
- Login ke [vercel.com](https://vercel.com).
- **Add New Project → Import Git Repository** → pilih `zescore`.
- Pilih folder root = `zescore-frontend`.
- Framework preset: **Vite** (terdeteksi otomatis).

### 3) Set Environment Variable di Vercel
Di dashboard project Vercel:
- **Settings → Environment Variables**
- Tambahkan `VITE_API_BASE_URL` = `https://api.domain-anda.com/api/v1` (atau `http://localhost:3000/api/v1` untuk uji coba).
- Terapkan ke semua Environment (Production, Preview, Development).
- **Redeploy** Production.

### 4) Update rutin (via Git)
Setiap push ke branch `main` akan otomatis trigger redeploy di Vercel.  
Untuk versi stabil, gunakan tag:
```bash
git checkout v2.6.3
git push origin main
```

## Integrasi dengan Backend

Pastikan:
1. `VITE_API_BASE_URL` mengarah ke backend yang benar (`/api/v1`).
2. CORS backend mengizinkan origin frontend (domain/localhost).
3. Endpoint backend sudah up-to-date (mis. untuk fitur import CSV butuh backend v2.6.1+, tampilan nama project kiosk butuh backend v2.6.3+).

Kompatibilitas yang perlu diperhatikan:
- **v2.6.1**: fitur import CSV butuh endpoint backend `POST /admin/users/import`.
- **v2.6.3**: tampilan `NamaTim | NamaProject` butuh field `submission.productName` dari `GET /kiosk/teams`.

---

## Troubleshooting

### Halaman blank / error fetch API
- Cek `VITE_API_BASE_URL` di `.env` (dev) atau di env Vercel (production).
- Cek backend `/health`.
- Cek CORS backend.

### Login admin gagal
- Pastikan backend jalan.
- Pastikan seed/admin user ada.
- Cek response network di DevTools.

### Import CSV gagal
- Pastikan backend sudah >= v2.6.1.
- Pastikan header CSV persis sesuai template.
- Cek pesan error di modal.

### Nama project tidak muncul di kiosk
- Pastikan backend sudah >= v2.6.3 (endpoint `/kiosk/teams` menyertakan `submission.productName`).
- Tim manual/legacy tanpa submission memang hanya menampilkan nama tim.

### Setelah deploy, perubahan tidak muncul
- Pastikan redeploy di Vercel (atau build ulang `npm run build` jika static deploy).
- Clear cache browser / hard refresh (Ctrl+F5).

---

## Lisensi

Internal project Zetech / PT3 Expo.
