# MoodTune AI — Guided Music & Track Recommendation Assistant
Proyek Akademik AI, Kategori F: Recommendation System.

## Menjalankan
Butuh Node.js 20.19+ atau 22.12+.
```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Struktur
- `src/data/musicDataset.js` — 24 lagu, 4 atribut (1–10)
- `src/engine/recommender.js` — Weighted Scoring, Cosine Similarity, delta, penjelasan
- `src/engine/intent.js` — preset dan parser frasa Indonesia (berbasis aturan, bukan LLM)
- `src/services/spotifyService.js` — enrichment opsional
- `src/App.jsx` — UI dan chatbot

## Metode
Preferensi `U = [energi, fokus, hangat, santai]`, skala 1–10.
- **Weighted Scoring:** `w_i = u_i / Σu`, `S_j = Σ w_i·x_ji` (0–10).
- **Cosine:** `U·X / (|U|·|X|)`, ditampilkan ×10 dan persen.
- Seri diurutkan berdasarkan `id`.

## Dataset
Nilai atribut adalah penilaian subjektif penyusun, bukan data Spotify. Durasi perkiraan.
**Verifikasi sebelum dikumpulkan:** artis "Everlasting Love" diasumsikan Robert Knight, dan "Ghost" diasumsikan Justin Bieber.

## Keterbatasan (cantumkan di laporan)
1. Weighted Scoring menganggap semua atribut "makin tinggi makin baik". Energi rendah hanya mengecilkan bobot energi, tidak menghukum lagu berenergi tinggi. Pada preferensi Mellow tanpa filter kategori, *Weightless* menjadi nomor 1. Filter kategori mengatasinya.
2. Cosine hanya membandingkan arah vektor, bukan besarnya, dan skornya cenderung tinggi serta rapat.
3. Parser hanya mengenali kata kunci. Frasa setelah "jangan/tidak" diabaikan.

## 5 Skenario Uji (UAS)
Mulai tiap skenario 1–4 setelah klik Reset, metode Weighted Scoring.

| No | Input | Hasil yang diharapkan (Top 3) |
|----|-------|------------------------------|
| 1 | Preset *Chill Loyalist* | 5 lagu: Best Part 8.12, I DO 7.35, Every Summertime 6.85 |
| 2 | Preset *Mellow & Reflektif* | 8 lagu: Nanti Kita Seperti Ini 6.41, You'll Be in My Heart 6.41, The Only Exception 5.47 |
| 3 | Preset *Soft Pop Hangat* | 24 lagu: Best Part 7.31, I DO 7.15, Every Summertime 7.00 |
| 4 | Teks "cari yang tenang buat fokus" | 5 lagu: Weightless 8.07, Seasons 7.41, bonfire 7.19 |
| 5 | Preset *Soft Pop Hangat*, lalu ganti ke Cosine | Peaches, Every Summertime, Everlasting Love; tabel Before vs. After menampilkan perubahan rank |

## Sampul album tanpa Premium
Tanpa kredensial Spotify, aplikasi memakai iTunes Search API (`src/services/itunesService.js`): gratis, tanpa API key, butuh internet, dibatasi sekitar 20 request/menit. Sampul tampil hanya bila judul dan artis cocok. Offline: kembali ke mode lokal.

## Spotify (opsional, wajib untuk gambar album)
Dengan kredensial, Spotify menggantikan iTunes otomatis: sampul album pada Top 5 dan bagian "Temuan lain dari Spotify" (pencarian kata kunci sesuai preferensi, tidak dinilai). Endpoint `/recommendations` tidak dipakai karena tidak tersedia untuk app baru. Mode Development mensyaratkan pemilik app berlangganan Spotify Premium.
1. Buat app di https://developer.spotify.com/dashboard (cek syarat akun terbaru di sana).
2. Salin `.env.example` menjadi `.env`, isi `VITE_SPOTIFY_CLIENT_ID` dan `VITE_SPOTIFY_CLIENT_SECRET`.
3. Restart `npm run dev`, lalu klik badge **Mode Lokal Deterministik**.

Jika kredensial kosong, offline, atau kena rate limit, aplikasi kembali ke mode lokal.

> **Keamanan:** variabel `VITE_*` terbaca di browser. Jangan commit `.env`, dan jangan deploy publik (termasuk hasil `dist/`) dengan secret terisi.
