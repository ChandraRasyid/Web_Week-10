# Student API

REST API data mahasiswa yang dibangun dengan **NestJS**, **PostgreSQL**, dan **Prisma ORM**.
Project ini merupakan lanjutan Tugas Week 9: penyimpanan data yang sebelumnya memakai array
kini diganti dengan database PostgreSQL sehingga data tetap tersimpan setelah server di-restart.

## Fitur

- CRUD lengkap untuk resource `students` (`GET`, `POST`, `PATCH`, `DELETE`).
- Validasi request dengan `class-validator` dan `ValidationPipe` global.
- Data permanen di PostgreSQL melalui Prisma Client.
- `PrismaService` sebagai provider global (connect/disconnect mengikuti lifecycle NestJS).
- Error Prisma `P2025` (record tidak ditemukan) diubah menjadi `NotFoundException` (404).
- Error Prisma `P2002` (email duplikat) diubah menjadi `ConflictException` (409).
- Bonus endpoint statistik: `GET /students/stats` (`count` + `groupBy` per jurusan).
- CORS diaktifkan untuk `http://localhost:5173` (frontend Vite).

## Teknologi

| Komponen | Versi |
| --- | --- |
| NestJS | 12 |
| Prisma ORM / Prisma Client | 7 |
| PostgreSQL | 16 |
| Driver adapter | `@prisma/adapter-pg` |
| Runtime | Node.js >= 20.19 (ESM) |
| Test | Vitest |

> Catatan: Prisma 7 menghasilkan Prisma Client sebagai kode TypeScript di
> `src/generated/prisma` (bukan di `node_modules`) dan memakai driver adapter `pg`.
> Folder tersebut di-`.gitignore`, jadi jalankan `npm run prisma:generate` setelah clone.

## Prasyarat

- Node.js >= 20.19
- PostgreSQL berjalan di `localhost:5432`

## Setup

1. Install dependency:

   ```bash
   npm install
   ```

2. Salin environment file lalu isi password PostgreSQL Anda:

   ```bash
   cp .env.example .env
   ```

   ```env
   DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/kampus?schema=public"
   PORT=3000
   ```

3. Buat database `kampus` (jika belum ada):

   ```bash
   psql -U postgres -c "CREATE DATABASE kampus;"
   ```

4. Jalankan migrasi awal dan generate Prisma Client:

   ```bash
   npm run prisma:migrate -- --name init
   npm run prisma:generate
   ```

   Perintah pertama membuat tabel `students` di database dan folder `prisma/migrations/`.
   Prisma 7 tidak lagi menjalankan `generate` otomatis setelah migrasi.

5. Jalankan server:

   ```bash
   npm run start:dev
   ```

   Server berjalan di `http://localhost:3000`.

6. (Opsional) Buka Prisma Studio untuk melihat isi tabel:

   ```bash
   npm run prisma:studio
   ```

## Struktur Project

```text
student-api/
├─ prisma/
│  ├─ schema.prisma          # model Student + @@map("students")
│  └─ migrations/            # hasil prisma migrate dev
├─ prisma.config.ts          # konfigurasi Prisma 7 (schema, migrations, DATABASE_URL)
├─ src/
│  ├─ generated/prisma/      # Prisma Client hasil generate (gitignored)
│  ├─ prisma/
│  │  ├─ prisma.module.ts    # module global
│  │  └─ prisma.service.ts   # PrismaService + driver adapter
│  ├─ students/
│  │  ├─ dto/                # CreateStudentDto, UpdateStudentDto
│  │  ├─ entities/           # tipe Student dari Prisma
│  │  ├─ students.controller.ts
│  │  ├─ students.module.ts
│  │  └─ students.service.ts # CRUD berbasis Prisma + mapping error P2025
│  ├─ app.module.ts
│  └─ main.ts                # ValidationPipe + CORS
├─ .env.example
└─ README.md
```

## Model Data

```prisma
model Student {
  id        String   @id @default(uuid()) @db.Uuid
  name      String
  email     String   @unique
  major     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("students")
}
```

## Endpoint

