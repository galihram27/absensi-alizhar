# Image backend untuk produksi (docker-compose.prod.yml).
# Debian slim (bukan alpine) agar modul bcrypt & mesin Prisma langsung jalan tanpa kompilasi ulang.
FROM node:24-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependensi dipasang dulu agar lapisan ini di-cache selama package*.json tidak berubah.
# Termasuk devDependencies: server dijalankan dengan tsx dan migrasi dengan prisma CLI.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci && npm cache clean --force

COPY tsconfig.json ./
COPY src ./src

# Folder lampiran izin dipasang sebagai volume; pemiliknya user "node" agar server bisa menulis.
RUN mkdir -p uploads/izin && chown -R node:node /app/uploads
USER node

ENV NODE_ENV=production
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
EXPOSE 4000

# Migrasi database dijalankan setiap kali container mulai (aman diulang), lalu server dinyalakan.
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:produksi"]
