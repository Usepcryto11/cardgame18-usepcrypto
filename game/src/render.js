// Rendering: builds the whole table as DOM from game state.
// main.js owns state and input (event delegation on data-action attributes);
// this module only draws — title scene, heroes, boards, hands, log, overlays.
import { SUITS, KEYWORDS, cardById, instantiate } from './cards.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Hand-drawn inline SVG spice icons, one per suit family.
export function suitIcon(suit, size = 54) {
  const paths = {
    cabai: `<path d="M38 12c4-6 12-8 18-6-2 5-6 9-11 10 14 4 20 18 14 32C52 64 34 74 18 70c-4-1-5-6-2-9 12-11 24-24 22-49z" fill="#e6392b" stroke="#7c1d12" stroke-width="3"/><path d="M40 14c-2-7 2-12 8-14 1 6-1 11-5 14z" fill="#2e9e57" stroke="#14532d" stroke-width="2.5"/>`,
    kunyit: `<path d="M14 58c10-16 26-28 44-34 6-2 10 4 7 9C56 50 40 62 22 66c-6 1-11-3-8-8z" fill="#f2b705" stroke="#7a5600" stroke-width="3"/><path d="M24 52c8-8 18-15 30-20M20 60c10-4 22-12 32-22" stroke="#b97e00" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="62" cy="24" r="7" fill="#ffd34d" stroke="#7a5600" stroke-width="2.5"/>`,
    daun: `<path d="M62 10C34 14 16 34 14 66c32-2 52-20 56-48 1-5-3-9-8-8z" fill="#35b263" stroke="#14532d" stroke-width="3"/><path d="M20 62C32 44 46 30 64 18" stroke="#14532d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 50h12M42 38h12" stroke="#bff0cd" stroke-width="3" stroke-linecap="round"/>`,
    cengkeh: `<circle cx="40" cy="22" r="13" fill="#a86fe0" stroke="#45205f" stroke-width="3"/><path d="M34 32l-6 34c0 5 10 6 12 1l6-30z" fill="#7a4a21" stroke="#45205f" stroke-width="3"/><path d="M40 12v20M30 18l20 8M50 18l-20 8" stroke="#45205f" stroke-width="3" stroke-linecap="round"/>`,
  };
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 80 80" aria-hidden="true">${paths[suit] || ''}</svg>`;
}

function keywordBadge(card) {
  if (!card.keyword) return '';
  const kw = KEYWORDS[card.keyword];
  return `<div class="keyword" title="${esc(kw.text)}">${kw.name}</div>`;
}

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ['card', `suit-${card.suit}`, `rarity-${card.rarity}`, opts.size || 'hand'];
  if (opts.selected) classes.push('selected');
  if (opts.playable) classes.push('playable');
  if (opts.ready) classes.push('ready');
  if (opts.targetable) classes.push('targetable');
  if (opts.sick) classes.push('sick');
  if (card.stealth) classes.push('stealth');
  const hurt = card.health < card.maxHealth;
  return `
  <div class="${classes.join(' ')}" data-action="${opts.action || ''}" data-uid="${card.uid}"
       style="--suit:${suit.color};--suit-dark:${suit.dark};--suit-glow:${suit.glow}"
       title="${esc(card.name)} — ${esc(suit.name)}${card.keyword ? ' · ' + esc(KEYWORDS[card.keyword].text) : ''}">
    <div class="cost" title="Biaya koin">${card.cost}</div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-art">${suitIcon(card.suit, opts.size === 'board' ? 40 : 46)}
      <div class="suit-label">${esc(suit.name)}</div></div>
    ${keywordBadge(card)}
    <div class="card-flavour">${esc(card.flavour)}</div>
    <div class="stat power" title="Serang">⚔ ${card.power}</div>
    <div class="stat health ${hurt ? 'hurt' : ''}" title="Tahan">♥ ${card.health}</div>
    ${opts.sick ? '<div class="sick-tag">baru turun</div>' : ''}
    ${opts.floater ? `<div class="floater">${esc(opts.floater)}</div>` : ''}
  </div>`;
}

function cardBackHtml(count) {
  let backs = '';
  for (let i = 0; i < count; i++) {
    backs += `<div class="card-back" style="transform:rotate(${(i - (count - 1) / 2) * 5}deg)"><span>✦</span></div>`;
  }
  return `<div class="opp-hand" title="Kartu di tangan Juragan Bara: ${count}">${backs}</div>`;
}

