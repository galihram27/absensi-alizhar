# Backup & Restore (produksi)

Berlaku untuk instalasi Docker produksi ([INSTALASI.md](INSTALASI.md) bagian 2). Semua perintah dijalankan dari
akar proyek di server. Agar ringkas, contoh di bawah memakai singkatan:

```
DC = docker compose -f docker-compose.prod.yml --env-file .env.produksi
```

Ketik perintah lengkapnya, mis. `DC ps` berarti
`docker compose -f docker-compose.prod.yml --env-file .env.produksi ps`.

## Backup otomatis

Service `backup` (skrip `deploy/backup.sh`) membuat backup **sekali sehari** setelah jam `BACKUP_JAM`
(bawaan 01:00 WIB) ke folder `./backup` di server:

| File | Isi | Dipulihkan dengan |
|---|---|---|
| `db-YYYY-MM-DD.dump` | Seluruh database (format custom `pg_dump`) | `pg_restore` |
| `lampiran-YYYY-MM-DD.tar.gz` | Folder `uploads` (lampiran pengajuan izin) | `tar` |

Backup yang lebih tua dari `BACKUP_SIMPAN_HARI` (bawaan 14 hari) dihapus otomatis.

Periksa bahwa backup berjalan:

```
DC logs backup
```

Baris `[backup] selesai: db-…dump, lampiran-…tar.gz` berarti backup berhasil.

> **Simpan salinan di luar server.** Folder `./backup` ada di disk yang sama dengan database. Salin isinya secara
> berkala (mis. mingguan) ke penyimpanan lain: hard disk eksternal, NAS sekolah, atau Google Drive sekolah.
> File backup berisi data pribadi murid & orang tua — simpan di tempat yang aksesnya terbatas.

## Backup manual

Mis. sebelum memperbarui aplikasi:

```
DC exec backup sh /backup.sh sekarang
```

Nama file diberi jam (`db-2026-12-09-1130.dump`) sehingga tidak menimpa backup harian.

## Restore (memulihkan)

> Restore **mengganti seluruh isi database** dengan isi file backup. Semua perubahan setelah waktu backup hilang.
> Buat backup manual dulu bila kondisi sekarang masih mungkin dibutuhkan.

1. Pilih file backup, mis. `db-2026-12-09.dump` dan `lampiran-2026-12-09.tar.gz` di folder `./backup`.
   (Bila file berasal dari salinan di luar server, taruh dulu di folder `./backup`.)
2. Hentikan aplikasi agar tidak ada yang menulis data selama restore:
   ```
   DC stop backend web
   ```
3. Pulihkan database:
   ```
   DC exec backup pg_restore -h db -U <POSTGRES_USER> -d <POSTGRES_DB> --clean --if-exists /backup/db-2026-12-09.dump
   ```
   Ganti `<POSTGRES_USER>` dan `<POSTGRES_DB>` dengan nilai di `.env.produksi`.
4. Pulihkan lampiran izin:
   ```
   DC run --rm --no-deps --entrypoint "" -v ./backup:/backup backend sh -c "tar -xzf /backup/lampiran-2026-12-09.tar.gz -C /app"
   ```
5. Jalankan lagi aplikasi:
   ```
   DC start backend web
   ```
6. Login sebagai admin dan periksa data (mis. jumlah murid di Pengelolaan Data, pengajuan izin terbaru).

## Pindah server

Di server lama: buat backup manual. Di server baru: instal sesuai [INSTALASI.md](INSTALASI.md) langkah 1–4
(**tanpa** `seed:produksi`), salin kedua file backup ke `./backup`, lalu ikuti langkah restore di atas.
Gunakan `JWT_SECRET` yang sama bila pengguna tidak ingin login ulang.
