# Panduan Update Frontend ZeScore di Server

## Versi Baru: v2.6.1
- **Fitur baru**: Import CSV/Excel untuk Mahasiswa & Dosen di halaman Manajemen Penilai
- **Komponen baru**: `CsvImportModal` dengan preview, validasi, dan detail hasil import

---

## 1. Pull Kode Terbaru

```bash
cd /path/to/zescore-frontend
git fetch origin
git checkout main
git pull origin main
# atau checkout tag spesifik:
git checkout v2.6.1
```

---

## 2. Install Dependencies

```bash
npm ci
# atau
npm install
```

> **Catatan**: Tidak ada dependency baru — `xlsx` sudah terinstall sejak export Excel di TeamPage.

---

## 3. Build Production

```bash
npm run build
```

Output di folder `dist/`. Pastikan tidak ada error TypeScript/ESLint.

---

## 4. Deploy

### Static Hosting (Nginx, Apache, Vercel, Netlify, Cloudflare Pages):
```bash
# Copy folder dist ke web root
cp -r dist/* /var/www/zescore/
# atau deploy ke Vercel:
vercel --prod
```

### Docker:
```bash
docker compose down
docker compose build --no-cache
docker compose up -d
```

---

## 5. Verifikasi Fitur Baru

1. Buka halaman admin → **Manajemen Penilai**
2. Klik tombol **Import CSV** (hijau)
3. Pilih jenis: **Mahasiswa** atau **Dosen**
4. Klik **Download Template CSV** untuk dapat format yang benar
5. Isi file CSV, upload via drag/drop atau klik
6. Preview 10 baris pertama akan tampil
7. Klik **Import Data**
7. Hasil akan menampilkan:
   - Jumlah data baru diimport
   - Daftar yang dilewati (sudah ada) dengan nama & ID
   - Error per baris (jika ada)

---

## 6. Template CSV yang Didukung

### Mahasiswa
| No. | Nama | NIM |
|-----|------|-----|
| 1 | Budi Santoso | 2111001 |
| 2 | Siti Aminah | 2111002 |

### Dosen
| DOSEN | KODE | NIK/NIP | NIDN | EMAIL |
|-------|------|---------|------|-------|
| Dr. Budi Santoso | DS001 | 197001012000121001 | 123456789 | budi@univ.ac.id |
| Prof. Siti Aminah | DS002 | 197502022001232002 | 987654321 | siti@univ.ac.id |

> **Penting**: Header harus **persis sama** (case-sensitive, spasi, simbol). Gunakan template download agar tidak salah.

---

## 7. Rollback (Jika Ada Masalah)

```bash
git checkout v2.6.0
npm ci
npm run build
# redeploy dist/
```

---

## 8. Checklist Post-Deploy

- [ ] `npm run build` berhasil
- [ ] `npm run lint` bersih (hanya warning KioskScoreDosen yang pre-existing)
- [ ] Halaman Manajemen Penilai load normal
- [ ] Tombol Import CSV muncul & modal terbuka
- [ ] Download template mahasiswa & dosen bekerja
- [ ] Upload CSV valid → preview tampil
- [ ] Import data baru → sukses, user muncul di tabel
- [ ] Import duplikat → diskip, notifikasi nama yang sudah ada muncul
- [ ] Import data error (NIM/Nama kosong) → error per baris ditampilkan

---

## Catatan Teknis

- File CSV/Excel dibaca di **browser** (client-side) via `xlsx` library
- Preview hanya 10 baris pertama, tapi import memproses **semua baris**
- Duplicate check dilakukan dengan **fetch ke API `/admin/users`** sebelum import (case-insensitive)
- Import dilakukan **sequential** (satu per satu) ke endpoint backend
- Toast notification muncul setelah import selesai