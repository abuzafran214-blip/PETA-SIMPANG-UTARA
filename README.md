# Atlas Pasaman — Koreksi Data

WebGIS statis untuk Nagari Simpang Utara dan Kecamatan Simpang Alahan Mati, Kabupaten Pasaman. Ekstrak seluruh arsip, lalu buka `index.html`. Tidak perlu instalasi. Peta dasar daring memerlukan internet; batas, titik, pencarian, dan kanvas Lokal tersedia tanpa internet.

- Empat poligon memakai geometri BIG. Status pada layer BIG: dua definitif, dua indikatif. Ini bukan peta legal.
- Peta tematik menggunakan statistik penduduk BPS tahun 2025 dan semester I 2026. Atribut KK, luas per nagari/jorong, kepadatan, dan persentase lahan yang belum terverifikasi tidak ditampilkan.
- Daftar jorong BPS tidak disertai garis batas. Garis jalan dan sungai buatan dikeluarkan; peta dasar daring tetap menyediakan konteks visual.
- 26 entri lokasi, 10 dipetakan: 3 titik registri Kemendikdasmen dan 7 pin publik. Pin bukan hasil survei. Entri tanpa pin tetap dapat dicari. Ekspor CSV memuat semua entri; ekspor titik GeoJSON hanya memuat lokasi bersumber.
- Alat ukur menghitung jumlah jarak antartitik, bukan rute atau waktu tempuh.

## Library peta

[Leaflet 1.9.4](https://github.com/Leaflet/Leaflet/tree/v1.9.4) dimuat dari `vendor/leaflet.js` dan `vendor/leaflet.css`, tanpa CDN atau instalasi npm. File JavaScript, CSS, dan ikon cocok dengan paket resmi `leaflet@1.9.4`. Lisensi: [BSD 2-Clause](vendor/LEAFLET-LICENSE.txt).

Rincian dan tautan sumber: [Catatan koreksi](KOREKSI-DATA.html). Untuk pembaruan data, sinkronkan `data/spatial-data.js` dengan empat GeoJSON. Urutan koordinat GeoJSON adalah bujur, lintang. Uji konsistensi: `python tests/check-data.py`.