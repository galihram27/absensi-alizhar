---
name: frontend-design
description: Panduan desain & implementasi UI frontend Sistem Absensi Al-Izhar (React + Tailwind v4 + shadcn/ui). Gunakan SETIAP KALI membuat atau mengubah halaman, layout, komponen, atau styling di frontend/ — Login, shell portal (Admin, Guru Ampu, Guru Piket, Orang Tua termasuk mobile & bottom nav), dashboard, tabel, form absensi, timer pembinaan, pengajuan izin, modal, badge status kehadiran, kartu KPI, paginasi, lonceng notifikasi, empty state. Berisi alur kerja berbasis mockup, token warna, resep kelas Tailwind untuk pola yang berulang, dan checklist sebelum lapor.
---

# Frontend Design — Al-Izhar

Tampilan **mengikuti gambar di `high-fidelity-mockup/`**. Skill ini menjelaskan cara menerjemahkan mockup itu menjadi kode yang konsisten. Spesifikasi isi per halaman (kolom, teks, endpoint) ada di `PLAN.md` §2 (daftar mockup & pola per portal) dan fase terkait di §5 — baca itu juga.

## 1. Alur kerja (wajib, urut)

1. **Buka gambar mockup** halaman yang dikerjakan dengan tool Read (lihat tabel di bawah). Jangan mengandalkan ingatan atau deskripsi teks saja.
2. **Baca bagian halaman itu di `PLAN.md`** — label yang sengaja diubah dari desain (mis. "Username / NIK"), keputusan default, dan pertanyaan terbuka.
3. **Pecah halaman jadi pola bersama** (bagian 4) sebelum menulis JSX. Pakai ulang komponen di `components/` yang sudah ada; buat komponen bersama baru hanya jika polanya muncul di ≥ 2 halaman.
4. Bangun dengan **token** (bagian 3), bukan hex.
5. Bagian yang tidak tergambar (modal, empty state, error, loading, mobile) → ikuti gaya mockup terdekat dan beri komentar `// TODO(desain): ...`.
6. Jalankan checklist (bagian 7), lalu laporkan selisih yang tersisa terhadap mockup.

| Halaman | Mockup | Rute |
|---|---|---|
| Login (desktop / mobile) | `Login.png` / `Login - Mobile.png` | `/login` |
| Dashboard Admin | `Admin - Dashboard.png` | `/admin` |
| Pengelolaan Data Siswa | `Admin - Pengelolaan Data.png` | `/admin/data` |
| Data Orang Tua | `Admin - Data Orang Tua.png` | `/admin/orang-tua` |
| Kelola Akun | `Admin - Kelola Akun.png` | `/admin/akun` |
| Laporan | `Laporan Presensi.png` | `/admin/laporan` |
| Guru Ampu: Dashboard / Jadwal / Absensi / Riwayat | `Guru Ampu - Dashboard.png`, `- Jadwal Mengajar.png`, `- Absensi Pelajaran.png`, `- Riwayat Absensi.png` | `/guru`, `/guru/jadwal`, `/guru/absensi/:idJadwal`, `/guru/riwayat` |
| Guru Piket: Dashboard / Catat / Riwayat | `Guru Piket -Dashboard.png`, `Guru Piket - Catat Keterlambatan.png`, `Guru Piket - Riwayat & Pembinaan.png` | `/piket`, `/piket/catat`, `/piket/riwayat` |
| Orang Tua: Dashboard (desktop / mobile) | `Orang Tua Dashboard.png` / `MOBILE VIEWPORT CONTAINER_ 390px x 844px.png` | `/orang-tua` |
| Orang Tua: Kehadiran & Presensi | `Orang Tua - Kehadiran & Presensi.png` / `…-1.png` (mobile) | `/orang-tua/kehadiran` |
| Orang Tua: Riwayat Presensi | `Orang Tua - Riwayat Presensi.png` / `…-1.png` (mobile) | `/orang-tua/riwayat` |
| Orang Tua: Pengajuan Izin | `Orang Tua - Pengajuan Izin.png` / `…-1.png` (mobile) | `/orang-tua/izin` |

File berakhiran `-1.png` dan `MOBILE VIEWPORT…` adalah versi **mobile 390px**: bandingkan keduanya untuk halaman Orang Tua.