| Method | Route | Status | Keterangan |
| --- | --- | --- | --- |
| GET | `/students` | 200 | Semua mahasiswa, diurutkan dari yang terbaru |
| GET | `/students/stats` | 200 | Bonus: total mahasiswa + jumlah per jurusan |
| GET | `/students/:id` | 200 | Satu mahasiswa, 404 jika tidak ada |
| POST | `/students` | 201 | Membuat mahasiswa baru |
| PATCH | `/students/:id` | 200 | Mengubah sebagian field, 404 jika tidak ada |
| DELETE | `/students/:id` | 204 | Menghapus mahasiswa, tanpa body respons |

### Contoh request

```bash
# Create
curl -X POST http://localhost:3000/students \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Budi Santoso\",\"email\":\"budi@example.com\",\"major\":\"Informatika\"}"

# Read all
curl http://localhost:3000/students

# Read one
curl http://localhost:3000/students/<id>

# Update
curl -X PATCH http://localhost:3000/students/<id> \
  -H "Content-Type: application/json" \
  -d "{\"major\":\"Sistem Informasi\"}"

# Delete (response 204 tanpa body)
curl -i -X DELETE http://localhost:3000/students/<id>

# Statistik
curl http://localhost:3000/students/stats
```

Contoh respons `GET /students/stats`:

```json
{
  "total": 3,
  "perMajor": [
    { "major": "Informatika", "count": 2 },
    { "major": "Sistem Informasi", "count": 1 }
  ]
}
```

## CORS

`main.ts` mengaktifkan CORS hanya untuk frontend lokal:

```ts
app.enableCors({ origin: 'http://localhost:5173' });
```

**Mengapa request berhasil di REST client tetapi gagal di browser sebelum CORS dipasang?**
REST client (Postman/Insomnia/curl) tidak menerapkan *same-origin policy*, sedangkan browser
melakukannya. Saat halaman di `localhost:5173` memanggil API di `localhost:3000`, browser
menganggapnya *cross-origin* dan memblokir respons kecuali server mengirim header
`Access-Control-Allow-Origin`. Untuk request `DELETE`/`PATCH` dengan header khusus, browser
juga mengirim *preflight* `OPTIONS` yang harus dijawab server dengan status sukses. Dengan
`enableCors`, NestJS menambahkan header CORS dan menangani preflight tersebut.

Sebelum CORS dipasang, DevTools biasanya menampilkan:

```text
Access to fetch at 'http://localhost:3000/students' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
on the requested resource.
```

## Bukti Data Permanen

1. Tambahkan data dengan `POST /students`.
2. Hentikan server (`Ctrl+C`) lalu jalankan lagi `npm run start:dev`.
3. Panggil `GET /students` — data yang dibuat sebelumnya masih ada.
4. Cek `npx prisma studio` atau `SELECT * FROM students;` untuk memastikan data tersimpan di PostgreSQL.

## Pengujian

```bash
npm test        # unit test (PrismaService di-mock, tidak butuh database)
npm run lint    # oxlint
npm run build   # kompilasi TypeScript
```

## Troubleshooting

**`Drift detected` saat `prisma migrate dev`**

Biasanya database `kampus` sudah pernah dimigrasikan oleh project/folder lain, sehingga
riwayat migrasinya tidak cocok dengan folder `prisma/migrations` di project ini. Untuk database
development yang datanya boleh hilang:

```bash
npx prisma migrate reset --force
npm run prisma:migrate -- --name init
npm run prisma:generate
```

`migrate reset` menghapus seluruh isi schema `public`. Jangan jalankan pada database production.
Alternatif yang lebih aman: buat database baru (misalnya `kampus_week10`), ubah `DATABASE_URL`
di `.env`, lalu jalankan migrasi.

## Screenshot

Letakkan screenshot pengujian REST client / Prisma Studio di `docs/screenshots/`, misalnya:

- `docs/screenshots/01-migrate.png`
- `docs/screenshots/02-prisma-studio.png`
- `docs/screenshots/03-create.png`
- `docs/screenshots/04-get-all.png`
- `docs/screenshots/05-update.png`
- `docs/screenshots/06-delete-204.png`
- `docs/screenshots/07-data-after-restart.png`