function energyPips(side) {
  let pips = '';
  for (let i = 0; i < 8; i++) {
    pips += `<span class="pip ${i < side.energy ? 'full' : i < side.maxEnergy ? 'spent' : 'locked'}"></span>`;
  }
  return `<div class="energy" title="Koin: ${side.energy}/${side.maxEnergy}">${pips}<b>${side.energy}/${side.maxEnergy} koin</b></div>`;
}

function heroHtml(state, who) {
  const side = state[who];
  const isEnemy = who === 'enemy';
  const name = isEnemy ? 'Juragan Bara' : 'Kamu — Pedagang Rempah';
  const face = isEnemy ? '🧔' : '🧕';
  const pct = Math.max(0, Math.min(100, (side.life / 30) * 100));
  const targetable = isEnemy && state.selectedAttackerUid != null;
  const floater = state.heroFloaters[who];
  return `
  <div class="hero ${who} ${targetable ? 'targetable' : ''}" ${isEnemy ? 'data-action="hero-enemy"' : ''}>
    <div class="hero-face">${face}</div>
    <div class="hero-main">
      <div class="hero-name">${name} ${targetable ? '<span class="attack-hint">← serang juragan!</span>' : ''}</div>
      <div class="life-bar"><div class="life-fill ${side.life <= 8 ? 'low' : ''}" style="width:${pct}%"></div>
        <span>♥ Reputasi ${side.life} / 30</span></div>
      ${energyPips(side)}
    </div>
    <div class="piles">
      <div class="pile deck-pile" title="Kartu tersisa di dek">🂠<b>${side.deck.length}</b><small>dek</small></div>
      <div class="pile" title="Kartu terbuang">♻<b>${side.discard.length}</b><small>buang</small></div>
      ${isEnemy ? `<div class="pile" title="Kartu di tangan lawan">✋<b>${side.hand.length}</b><small>tangan</small></div>` : ''}
    </div>
    ${isEnemy ? cardBackHtml(side.hand.length) : ''}
    ${floater ? `<div class="floater hero-floater">${esc(floater)}</div>` : ''}
  </div>`;
}

function boardRowHtml(state, who) {
  const side = state[who];
  const isEnemy = who === 'enemy';
  let slots = '';
  for (let i = 0; i < 5; i++) {
    const card = side.board[i];
    if (!card) { slots += '<div class="board-slot empty"></div>'; continue; }
    slots += `<div class="board-slot">${cardHtml(card, {
      size: 'board',
      action: isEnemy ? 'board-enemy' : 'board-player',
      selected: state.selectedAttackerUid === card.uid,
      ready: !isEnemy && card.canAttack && state.turn === 'player' && !state.busy,
      sick: !card.canAttack && card.justPlayed,
      targetable: isEnemy && state.selectedAttackerUid != null && !card.stealth,
      floater: state.floaters[card.uid],
    })}</div>`;
  }
  return `<div class="board-row ${who}">${slots}</div>`;
}

function handHtml(state) {
  const side = state.player;
  if (!side.hand.length) return '<div class="hand empty-hand">Tangan kosong — akhiri giliran untuk menarik kartu.</div>';
  const cards = side.hand.map((card, i) => `
    <div class="hand-slot" style="--i:${i};--n:${side.hand.length}">
      ${cardHtml(card, {
        size: 'hand', action: 'card-hand',
        selected: state.selectedHandUid === card.uid,
        playable: state.turn === 'player' && !state.busy && card.cost <= side.energy && side.board.length < 5,
        floater: state.floaters[card.uid],
      })}
      <div class="key-hint">${i + 1}</div>
    </div>`).join('');
  return `<div class="hand">${cards}</div>`;
}