Nama orang & angka di mockup hanya contoh: jangan di-hardcode, selalu dari API.

### Ciri tiap portal
- **Admin**: sidebar "Panel Admin", profil nama + "Administrator", tombol "Keluar" polos.
- **Guru Ampu**: sidebar "Panel Guru"; profil nama + mapel + chip mono "NIP: …"; tombol "Keluar Portal" berlatar hijau terang; header "Portal Akademik Presensi Guru Ampu" dengan chip T.A. di sebelah judul; lonceng bertitik merah.
- **Guru Piket**: sidebar "Panel Guru Piket"; header "Portal Guru Piket Kedisiplinan" + chip tanggal di kanan; kartu KPI bergaris tepi penuh berwarna (merah/ungu/biru/oranye); countdown pembinaan ungu/oranye dengan progress bar.
- **Orang Tua**: sidebar "Portal Orang Tua" + badge kuning "SMP"; profil inisial dalam lingkaran kuning + "Wali {anak} {kelas}"; header kanan avatar inisial + nama + "Orang Tua Siswa". Mobile: header hijau + bottom nav (Dashboard, Presensi, Riwayat, Ajukan Izin; item aktif hijau dengan garis atas).
- **Login baru**: panel kiri hijau tua berpola garis halus + kartu info transparan; kanan latar abu dengan kartu putih "Masuk ke Portal". Tidak ada foto.

## 2. Aturan tetap

- **Bahasa Indonesia** untuk semua teks UI, placeholder, toast, pesan error, `aria-label`.
- **Jangan hardcode warna** (`#277A45`, `bg-[#...]`, `text-green-700`). Semua lewat token di `src/index.css`. Jika butuh warna baru → tambah token di `:root` + `@theme inline`, beri nama semantik.
- Komponen dasar dari **shadcn/ui** (`components/ui/`). Tambah dengan `npx shadcn@latest add <nama>` dari folder `frontend/`. Boleh menyesuaikan kelasnya agar cocok mockup.
- Ikon: **`lucide-react`**, gaya outline, `size-4`/`size-5`, `strokeWidth` bawaan.
- Halaman tidak memanggil axios langsung → `services/`. Data dengan `useEffect` + `useState`.
- Tanggal/jam selalu Asia/Jakarta, format Indonesia: "Senin, 16 November 2026", "16 Nov 2026", "07:15 WIB", "Hari ini, 07:15 WIB", "Kemarin, 19:22 WIB". Taruh formatter di `lib/format.ts`, jangan diulang per halaman.
- Angka: `toLocaleString('id-ID')`; persen satu desimal dengan koma ("97,5%").
- NIK tidak pernah tampil utuh di tabel/daftar (`3171********0001`).
- Tidak ada Socket.IO: label "Live Update"/"Real-time" = muat ulang tiap 60 detik.

## 3. Token (dari `src/index.css`)

| Token (kelas Tailwind) | Pakai untuk |
|---|---|
| `bg-primary` / `text-primary` / `text-primary-foreground` | tombol utama, tab/chip aktif, paginasi aktif, teks eyebrow, progress bar |
| `bg-surface` | latar area kerja di belakang kartu |
| `bg-card` | kartu putih |
| `bg-muted` / `text-muted-foreground` | baris tabel, search bar, dropdown, tombol sekunder abu; teks sekunder |
| `bg-sidebar`, `text-sidebar-foreground`, `bg-sidebar-accent`, `border-sidebar-border` | sidebar admin |
| `border-accent-green`, `border-accent-purple`, `border-accent-red` | garis atas kartu KPI (Data Orang Tua), status peringatan |
| `bg-badge-aktif text-badge-aktif-foreground` | badge Aktif, chip "Live Update", chip T.A., chip "100% Terdaftar" |
| `bg-badge-nonaktif text-badge-nonaktif-foreground` | badge Nonaktif |
| `bg-badge-guru/-orang-tua/-admin` (+ `-foreground`) | sisa dari rencana lama; mockup Kelola Akun memakai **teks biasa** untuk role |
| `text-destructive` / `bg-destructive` | error, tombol hapus |

