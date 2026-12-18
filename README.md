# Game 2D Game Developer — by nala

Game 2D side-scrolling exploration platformer menggunakan aset **Kenney Pixel Platformer**. Tujuan permainan adalah menjelajahi dunia, menyelamatkan 15 penduduk, dan menemukan 15 barang penting (30 discovery quests).

## Kontrol
- A / panah kiri: bergerak ke kiri.
- D / panah kanan: bergerak ke kanan.
- W atau Space: melompat saat tidak sedang memanjat.
- W / panah atas: naik tangga atau tali saat berada di dekatnya.
- S / panah bawah: turun tangga atau tali saat berada di dekatnya.
- A / D saat berada di tangga/tali: keluar ke samping.
- E: membantu penduduk, mengambil barang, atau menggunakan pipa warp saat dekat.
- Tombol QUEST LOG: melihat progres 30 quest.
- Tombol pause: menjeda permainan.
- Mobile: tombol arah, lompat, dan interaksi di layar.

## Fitur dunia
- Tanah utama tersusun sebagai satu jalur kontinu, dengan tujuh celah air yang disengaja.
- Tujuh saluran air memiliki animasi tile dan collision berbahaya.
- Tujuh jembatan tali menjadi jalur yang bisa diinjak untuk menyeberangi saluran air.
- 21 akses tangga dan 7 tali panjat; seluruhnya mempunyai collision dan bisa dinaiki/dituruni.
- Platform rumput, kayu, merah, awan satu arah, dan jembatan tali.
- Awan tersusun dari tile kiri, tengah, dan kanan Kenney agar utuh.
- Dua pipa warp yang saling terhubung.
- Musuh patroli, spike, koin, checkpoint, dan 30 quest.
- Musik latar chiptune procedural dan efek suara untuk lompat, koin, penyelamatan, item, luka, dan warp. Tombol SOUND ON/OFF mengatur audio.
- Progress quest dan koin disimpan melalui localStorage.

## Collision dan akses
- Platform solid menahan karakter dari atas, bawah, dan samping.
- Platform awan adalah one-way platform: dapat ditembus dari bawah dan diinjak dari atas.
- Tangga/tali dapat dinaiki dan dituruni; tombol kiri/kanan dapat digunakan untuk keluar dari tangga/tali.
- Air mengembalikan pemain ke checkpoint aman.
- Semua 30 quest ditempatkan pada permukaan platform/ground yang telah dibuat. Setiap platform tinggi dan awan memiliki akses panjat; saluran air memiliki jembatan.

## Aset visual
Sprite diambil dari paket Kenney yang diberikan:
- `assets/kenney-tiles.png` — tileset tanah, awan, air, tangga, pipa, tanaman, objek, dan dekorasi.
- `assets/kenney-characters.png` — karakter pemain, penduduk, dan musuh.
- `assets/kenney-backgrounds.png` — elemen latar.
- `assets/hero-preview.png` — preview karakter.

## Pemeriksaan yang dilakukan
- `node --check game.js`: lulus.
- Harness simulasi JavaScript: lulus untuk pembuatan dunia, 30 quest, tangga naik/turun, tali panjat, lompatan, collision bawah platform, collision air, dan interaksi quest.
- Pemeriksaan posisi: 30 quest berada pada permukaan platform/ground yang tersedia.
- Pengujian visual lintas-browser dan sesi permainan manual penuh tetap perlu dilakukan pada perangkat tempat game akan dipresentasikan.

## Kredit
Kenney — Pixel Platformer (CC0): https://kenney.nl/assets/pixel-platformer


### Rintangan paku
- Rintangan yang sebelumnya memakai sprite papan panah kini memakai sprite paku Kenney (tile 68), sehingga terbaca sebagai bahaya yang harus dihindari.
- Collision rintangan tetap memakai area hazard yang sama.


## Update tampilan dan gameplay
- Tampilan laptop menggunakan area game hampir penuh layar.
- Branding diperbarui menjadi **Game 2D Game Developer** dengan subjudul **by nala**.
- Quest Danu si nelayan dipindahkan ke platform khusus di area akhir, dengan tangga akses.
- Laut tidak lagi memiliki jembatan yang menutup celah; pemain harus memakai awan, tangga, dan tali untuk melintas.
- Jumlah patroli musuh dan rintangan paku ditambah, serta radius interaksi quest dipersempit agar pencarian membutuhkan eksplorasi.
- Setelah 30 quest selesai, muncul pesan kemenangan berbahasa Indonesia dan tombol **MAIN LAGI** untuk mengulang dari awal.


## Perbaikan kontrol lompat
- Tombol W / panah atas / Space sekarang memakai input sekali tekan (edge-triggered), bukan membaca tombol yang terus ditahan.
- Menahan W tidak lagi memicu lompatan berulang atau bunyi lompat berulang.
- Saat berada tepat di dekat tangga atau tali, W / panah atas tetap digunakan untuk memanjat; di platform biasa tombol tersebut hanya memicu satu lompatan.
- Tombol lompat sentuh juga menggunakan input sekali tekan.
