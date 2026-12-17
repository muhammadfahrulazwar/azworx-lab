# AZWORX LAB V1 — Paket Perencanaan

**Untuk:** Muhammad Fahrul Azwar (Founder, AZWORXSCIENCE)  
**Tanggal:** 17 Desember 2026 · **Revisi:** 0.1  
**Status:** USULAN — MENUNGGU PERSETUJUAN PENDIRI.

AZWORX LAB dirancang sebagai laboratorium sains virtual open-source. Modul pertama, **Mekanika Orbit**, menjadi fondasi eksperimen yang interaktif dan dapat direproduksi. Enam dokumen teknis menggunakan bahasa Inggris agar dapat langsung dipersiapkan untuk repositori open-source internasional. Ringkasan ini berbahasa Indonesia untuk memudahkan peninjauan.

## Daftar dokumen utama

| Dokumen | Tujuan |
|---|---|
| [01 — Product Requirements Document](01-Product-Requirements-Document.md) | Sasaran produk, pengguna, alur, 14 persyaratan utama, batas MVP dan keputusan. |
| [02 — Scientific Specification](02-Scientific-Specification.md) | Gravitasi Newtonian dua benda, satuan, persamaan, metode numerik, preset, batas model dan rujukan ilmiah. |
| [03 — Technical Architecture](03-Technical-Architecture.md) | Arsitektur web lokal, pembagian modul, state, worker, data, kontrol, deployment dan penanganan kesalahan. |
| [04 — UI/UX Specification](04-UI-UX-Specification.md) | Wireframe desktop/mobile, tema, token visual, komponen, kondisi kosong/error dan aksesibilitas. |
| [05 — Development Roadmap](05-Development-Roadmap.md) | Tahapan, estimasi, risiko, checklist dan persetujuan tiap gate. |
| [06 — Testing and Validation Plan](06-Testing-and-Validation-Plan.md) | Oracle analitik independen, 12 uji ilmiah, 12 uji produk, lingkungan uji, performa, bukti dan kriteria rilis. |

## Keputusan yang diusulkan

| ID | Rekomendasi |
|---|---|
| D1 | Dua benda dengan massa bernilai positif sebagai parameter dan kerangka pusat massa; simulasi dua dimensi, bukan model tata surya aktual. |
| D2 | Aplikasi web statis berbasis TypeScript, React, Vite dan Canvas 2D; komputasi lokal, satu Web Worker, tanpa backend atau API berbayar. |
| D3 | Velocity Verlet langkah tetap dengan penskalaan tak berdimensi untuk perhitungan. Batas pendekatan eksplisit; validasi energi, momentum sudut, posisi, periode, konvergensi. |
| D4 | UI berbahasa Indonesia, konsol ilmiah yang bersih, desktop/mobile dan pilihan terang/gelap/sistem. |
| D5 | Enam preset idealisasi; parameter massa A/B, jarak awal, kelajuan dan arah relatif; jejak aktual dan prediksi analitik; kontrol waktu, pause, step, ulangi; ekspor pengaturan. Mode offline install, impor, grafik dan bahasa Inggris dijadikan P1. |
| D6 | Usulan repo azworx-lab dalam AZWORXSCIENCE; verifikasi aturan ekosistem dan hak aset sebelum lisensi, repo, merge atau publikasi. Estimasi 12–18 hari kerja setelah persetujuan. |

## Mengapa model ini?

Dalam model dua benda, gravitasi berlaku timbal balik; keduanya mengorbit pusat massa. Kecepatan melingkar relatif adalah √(G(mA+mB)/r), sedangkan ambang lepas adalah √2 kali kecepatan melingkar. Arah kecepatan ikut menentukan orbit. Parameter bukan data observasi: preset standar menggunakan massa ilustratif 2,0×10³⁰ kg dan 6,0×10²⁴ kg, jarak 1 AU. Untuk demonstrasi, gunakan v_c, 0,8 v_c atau 1,1 v_lepas dan bandingkan kategori awal. Batas model tidak merepresentasikan tumbukan fisik.

Untuk mencegah visual menyesatkan, lintasan yang benar-benar dilalui (garis solid) berbeda dari prediksi analitik (garis putus-putus). Penanda benda tidak menggambarkan ukuran fisik. Kecepatan waktu tidak mengubah langkah integrasi; jika perangkat kewalahan, simulasi melambat secara transparan.

Landasan referensi: NASA Science (hukum Kepler), MIT OCW (mekanika orbit/vis-viva), NIST/CODATA 2022 (G dan c), IAU 2012 (AU), materi Orbital Mechanics & Astrodynamics (persamaan relatif dua benda), Rein & Liu 2012 dan Bielefeld University (metode integrasi). Tautan dan atribusi rinci terdapat pada Doc 02. Ambang toleransi, rentang masukan dan target performa adalah rancangan yang masih perlu diuji, bukan nilai yang disertifikasi sumber.

## Batas V1

Tidak mencakup N-body, 3D, relativitas, data astronomi real-time, pendaratan/tumbukan, sistem manuver wahana, akun, cloud, API eksternal, atau aplikasi native. Tidak ada janji akurasi untuk perencanaan misi nyata.

## Persetujuan

Tinjau D1–D6 dan keenam dokumen. Jika disetujui, berikan instruksi eksplisit:

> Saya menyetujui D1–D6 dan enam dokumen perencanaan AZWORX LAB. Mulai M1.

Jika perlu perubahan, sebut ID keputusan atau nama dokumen. Persetujuan perencanaan tidak otomatis mengizinkan merge atau deployment publik. Saat paket ini disusun: belum ada kode aplikasi, repo baru, pengujian numerik, deployment atau implementasi apa pun.