Token yang **belum ada** tapi dibutuhkan mockup — tambahkan di Fase 4 (sekali untuk semua portal):
- `status-hadir` (hijau), `status-terlambat` (oranye), `status-izin` (kuning/amber), `status-sakit` (amber), `status-alfa` (merah), `status-menunggu` (abu) — masing-masing dengan `-foreground` untuk teks di atas latar mudanya.
- `badge-peringatan` (kuning muda: "5 Kasus", "Perlu Perhatian", "Menunggu Verifikasi") dan `badge-bahaya` (merah muda: Terlambat ≥ 5, "Rendah", "Panggilan Ortu").
- `accent-yellow` & `accent-blue` untuk garis atas KPI Orang Tua/Guru Piket.

Font: **Plus Jakarta Sans** (400/500/600/700) sudah global (mockup 2.0; jarak kata dilonggarkan di `index.css`). Judul `font-bold`/`font-semibold`, isi regular.

## 4. Resep pola bersama

Ini titik awal yang mendekati mockup — sesuaikan setelah membandingkan dengan gambar.

### Shell admin (`components/layout/`)
- `AdminLayout`: `flex min-h-screen bg-surface` → `AdminSidebar` (`w-66 shrink-0 bg-sidebar text-sidebar-foreground flex flex-col`) + kolom kanan (`flex-1 min-w-0`) berisi `AdminHeader` lalu `<main className="p-8">`.
- Sidebar: header ikon topi wisuda dalam lingkaran bergaris putih + "Al-Izhar" (bold) / "Panel Admin" (kecil); `border-b border-sidebar-border`. Item menu: `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium`; aktif: `bg-sidebar-accent border border-white/70 font-semibold` (pakai `NavLink`). Bawah: `border-t border-sidebar-border`, kartu profil (avatar bulat `bg-sidebar-accent`, nama semibold, jabatan `text-xs opacity-80`), lalu tombol "Keluar" berikon `LogOut`.
- Header: `flex items-center justify-between bg-card px-8 py-4 border-b`. Kiri: "SMP Islam Al-Izhar Pondok Labu" (`text-lg font-semibold`) + "Sistem Pemantauan Presensi Real-Time Peserta Didik" (`text-xs text-muted-foreground`). Kanan: chip T.A. (`rounded-full bg-badge-aktif text-badge-aktif-foreground px-4 py-1 text-xs font-medium`), ikon `Bell`, avatar bulat `bg-primary text-primary-foreground size-10`.
- Mobile (< 1024px): sidebar jadi drawer (shadcn `Sheet`) + tombol hamburger di header.

### Kepala halaman (`PageHeader`)
```
[EYEBROW • konteks kecil]                       [chip tanggal] [aksi sekunder] [aksi utama]
Judul Halaman
Sub-judul abu
```
- Eyebrow: `text-xs font-semibold uppercase tracking-wide text-primary`; varian chip: `rounded bg-badge-aktif px-2 py-0.5`. Konteks setelah `•`: `text-xs text-muted-foreground`.
- Judul `text-3xl font-semibold`, sub `text-muted-foreground`.
- Chip tanggal: `inline-flex items-center gap-2 rounded-lg bg-card px-4 py-2 text-sm font-medium shadow-sm` + ikon `CalendarDays text-primary`.
- Props: `eyebrow`, `konteks?`, `judul`, `subjudul`, `tampilkanTanggal?`, `aksi?: ReactNode`.

### Kartu
- `rounded-xl bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)]` (bayangan sangat halus). Judul kartu `text-lg font-semibold`, sub `text-xs text-muted-foreground`.
- **Kartu KPI** (`StatCard`): label kecil (uppercase di Kelola Akun, normal di Data Orang Tua), angka `text-4xl font-semibold`, ikon di kanan atas (kadang dalam kotak `rounded-xl bg-badge-aktif p-3`). Varian aksen: `border-t-8 border-accent-green` dan sudut tetap membulat.

### Filter bar
- Dibungkus kartu `p-4 flex gap-3`.
- Search: `relative flex-1` + ikon `Search` absolut kiri + input `h-11 w-full rounded-xl bg-muted pl-11 border-0`.
- Dropdown (shadcn `Select`): trigger `h-11 rounded-xl bg-muted border-0 px-4 font-medium`.

