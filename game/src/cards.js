// Card pool for Pasar Rempah: Duel Racik.
// Four spice families act as suits. Every card is an original market
// character / dish / ingredient with cost (koin), power (serang),
// health (tahan), a keyword ability and flavour text.

export const SUITS = {
  cabai:   { id: 'cabai',   name: 'Cabai',      color: '#d93a2b', dark: '#7c1d12', glow: '#ff8a70' },
  kunyit:  { id: 'kunyit',  name: 'Kunyit',     color: '#e0a100', dark: '#7a5600', glow: '#ffd34d' },
  daun:    { id: 'daun',    name: 'Daun Hijau', color: '#2e9e57', dark: '#14532d', glow: '#7be495' },
  cengkeh: { id: 'cengkeh', name: 'Cengkeh',    color: '#8b4fc4', dark: '#45205f', glow: '#c99aff' },
};

export const KEYWORDS = {
  pedas:  { name: 'Pedas',  text: '+2 damage saat menyerang juragan lawan' },
  perisai:{ name: 'Perisai',text: 'Menerima 1 damage lebih sedikit' },
  wangi:  { name: 'Wangi',  text: 'Saat dimainkan, juraganmu pulih 2 reputasi' },
  asap:   { name: 'Asap',   text: 'Tidak bisa ditarget sampai ia menyerang' },
};

// id, name, suit, cost, power, health, keyword, rarity, flavour
const RAW = [
  ['sambal-petir',   'Sambal Petir',    'cabai',   2, 3, 2, 'pedas',   'biasa',   'Sekali cocol, langsung melek.'],
  ['cabai-rawit',    'Cabai Rawit',     'cabai',   1, 2, 1, 'pedas',   'biasa',   'Kecil-kecil galak di lapak.'],
  ['rendang-bara',   'Rendang Bara',    'cabai',   5, 6, 5, 'pedas',   'langka',  'Dimasak semalaman di atas bara.'],
  ['kerupuk-api',    'Kerupuk Api',     'cabai',   3, 4, 3, null,      'biasa',   'Renyahnya terdengar sepasar.'],
  ['jahe-bakar',     'Jahe Bakar',      'cabai',   4, 4, 5, 'perisai', 'langka',  'Hangatnya menahan angin malam.'],
  ['lada-hitam',     'Lada Hitam',      'cabai',   6, 7, 6, 'pedas',   'legenda', 'Butir hitam penentu harga pasar.'],
  ['kunyit-emas',    'Kunyit Emas',     'kunyit',  3, 3, 4, 'wangi',   'langka',  'Kuningnya seperti koin pagi.'],
  ['jamu-kuat',      'Jamu Kuat',       'kunyit',  2, 2, 3, 'wangi',   'biasa',   'Pahit dulu, segar kemudian.'],
  ['nasi-kuning',    'Nasi Kuning',     'kunyit',  4, 4, 6, 'perisai', 'langka',  'Tumpeng kecil penjaga lapak.'],
  ['temulawak',      'Temulawak',       'kunyit',  1, 1, 3, 'perisai', 'biasa',   'Akar sabar dari kebun belakang.'],
  ['soto-rempah',    'Soto Rempah',     'kunyit',  5, 5, 6, 'wangi',   'langka',  'Kuahnya mengundang antrean.'],
  ['pala-raja',      'Pala Raja',       'kunyit',  7, 8, 7, 'wangi',   'legenda', 'Satu biji, satu lapak terdiam.'],
  ['daun-salam',     'Daun Salam Perisai','daun', 2, 1, 5, 'perisai', 'biasa',   'Lembar hijau penahan serangan.'],
  ['sereh-wangi',    'Sereh Wangi',     'daun',    2, 2, 3, 'wangi',   'biasa',   'Aromanya menenangkan pembeli.'],
  ['kemangi-segar',  'Kemangi Segar',   'daun',    1, 2, 2, null,      'biasa',   'Dipetik sebelum fajar.'],
  ['daun-pandan',    'Daun Pandan',     'daun',    3, 3, 4, 'asap',    'langka',  'Wanginya menyelinap di keramaian.'],
  ['lalapan-raja',   'Lalapan Raja',    'daun',    4, 5, 4, null,      'langka',  'Segar, berani, tanpa basa-basi.'],
  ['beringin-pasar', 'Beringin Pasar',  'daun',    6, 5, 9, 'perisai', 'legenda', 'Naungannya melindungi sepasar.'],
  ['cengkeh-asap',   'Cengkeh Asap',    'cengkeh', 3, 4, 3, 'asap',    'langka',  'Muncul dari kepulan dapur.'],
  ['kayu-manis',     'Kayu Manis',      'cengkeh', 2, 3, 2, null,      'biasa',   'Manis di ujung lidah.'],
  ['kapulaga',       'Kapulaga',        'cengkeh', 1, 1, 2, 'asap',    'biasa',   'Mungil dan sulit ditangkap.'],
  ['bunga-lawang',   'Bunga Lawang',    'cengkeh', 4, 5, 4, 'asap',    'langka',  'Bintang cokelat dari rempah jauh.'],
  ['kopi-tubruk',    'Kopi Tubruk',     'cengkeh', 5, 6, 4, 'pedas',   'langka',  'Ampasnya saja bikin begadang.'],
  ['ratu-rempah',    'Ratu Rempah',     'cengkeh', 8, 9, 8, 'asap',    'legenda', 'Semua juragan menunduk padanya.'],
];

export const CARD_POOL = RAW.map(([id, name, suit, cost, power, health, keyword, rarity, flavour]) =>
  ({ id, name, suit, cost, power, health, keyword, rarity, flavour }));

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}

let uidCounter = 1;
// A live instance of a card definition, with mutable battle state.
export function instantiate(def) {
  return {
    uid: uidCounter++,
    defId: def.id, name: def.name, suit: def.suit, cost: def.cost,
    power: def.power, health: def.health, maxHealth: def.health,
    keyword: def.keyword, rarity: def.rarity, flavour: def.flavour,
    canAttack: false, stealth: def.keyword === 'asap', justPlayed: true,
  };
}

// 30-card deck: the full 24-card pool plus a second copy of six cheap staples,
// shuffled with the supplied rng so screenshot staging stays deterministic.
export function buildDeck(rng) {
  const staples = ['cabai-rawit', 'temulawak', 'kemangi-segar', 'kapulaga', 'sambal-petir', 'sereh-wangi'];
  const defs = [...CARD_POOL, ...staples.map(cardById)];
  const deck = defs.map(instantiate);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Small seeded rng (mulberry32) for deterministic staging and tests.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