function sidebarHtml(state) {
  const log = state.log.slice(-9).map((line) => `<div class="log-line">${esc(line)}</div>`).join('');
  const myTurn = state.turn === 'player' && state.phase === 'playing';
  return `
  <aside class="sidebar">
    <div class="score-box">
      <div class="score-label">POIN RACIK</div>
      <div class="score-value">${state.score.toLocaleString('id-ID')}</div>
      <div class="round-label">Ronde ${state.round} · ${state.difficulty === 'santai' ? 'Santai' : state.difficulty === 'pedas' ? 'Pedas 🌶' : 'Normal'}</div>
    </div>
    <div class="turn-banner ${myTurn ? 'mine' : 'theirs'}">
      ${state.phase !== 'playing' ? 'Pasar Rempah' : myTurn ? '▶ Giliranmu!' : '⏳ Juragan Bara bergerak…'}
    </div>
    <button class="btn end-turn" data-action="end-turn" ${myTurn && !state.busy ? '' : 'disabled'}>
      Akhiri Giliran <small>(Space)</small></button>
    <div class="side-btns">
      <button class="btn small" data-action="help">? Bantuan (H)</button>
      <button class="btn small" data-action="mute">${state.muted ? '🔇 Suara mati (M)' : '🔊 Suara (M)'}</button>
      <button class="btn small" data-action="restart">↻ Ulang (R)</button>
      <button class="btn small danger" data-action="concede">🏳 Menyerah</button>
    </div>
    <div class="log-box"><div class="log-title">Catatan Pasar</div>${log || '<div class="log-line">Pasar dibuka…</div>'}</div>
    <div class="combo-hint">Racik 3 kartu satu keluarga dalam satu giliran = <b>Racikan Sempurna</b> +150 poin &amp; tarik 1 kartu!</div>
  </aside>`;
}

function titleHtml(state) {
  const sample = ['sambal-petir', 'kunyit-emas', 'ratu-rempah'].map((id, i) => {
    const card = instantiate(cardById(id));
    return `<div class="sample-card" style="transform:rotate(${(i - 1) * 9}deg) translateY(${Math.abs(i - 1) * 10}px)">${cardHtml(card, { size: 'hand' })}</div>`;
  }).join('');
  const diffBtn = (id, label, desc) =>
    `<button class="btn diff ${state.difficulty === id ? 'chosen' : ''}" data-action="difficulty" data-diff="${id}">${label}<small>${desc}</small></button>`;
  return `
  <div class="overlay title-overlay">
    <div class="market-scene" aria-hidden="true">
      <div class="lantern l1"></div><div class="lantern l2"></div><div class="lantern l3"></div>
      <div class="lantern l4"></div><div class="lantern l5"></div>
      <div class="stall s1"><div class="awning"></div><div class="spice-piles"><i class="pile-r"></i><i class="pile-y"></i><i class="pile-g"></i></div></div>
      <div class="stall s2"><div class="awning"></div><div class="spice-piles"><i class="pile-y"></i><i class="pile-p"></i><i class="pile-r"></i></div></div>
      <div class="stall s3"><div class="awning"></div><div class="spice-piles"><i class="pile-g"></i><i class="pile-r"></i><i class="pile-y"></i></div></div>
    </div>
    <div class="title-panel">
      <div class="title-kicker">DUEL KARTU DI PASAR MALAM</div>
      <h1>Pasar Rempah</h1>
      <div class="title-sub">— Duel Racik —</div>
      <p class="title-story">Kalahkan <b>Juragan Bara</b>, raja lapak rempah, dalam duel kartu.
        Turunkan kartu cabai, kunyit, daun hijau &amp; cengkeh, racik combo satu keluarga,
        dan habiskan reputasinya sebelum reputasimu habis!</p>
      <div class="sample-fan">${sample}</div>
      <div class="howto">
        <div><b>1.</b> Klik kartu di tangan untuk menurunkannya (bayar koin di pojok kiri atas).</div>
        <div><b>2.</b> Kartu baru bisa menyerang mulai giliran berikutnya. Klik kartu siap (bercahaya), lalu klik target.</div>
        <div><b>3.</b> ⚔ serang vs ♥ tahan — damage dibalas bersamaan. Serang juragan langsung untuk mengurangi reputasi.</div>
      </div>
      <div class="diff-row">${diffBtn('santai', '☕ Santai', 'juragan santai')}${diffBtn('normal', '⚖ Normal', 'duel seimbang')}${diffBtn('pedas', '🌶 Pedas', 'juragan galak')}</div>
      <button class="btn start" data-action="start">▶ &nbsp;Mulai Duel</button>
      <div class="title-keys">Mouse + keyboard · 1–7 pilih kartu · Space akhiri giliran · H bantuan · M suara</div>
    </div>
  </div>`;
}