### Tabel (`DataTable` sederhana, bukan grid shadcn polos)
- Header: `text-xs font-semibold uppercase tracking-wide text-muted-foreground`, tanpa latar (Pengelolaan Data/Laporan memakai header berlatar `bg-surface`; cek mockup).
- Baris: tiap baris tampil sebagai blok `bg-muted rounded-xl`, jarak antar baris ±8px → pakai `border-separate border-spacing-y-2` pada `<table>` dan `rounded-l-xl`/`rounded-r-xl` di sel pertama/terakhir.
- Kolom NO dua digit: `String(i + 1 + offset).padStart(2, '0')`.
- Sel nama dua baris: nama `font-semibold`, sub (email/NIS) `text-xs text-muted-foreground`.
- Aksi: tombol kecil putih `bg-card rounded-lg px-3 py-1.5 text-sm` berikon (`Pencil` "Edit", `RotateCcw` "Reset Password"); aksi utama baris hijau (`bg-primary`, mis. "Hubungi").
- Chip anak terhubung: `inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium` + titik `size-2 rounded-full bg-primary`.
- Progress bar: track `h-2 rounded-full bg-muted`, isi `bg-primary`.

### Paginasi (`Pagination`)
- Kiri: "Menampilkan **1–6** dari **148** {satuan}" (`text-sm text-muted-foreground`, angka `font-semibold text-foreground`). Satuan per halaman: "akun pengguna", "data wali murid", "rombel".
- Kanan: `‹ Sebelumnya` · nomor halaman (maks 3 + `…` + terakhir) · `Berikutnya ›`. Tombol `size-9 rounded-lg bg-muted`; aktif `bg-primary text-primary-foreground`. Nonaktifkan Sebelumnya/Berikutnya di ujung.

