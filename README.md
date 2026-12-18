[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Usepcryto11/cardgame18-usepcrypto/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Usepcryto11/cardgame18-usepcrypto/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Pasar Rempah: Duel Racik

Duel kartu original di pasar malam rempah Indonesia. Kamu pedagang rempah yang
menantang **Juragan Bara**, raja lapak rempah, dalam duel kartu satu lawan satu:
turunkan kartu cabai, kunyit, daun hijau, dan cengkeh, racik combo satu
keluarga, dan habiskan reputasi juragan sebelum reputasimu habis.

Entry untuk bounty make.fun
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000)
(repo `cardgame18-usepcrypto`).

## Cara main

- Setiap giliran kamu menarik 1 kartu; koin terisi ulang dan bertambah 1
  (maks 8). Klik kartu di tangan untuk menurunkannya ke meja (maks 5 kartu),
  membayar biaya koin di pojok kiri atas kartu.
- Kartu yang baru turun belum bisa menyerang. Mulai giliran berikutnya, klik
  kartu yang bercahaya hijau, lalu klik kartu lawan atau Juragan Bara.
- ⚔ serang vs ♥ tahan: damage dibalas bersamaan sebesar ⚔ target. Kartu yang
  tahan-nya habis masuk buangan. Menyerang juragan langsung mengurangi
  reputasinya; reputasi lawan habis = menang, reputasimu habis = kalah.
- **Racikan Sempurna**: mainkan 3 kartu dari keluarga rempah yang sama dalam
  satu giliran untuk +150 poin racik dan menarik 1 kartu bonus.
- Tiga tingkat kesulitan: Santai, Normal, Pedas. Juragan Bara mengecek
  lethal, menukar kartu yang menguntungkan, dan memburu kartu besarmu.

## Keluarga rempah & kata kunci

| Keluarga | Warna | Contoh kartu |
| --- | --- | --- |
| Cabai | merah | Sambal Petir, Rendang Bara, Lada Hitam |
| Kunyit | emas | Kunyit Emas, Nasi Kuning, Pala Raja |
| Daun Hijau | hijau | Daun Salam Perisai, Sereh Wangi, Beringin Pasar |
| Cengkeh | ungu | Cengkeh Asap, Bunga Lawang, Ratu Rempah |

| Kata kunci | Efek |
| --- | --- |
| Pedas | +2 damage saat menyerang juragan lawan |
| Perisai | Menerima 1 damage lebih sedikit |
| Wangi | Saat dimainkan, juraganmu pulih 2 reputasi |
| Asap | Tidak bisa ditarget sampai ia menyerang |

24 kartu unik, dek 30 kartu per pihak, skor poin racik dari damage, kartu
lawan yang tumbang, dan combo.

## Kontrol

Mouse untuk semua aksi · tombol **1–7** memainkan kartu di tangan ·
**Space/Enter** akhiri giliran · **H** bantuan · **M** suara · **R** ulang ·
**Esc** batal pilih. Ada tombol menyerah, catatan pasar (battle log), angka
damage melayang, dan efek suara WebAudio.

## Teknologi

Static files murni di `game/` — HTML, CSS, dan ES modules tanpa library,
tanpa build step, tanpa network request, tanpa font/CDN eksternal. Ikon
rempah digambar sebagai inline SVG, suara disintesis dengan WebAudio.

- `game/src/cards.js` — pool 24 kartu, dek, rng deterministik
- `game/src/ai.js` — keputusan Juragan Bara (lethal, trade, race)
- `game/src/render.js` — meja, kartu, layar judul/menang/kalah
- `game/src/main.js` — state, giliran, combat, input, staging screenshot
- `game/src/audio.js` — synth efek suara

Jalankan lokal: `node serve.ts` lalu buka http://localhost:8080.
Hand-in make.fun: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
menyalin `game/` + `screenshots/` dan menulis `dossier.json`.