function endHtml(state) {
  const won = state.phase === 'win';
  const s = state.stats;
  return `
  <div class="overlay end-overlay">
    <div class="end-panel ${won ? 'won' : 'lost'}">
      <div class="end-emoji">${won ? '🏆' : '🌧'}</div>
      <h2>${won ? 'MENANG! Lapakmu Juara Pasar!' : 'KALAH… Lapak Ditutup Dulu'}</h2>
      <p>${won
        ? 'Juragan Bara angkat tangan. Racikanmu jadi legenda pasar malam ini!'
        : 'Reputasimu habis dan Juragan Bara tertawa. Racik lagi, coba strategi lain!'}</p>
      <div class="end-score">Poin Racik Akhir<b>${state.score.toLocaleString('id-ID')}</b></div>
      <div class="end-stats">
        <div><b>${state.round}</b><small>ronde</small></div>
        <div><b>${s.cardsPlayed}</b><small>kartu dimainkan</small></div>
        <div><b>${s.damageDealt}</b><small>damage ke lawan</small></div>
        <div><b>${s.kills}</b><small>kartu lawan tumbang</small></div>
        <div><b>${s.combos}</b><small>racikan sempurna</small></div>
      </div>
      <button class="btn start" data-action="play-again">↻ &nbsp;Main Lagi</button>
      <button class="btn small ghost" data-action="to-title">Kembali ke Judul</button>
    </div>
  </div>`;
}

function helpHtml() {
  const kw = Object.values(KEYWORDS).map((k) => `<div><b>${k.name}</b> — ${k.text}.</div>`).join('');
  const suits = Object.values(SUITS).map((s) =>
    `<span class="help-suit" style="--suit:${s.color}">${suitIcon(s.id, 26)} ${s.name}</span>`).join('');
  return `
  <div class="overlay help-overlay">
    <div class="help-panel">
      <h2>Cara Main — Pasar Rempah: Duel Racik</h2>
      <div class="help-suits">${suits}</div>
      <p>Setiap giliran: tarik 1 kartu, koin terisi ulang dan bertambah (maks 8).
         Klik kartu di tangan untuk menurunkannya ke meja (maks 5 kartu).
         Kartu yang baru turun belum bisa menyerang; mulai giliran berikutnya klik kartu
         bercahaya hijau, lalu klik kartu lawan atau Juragan Bara untuk menyerang.
         Damage ⚔ dibalas bersamaan sebesar ⚔ target. Reputasi lawan habis = menang;
         reputasimu habis = kalah.</p>
      <h3>Kata Kunci</h3>${kw}
      <h3>Racikan Sempurna</h3>
      <p>Mainkan 3 kartu dari keluarga rempah yang sama dalam satu giliran:
         +150 poin racik dan tarik 1 kartu bonus.</p>
      <h3>Kontrol</h3>
      <p>Mouse untuk semua aksi · tombol <b>1–7</b> memainkan kartu di tangan ·
         <b>Space/Enter</b> akhiri giliran · <b>H</b> bantuan · <b>M</b> suara · <b>R</b> ulang · <b>Esc</b> batal pilih.</p>
      <button class="btn start" data-action="close-help">Tutup (H)</button>
    </div>
  </div>`;
}

export function renderApp(root, state) {
  const banner = state.banner
    ? `<div class="center-banner ${state.bannerKind || ''}">${esc(state.banner)}</div>` : '';
  root.innerHTML = `
  <div class="layout">
    <main class="table">
      ${heroHtml(state, 'enemy')}
      ${boardRowHtml(state, 'enemy')}
      <div class="mid-strip"><span class="mid-line"></span><span class="mid-label">⚖ MEJA RACIK ⚖</span><span class="mid-line"></span></div>
      ${boardRowHtml(state, 'player')}
      ${heroHtml(state, 'player')}
      ${handHtml(state)}
    </main>
    ${sidebarHtml(state)}
    ${banner}
    ${state.phase === 'title' ? titleHtml(state) : ''}
    ${state.phase === 'win' || state.phase === 'loss' ? endHtml(state) : ''}
    ${state.helpOpen ? helpHtml() : ''}
  </div>`;
}