### Badge & chip
- Dasar: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium`.
- Status: Aktif `bg-badge-aktif text-badge-aktif-foreground`; Nonaktif `bg-badge-nonaktif text-badge-nonaktif-foreground`.
- Satu komponen `StatusBadge status="AKTIF" | "NONAKTIF"`, jangan menulis ulang kelas per halaman.

### Tab & chip pilihan (Pengelolaan Data)
- Tab tingkat: `rounded-xl px-5 py-2.5 font-medium bg-muted`; aktif `bg-primary text-primary-foreground`.
- Chip rombel bulat: `size-10 rounded-full bg-muted font-medium`; aktif `bg-primary text-primary-foreground`.

### Login (`Login.png`, `Login - Mobile.png`)
- Desktop: `grid lg:grid-cols-[40%_1fr] min-h-screen`. Kiri `bg-primary text-primary-foreground` (hijau tua) + pola garis/heksagon tipis (SVG `opacity-10`): chip T.A. (titik kuning), eyebrow kapital kecil, ikon logo dalam kotak membulat + judul sekolah `text-3xl font-bold`, paragraf `text-white/80`, dua kartu info `rounded-xl bg-white/10 border border-white/15 p-4` dengan chip di kanan, alamat kecil di bawah di atas garis `border-white/15`.
- Kanan `bg-surface`: baris atas (teks kecil kiri, chip putih kanan), kartu `max-w-md rounded-2xl bg-card p-8 shadow-sm` di tengah: judul `text-2xl font-bold`, sub `text-sm text-muted-foreground`, input `h-11 rounded-lg bg-muted/60 border`, ikon mata di dalam input untuk lihat/sembunyikan kata sandi (tautan teks "Lihat" dihapus atas permintaan user), checkbox "Ingat perangkat ini", tautan "Lupa kata sandi?", tombol `h-11 w-full rounded-lg bg-primary font-semibold`, footer kartu dipisah `border-t`. Footer halaman kecil abu.
- Mobile (< 1024px): panel kiri disembunyikan; header hijau (`rounded-b-3xl`, chip "SMP • Pondok Labu" + chip T.A. kuning, logo + nama sekolah), kartu login `-mt-8` menimpa header.
- Logo dari `src/assets/` (ekspor Figma). Belum ada → ikon `GraduationCap` dalam kotak membulat + `TODO(desain)`.

### Status kehadiran (`StatusKehadiranBadge`)
- Satu komponen untuk semua portal: `status = "HADIR" | "HADIR_TERLAMBAT" | "IZIN" | "SAKIT" | "ALFA" | "MENUNGGU"` → badge `rounded-full px-2.5 py-0.5 text-xs font-medium` + titik warna, label "Hadir", "Hadir Terlambat", "Izin", "Sakit", "Tidak Hadir"/"Alfa" (ikuti teks mockup halaman itu), "Menunggu".
- Legenda warna ("KETERANGAN WARNA STATUS" / "KODE WARNA SRS") memakai titik `size-2 rounded-full` dengan token yang sama.

### Tombol pilihan presensi (Absensi Pelajaran)
- Grup 4 tombol `h-9 w-20 rounded-md border bg-card text-sm`; terpilih: Hadir `bg-primary text-primary-foreground`, Izin/Sakit `bg-status-izin/20 border-status-izin text-status-izin-foreground`, Alfa `bg-status-alfa/15 border-status-alfa text-status-alfa`. Baris murid non-hadir diberi latar tipis warna statusnya. Gunakan `role="radiogroup"` + `aria-checked`.

### Timer pembinaan (Guru Piket)
- Hitung sisa = `pembinaanMulai + 20 menit − (Date.now() + selisihServer)`; render `mm:ss` `font-bold tabular-nums text-accent-purple` + progress bar ungu. Saat ≤ 0 tampilkan badge "Pembinaan Selesai" tanpa menunggu respons server.

## 5. State yang tidak ada di mockup

- **Loading**: skeleton (`components/ui/skeleton`) berbentuk sama dengan konten (baris tabel abu, angka KPI). Tombol submit: disable + ikon `Loader2 animate-spin` + teks tetap.
- **Kosong**: di dalam kartu tabel, ikon abu besar + "Belum ada data {objek}" + saran tindakan bila relevan ("Coba ubah kata kunci pencarian").
- **Error muat data**: kotak `rounded-xl bg-destructive/10 text-destructive p-4` + tombol "Coba lagi".
- **Toast**: sukses/gagal untuk setiap aksi tulis (shadcn `sonner`). Kalimat singkat: "Akun berhasil dibuat.", "Gagal menyimpan data."
- **Modal** (shadcn `Dialog`): judul `text-xl font-semibold`, input bergaya sama dengan halaman (`rounded-xl`), tombol kanan bawah: "Batal" (abu) + aksi (hijau; merah untuk hapus). Konfirmasi hapus/reset wajib menyebut nama objek.

## 6. Responsif & aksesibilitas

- Target utama desktop 1440px (ukuran mockup); minimal rapi di 768px. Tabel lebar → `overflow-x-auto` di dalam kartu, jangan memaksa kolom menyempit sampai teks patah per huruf.
- Setiap input punya `<label htmlFor>`; tombol ikon saja wajib `aria-label`.
- Fokus terlihat: jangan hapus `outline`/`ring` bawaan; pakai `focus-visible:ring-2 ring-ring`.
- Kontras teks di atas badge/sidebar cukup (teks putih di `bg-primary`, teks gelap di badge muda).
- Klik area: tombol & item menu minimal 40px tinggi.

## 7. Checklist sebelum lapor fase

- [ ] Halaman sudah dibandingkan berdampingan dengan gambar mockup di lebar 1440px (tata letak, urutan, teks, warna, jarak).
- [ ] Tidak ada hex/warna Tailwind mentah di komponen: `grep -rnE "#[0-9a-fA-F]{3,6}|\[(#|rgb)|(green|red|blue|purple|orange|gray|slate)-[0-9]{2,3}" frontend/src --include=*.tsx`.
- [ ] Semua teks Bahasa Indonesia; label yang sengaja beda dari mockup sesuai `PLAN.md`.
- [ ] State loading, kosong, error, dan toast ada.
- [ ] Data dari API (bukan angka/nama contoh mockup).
- [ ] Rapi di 768px; drawer sidebar berfungsi di mobile.
- [ ] `npx tsc --noEmit` dan `npm run build` di `frontend/` lulus.
- [ ] Bagian tanpa desain diberi `// TODO(desain): ...` dan disebut di laporan fase.
