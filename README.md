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
## Revisi 16 Desember 2026

Buka menu Layer pada HP untuk memilih peta dasar, mengukur, mengubah cakupan, mencetak, atau membuka layar penuh. Pilih Legenda untuk membaca simbol. Angka pada kelompok pin menunjukkan jumlah lokasi. Ketuk angka untuk memperbesar.

Pencarian menerima SDN 09, SD 9, SD Negeri 09 dan variasi ejaan ringan. Filter jorong menggunakan atribut yang tercatat. Entri yang belum diketahui jorongnya tetap tersedia melalui Semua jorong. Lokasi tanpa koordinat muncul ketika kategori, pencarian atau wilayah dipilih. Tombol Terdekat meminta izin lokasi dan mengurutkan pin menurut jarak lurus. Hapus GPS menghapus posisi dari peta. Arah perjalanan dibuka di Google Maps. Koreksi melalui email membuka draf yang perlu diperiksa pengguna.

Lingkaran penduduk menyatakan jumlah jiwa. Pusat lingkaran mewakili area nagari dan bukan titik permukiman. Untuk perkiraan luas, ketuk minimal tiga titik berurutan tanpa menyilangkan garis. Jarak mengikuti urutan titik. Luas menyertakan sisi penutup. Hasil tidak untuk penetapan batas.

Pada HTTPS atau localhost, buka Profil & Data dan tunggu pemberitahuan kesiapan luring sebelum memutus internet. Cache hanya mencakup aplikasi dan data bawaan. Citra, petunjuk arah dan sumber eksternal memerlukan internet. Naikkan versi cache di sw.js setiap memperbarui paket. Pertahankan struktur folder saat menerbitkan di GitHub Pages.

## Patokan revisi lanjutan

- Verifikasi 11 entri tanpa pin bersama nagari. Catat koordinat, foto dengan izin, nama resmi, kontak publik, jam layanan, tanggal dan sumber. Pastikan alamat administratif SD Negeri 09 sebelum mengubah statusnya.
- Validasi batas empat jorong dengan pemerintah nagari. Lengkapi KK, luas, penggunaan lahan dan kepadatan hanya setelah sumber tersedia. Pertahankan penjelasan status batas BIG.
- Prioritaskan survei kesehatan, UMKM, pertanian, fasilitas umum, infrastruktur, lingkungan, wisata dan program KKN. Gunakan sumber instansi untuk informasi bencana.
- Evaluasi saran pencarian otomatis, label peta dasar, QR, bahasa Minangkabau, tren penduduk, citra lintas waktu dan instalasi PWA.
- Uji perangkat fisik, jaringan lambat, akses keyboard, kontras, hasil cetak, impor dan ekspor. Catat tanggal pemutakhiran per dataset. Tetapkan operator dan pelatihan sebelum serah terima.
- Jalankan python tests/check-data.py sebelum publikasi. Perbarui uji dan bundel data bersama bila ada hasil survei baru.

## Peta dasar Minimalis

Minimalis menggambar jalan dan aliran air dari berkas lokal `data/minimalis.js` melalui kanvas Leaflet. Mode Lokal tetap menyediakan kisi koordinat. Setelah cache aplikasi siap, kedua mode dapat digunakan tanpa jaringan. Peta dasar daring lain tetap memerlukan koneksi.

Sumber geometri © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), diambil 16 Desember 2026 melalui [API peta](https://api.openstreetmap.org/api/0.6/map.json?bbox=100.06,-0.14,100.27,0.09). Ekstrak dalam `data/minimalis.js` tersedia di bawah [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Ekstrak hanya memuat garis terpilih, dikelompokkan menurut jenis dan dibulatkan ke enam desimal. Berkas tersebut tidak berisi profil kontributor.

Cakupan tampilan jalan dan aliran air dibatasi pada 100,06–100,27° BT dan 0,14° LS sampai 0,09° LU. Di luar cakupan, latar tetap polos. Jalur kecil muncul mulai zoom 14. Kelengkapan mengikuti data OpenStreetMap. Warna poligon dan status batas tetap mengikuti data BIG.

## Revisi 22 Desember 2026 — Persiapan survei KKN

- Tambahkan metadata rencana survei pada 11 kandidat tanpa pin di Simpang Utara (ID 05, 14, 11, 15, 06, 08, 02, 04, 16, 09, 12, urut prioritas). Tanggal adalah tanggal penyusunan/pembaruan rencana, bukan tanggal pelaksanaan atau hasil survei. Status konflik 05 dan 14 tetap; sepuluh pin bersumber dan empat poligon BIG tidak berubah.
- Detail lokasi tanpa pin dan unduhan CSV memuat status, urutan, uji pertama, dan tanggal pembaruan rencana. [Checklist survei](SURVEI-KKN.html) dapat dicetak dan tersedia dalam paket luring.
- Gambar 1 [jurnal STPN 2024](<https://jurnalmarcapada.stpn.ac.id/index.php/JM/article/download/65/89#page=4>) adalah referensi historis. Minta kantor wali nagari GIS terbaru yang disetujui, sumber serta izin penggunaan. Empat jorong tetap tanpa geometri.
- Cache aplikasi v3 menyertakan checklist. Tidak ada perubahan data penduduk, batas, atau koordinat. Rekap: 26 entri/10 pin total; 16 entri fokus/5 pin, 11 kandidat belum terverifikasi.
