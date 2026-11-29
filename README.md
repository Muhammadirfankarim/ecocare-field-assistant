# HyCare — Sistem Survei Gedung Berbasis Lantai (PT EcoCare Indo Pasifik Tbk)

Aplikasi asisten survei lapangan (**Survey of Premises**) berbasis **Lantai & Ruangan** untuk tim Sales EcoCare Hygiene. Menggantikan sistem Area 1–4 dengan pencatatan presisi per nomor lantai (hingga 200 lantai + lantai khusus `B3–B1`, `LG`, `GF`, `MZ`, `RF`), pemecahan sub-zona SOP toilet, tabel interaktif, grafik analitik, sinkronisasi lintas laptop via Cloud + LocalStorage, serta export **Excel (`.xlsx`)** dan **CSV (`.csv`)**.

---

## Fitur Utama

1. **Pendataan Berbasis Lantai (Floor-Based Survey)**:
   - Input **Nama Gedung** & **Jumlah Lantai** (`1–200`), lalu otomatis muncul dropdown lantai `1..N` beserta status keterisian tiap lantai.
   - Mendukung survei parsial gedung tinggi (misal hanya mengisi `Lantai 1`, `Lantai 24`, dan `Lantai 26`) serta fitur **Salin dari Lantai Lain**.
2. **Detail Ruangan, Parameter Diagnostik SOP & Pemecahan Zona Toilet**:
   - Ruangan dapat dinamai hingga detail spesifik (misal `RUANG MEETING - RUANG MAWAR`, `RUANG KONSULTASI - I`).
   - Toilet mendukung pemecahan zona SOP: **Men Room**, **Women Room**, **Toilet Disabilitas**, **Toilet Unisex**, **Toilet VIP**, dan **Area Wastafel** (termasuk tombol **Pecah Zona**).
   - Setiap ruangan dilengkapi wizard **Parameter SOP** standar EcoCare (kondisi pipa `EST` vs `EDST` + peringatan marmer/tanpa bor, tipe sabun wastafel `ESD` / `EFS` / `Auto Soap`, pengering tangan `EMD` vs `EHD`, sanitary bin `ESBD` vs `ESB`, coverage scenting `100–5.000 m³`, lalat pantry `EFL`, serta shower soap 2-in-1) sehingga pemilihan unit dilakukan **sesuai standar, bukan asumsi**.
   - Dilengkapi **24 Katalog Unit EcoCare** (`SCENT AIR D300`, `LCD`, `ESD`, `ETD`, `EMD`, `EST`, `EDST`, `ESBD`, `ESB`, `ESC`, `EFS`, `AUTO SOAP`, `EHD`, `EAF`, `EWB`, `EMB`, `EHS`, `EDM`, `EFL`, `SCENT A80`, `SCENT S3000`, `SCENT B5000`, `URINAL SCREEN`, `SHOWER SOAP`).
3. **Tabel Interaktif, Insight Unit & Grafik Analitik**:
   - Tabel web interaktif bergaya **SURVEY OF PREMISES** dengan edit angka langsung di sel, filter lantai, pencarian lokasi, dan kolom `KET`.
   - Kartu **Penjelasan & Insight Unit** + **Kamus Lengkap 24 Unit EcoCare** di bawah tabel.
   - **4 KPI Cards & 3 Grafik (Recharts)**: Distribusi Unit per Lantai (Stacked Bar), Peringkat Kebutuhan per Jenis Unit, dan Donut Komposisi (Kategori Produk / Tipe Ruangan).
4. **Export Excel (`.xlsx`) & CSV (`.csv`) Siap Pakai**:
   - **Sheet 1 (`SURVEY OF PREMISES`)**: Format tabel hijau EcoCare lengkap dengan formula `=SUM(...)`, baris buffer edit manual, baris `TOTAL`, dan blok ringkasan bawah (`=+D...`) beserta penjelasan tiap unit.
   - **Sheet 2 (`REKAP PER LANTAI`)** & **Sheet 3 (`PENJELASAN & SOP UNIT`)**.
5. **Tahan Refresh (LocalStorage Auto-Save) & Sinkron Lintas Laptop (Supabase Realtime)**:
   - Draft aktif tersimpan otomatis di `localStorage` sehingga tidak hilang saat browser di-refresh.
   - Data tersimpan otomatis tersinkron ke **Supabase Cloud** secara real-time antar laptop (Laptop 1 & Laptop 2), dilengkapi mode offline + Backup/Import JSON.

---

## Cara Menjalankan

```bash
npm install
npm test
npm run dev
```

Buka `http://localhost:3000`.

### Konfigurasi Cloud Sync Lintas Laptop
Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase Anda (`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Untuk deployment produksi (misal Vercel), tambahkan kedua variabel tersebut di **Environment Variables** proyek Vercel Anda agar Laptop 1 dan Laptop 2 selalu tersinkron.
