#!/bin/sh
# Backup harian untuk docker-compose.prod.yml (service "backup").
# Setiap 10 menit dicek: bila sudah lewat jam BACKUP_JAM dan backup hari ini belum ada, buat:
#   /backup/db-YYYY-MM-DD.dump          (pg_dump format custom, dipulihkan dengan pg_restore)
#   /backup/lampiran-YYYY-MM-DD.tar.gz  (isi folder uploads: lampiran izin)
# Backup yang lebih tua dari BACKUP_SIMPAN_HARI dihapus. Cara memulihkan: docs/BACKUP-RESTORE.md.
# Backup manual (mis. sebelum update aplikasi): sh /backup.sh sekarang  → file diberi jam agar tidak menimpa.
set -u

JAM="${BACKUP_JAM:-1}"
SIMPAN_HARI="${BACKUP_SIMPAN_HARI:-14}"

buat_backup() {
  tanggal="${1:-$(date +%F)}"
  echo "[backup] mulai $(date '+%F %T')"
  # Saat instalasi baru, backend belum sempat membuat tabel: jangan simpan backup database kosong.
  if ! psql -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "select 1 from _prisma_migrations limit 1" >/dev/null 2>&1; then
    echo "[backup] tabel database belum ada, dicoba lagi nanti"
    return 1
  fi
  # Tulis ke file sementara dulu, agar file yang gagal setengah jalan tidak dianggap backup yang sah.
  if pg_dump -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f "/backup/db-$tanggal.dump.tmp"; then
    mv "/backup/db-$tanggal.dump.tmp" "/backup/db-$tanggal.dump"
  else
    echo "[backup] GAGAL: pg_dump"
    rm -f "/backup/db-$tanggal.dump.tmp"
    return 1
  fi
  tar -czf "/backup/lampiran-$tanggal.tar.gz" -C /data uploads
  find /backup -name 'db-*.dump' -mtime +"$SIMPAN_HARI" -delete
  find /backup -name 'lampiran-*.tar.gz' -mtime +"$SIMPAN_HARI" -delete
  echo "[backup] selesai: db-$tanggal.dump, lampiran-$tanggal.tar.gz"
}

if [ "${1:-}" = "sekarang" ]; then
  buat_backup "$(date +%F-%H%M)"
  exit $?
fi

while true; do
  jam_sekarang=$(date +%H | sed 's/^0//')
  if [ "${jam_sekarang:-0}" -ge "$JAM" ] && [ ! -f "/backup/db-$(date +%F).dump" ]; then
    buat_backup
  fi
  sleep 600
done
