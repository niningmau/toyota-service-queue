# Toyota ServiceQueue

Prototipe aplikasi web sistem antrean dan *booking* servis bengkel berbasis peran (*role-based access control*) yang dibangun menggunakan Next.js, TypeScript, dan Prisma ORM.

> **Catatan:** Aplikasi ini dibuat sebagai prototipe akademik / studi kasus UAS mata kuliah AI dalam Bisnis, bukan situs resmi Toyota.

## Fitur Utama
- **Halaman Publik (`/`, `/login`):** *Landing page* bertema *showroom* digital yang responsif dan halaman autentikasi pengguna.
- **Role-Based Access Control (Middleware):** Memisahkan akses antara halaman publik dan halaman terproteksi (`/admin`, `/customer`, dan *endpoint* API).
- **Panel Customer (`/customer`):** Melihat layanan dan mengelola *booking* serta status antrean servis pelanggan.
- **Panel Admin (`/admin`, `/admin/bookings`):** Memantau dan mengelola antrean serta *booking* servis bengkel.

## Cara Instalasi & Menjalankan di Lokal
1. **Clone repositori:**
   ```bash
   git clone https://github.com/niningmau/toyota-service-queue.git
   cd toyota-service-queue
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Setup database & data awal (seed):**
   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

## Verifikasi Tipe TypeScript
```bash
npx tsc --noEmit --incremental false
```
