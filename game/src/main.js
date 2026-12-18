// Pasar Rempah: Duel Racik — game state, turn flow, combat and input.
// Rendering lives in render.js, the card pool in cards.js, Juragan Bara's
// decisions in ai.js and the synth in audio.js.
import { buildDeck, cardById, instantiate, seededRng, SUITS } from './cards.js';
import { chooseAttack, chooseCardsToPlay } from './ai.js';
import { renderApp } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, SHOT ? 0 : ms));

function freshSide(rng) {
  return { life: 30, deck: buildDeck(rng), hand: [], board: [], discard: [], energy: 0, maxEnergy: 0 };
}

const state = {
  phase: 'title', difficulty: 'normal', turn: 'player', round: 1, score: 0,
  player: freshSide(Math.random), enemy: freshSide(Math.random),
  selectedHandUid: null, selectedAttackerUid: null, busy: false,
  banner: '', bannerKind: '', log: [], floaters: {}, heroFloaters: {},
  helpOpen: false, muted: false, suitsThisTurn: {}, combosThisTurn: new Set(),
  stats: { cardsPlayed: 0, damageDealt: 0, kills: 0, combos: 0 },
};

function draw() { renderApp(root, state); }
function log(line) { state.log.push(line); if (state.log.length > 40) state.log.shift(); }

let bannerTimer = null;
function showBanner(text, kind = '', ms = 1600) {
  state.banner = text; state.bannerKind = kind; draw();
  clearTimeout(bannerTimer);
  if (!SHOT) bannerTimer = setTimeout(() => { state.banner = ''; draw(); }, ms);
}

function floater(uid, text) {
  state.floaters[uid] = text;
  if (!SHOT) setTimeout(() => { delete state.floaters[uid]; draw(); }, 1100);
}
function heroFloater(who, text) {
  state.heroFloaters[who] = text;
  if (!SHOT) setTimeout(() => { delete state.heroFloaters[who]; draw(); }, 1100);
}

function drawCards(who, count) {
  const side = state[who];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.life -= 1;
      log(`${who === 'player' ? 'Dekmu' : 'Dek Juragan'} habis! Reputasi -1.`);
      heroFloater(who, '-1 dek habis');
      continue;
    }
    const card = side.deck.pop();
    if (side.hand.length >= 7) {
      side.discard.push(card);
      log(`Tangan penuh — ${card.name} terbuang.`);
    } else {
      side.hand.push(card);
    }
  }
}

function startGame() {
  const rng = SHOT ? seededRng(20261218) : Math.random;
  state.player = freshSide(rng);
  state.enemy = freshSide(rng);
  state.phase = 'playing'; state.turn = 'player'; state.round = 1; state.score = 0;
  state.selectedHandUid = null; state.selectedAttackerUid = null; state.busy = false;
  state.log = []; state.floaters = {}; state.heroFloaters = {}; state.banner = '';
  state.stats = { cardsPlayed: 0, damageDealt: 0, kills: 0, combos: 0 };
  drawCards('player', 4);
  drawCards('enemy', 4);
  log('Pasar dibuka! Kamu jalan duluan.');
  beginTurn('player', true);
  sfx.turn();
}

function beginTurn(who, first = false) {
  const side = state[who];
  state.turn = who;
  side.maxEnergy = Math.min(8, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  for (const card of side.board) { card.canAttack = true; card.justPlayed = false; }
  state.suitsThisTurn = {};
  state.combosThisTurn = new Set();
  if (!first) drawCards(who, 1);
  if (who === 'player') {
    log(`— Ronde ${state.round}: giliranmu (${side.energy} koin) —`);
    showBanner(`Ronde ${state.round} — Giliranmu!`, '', 1100);
  }
  checkEnd();
  draw();
}

function playCard(who, uid) {
  const side = state[who];
  const idx = side.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return false;
  const card = side.hand[idx];
  if (card.cost > side.energy || side.board.length >= 5) return false;
  side.hand.splice(idx, 1);
  side.energy -= card.cost;
  card.canAttack = false;
  card.justPlayed = true;
  card.stealth = card.keyword === 'asap';
  side.board.push(card);
  const whoName = who === 'player' ? 'Kamu menurunkan' : 'Juragan menurunkan';
  log(`${whoName} ${card.name} (${SUITS[card.suit].name}, ${card.power}/${card.health}).`);
  sfx.playCard();
  if (card.keyword === 'wangi') {
    side.life = Math.min(30, side.life + 2);
    heroFloater(who, '+2 wangi');
    log(`${card.name} wangi — reputasi ${who === 'player' ? 'kamu' : 'juragan'} +2.`);
    sfx.heal();
  }
  if (who === 'player') {
    state.stats.cardsPlayed++;
    state.score += 10;
    state.suitsThisTurn[card.suit] = (state.suitsThisTurn[card.suit] || 0) + 1;
    if (state.suitsThisTurn[card.suit] === 3 && !state.combosThisTurn.has(card.suit)) {
      state.combosThisTurn.add(card.suit);
      state.stats.combos++;
      state.score += 150;
      drawCards('player', 1);
      log(`RACIKAN SEMPURNA ${SUITS[card.suit].name}! +150 poin, tarik 1 kartu.`);
      showBanner(`✦ RACIKAN SEMPURNA ${SUITS[card.suit].name}! +150 ✦`, 'combo', 1900);
      sfx.combo();
    }
  }
  draw();
  return true;
}

function damageTo(card, raw) {
  return card.keyword === 'perisai' ? Math.max(0, raw - 1) : raw;
}

function sweepDeaths() {
  for (const who of ['player', 'enemy']) {
    const side = state[who];
    const dead = side.board.filter((c) => c.health <= 0);
    for (const card of dead) {
      side.board.splice(side.board.indexOf(card), 1);
      side.discard.push(card);
      log(`${card.name} tumbang dan masuk buangan.`);
      if (who === 'enemy') { state.stats.kills++; state.score += 50; }
      sfx.death();
    }
  }
}

function attack(who, attackerUid, targetUid) {
  const me = state[who];
  const foeWho = who === 'player' ? 'enemy' : 'player';
  const foe = state[foeWho];
  const attacker = me.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.canAttack) return false;
  attacker.canAttack = false;
  attacker.stealth = false;
  sfx.attack();
  if (targetUid === 'hero') {
    const dmg = attacker.power + (attacker.keyword === 'pedas' ? 2 : 0);
    foe.life -= dmg;
    heroFloater(foeWho, `-${dmg}`);
    log(`${attacker.name} menyerang ${who === 'player' ? 'Juragan Bara' : 'kamu'} langsung: -${dmg} reputasi${attacker.keyword === 'pedas' ? ' (pedas!)' : ''}.`);
    if (who === 'player') { state.stats.damageDealt += dmg; state.score += dmg * 15; }
    sfx.hurt();
  } else {
    const target = foe.board.find((c) => c.uid === targetUid);
    if (!target || target.stealth) return false;
    const dealt = damageTo(target, attacker.power);
    const taken = damageTo(attacker, target.power);
    target.health -= dealt;
    attacker.health -= taken;
    floater(target.uid, `-${dealt}`);
    floater(attacker.uid, `-${taken}`);
    log(`${attacker.name} ⚔ ${target.name}: ${dealt} damage, dibalas ${taken}.`);
    if (who === 'player') { state.stats.damageDealt += dealt; state.score += dealt * 10; }
    sfx.hurt();
  }
  sweepDeaths();
  checkEnd();
  draw();
  return true;
}

function checkEnd() {
  if (state.phase !== 'playing') return;
  if (state.enemy.life <= 0) {
    state.phase = 'win';
    state.score += 300 + Math.max(0, state.player.life) * 10;
    log('Juragan Bara kehabisan reputasi — kamu menang!');
    sfx.win();
  } else if (state.player.life <= 0) {
    state.phase = 'loss';
    log('Reputasimu habis — Juragan Bara menang kali ini.');
    sfx.lose();
  }
}

async function enemyTurn() {
  if (state.phase !== 'playing') return;
  state.busy = true;
  beginTurn('enemy');
  log(`— Juragan Bara bergerak (${state.enemy.energy} koin) —`);
  showBanner('Giliran Juragan Bara', 'enemy', 1000);
  await sleep(750);
  for (const uid of chooseCardsToPlay(state)) {
    if (state.phase !== 'playing') break;
    if (playCard('enemy', uid)) await sleep(650);
  }
  let guard = 0;
  while (state.phase === 'playing' && guard++ < 8) {
    const move = chooseAttack(state);
    if (!move) break;
    attack('enemy', move.attackerUid, move.targetUid);
    await sleep(700);
  }
  state.busy = false;
  if (state.phase !== 'playing') { draw(); return; }
  state.round++;
  beginTurn('player');
  sfx.turn();
}

function endPlayerTurn() {
  if (state.phase !== 'playing' || state.turn !== 'player' || state.busy) return;
  state.selectedHandUid = null;
  state.selectedAttackerUid = null;
  for (const card of state.player.board) card.justPlayed = false;
  log('Kamu mengakhiri giliran.');
  draw();
  enemyTurn();
}

// ---- input ---------------------------------------------------------------
function onHandCard(uid) {
  if (state.phase !== 'playing' || state.turn !== 'player' || state.busy) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  state.selectedAttackerUid = null;
  if (card.cost > state.player.energy) {
    showBanner(`Koin kurang! ${card.name} butuh ${card.cost} koin.`, 'warn', 1200);
    sfx.hurt();
    return;
  }
  if (state.player.board.length >= 5) {
    showBanner('Meja penuh (maks 5 kartu)!', 'warn', 1200);
    return;
  }
  state.selectedHandUid = uid;
  draw();
  // One click plays the card: click-to-select then auto-place on the table.
  setTimeout(() => {
    if (state.selectedHandUid === uid) {
      state.selectedHandUid = null;
      playCard('player', uid);
    }
  }, SHOT ? 0 : 160);
}

function onPlayerBoard(uid) {
  if (state.phase !== 'playing' || state.turn !== 'player' || state.busy) return;
  const card = state.player.board.find((c) => c.uid === uid);
  if (!card) return;
  if (!card.canAttack) {
    showBanner(card.justPlayed ? `${card.name} baru turun — bisa menyerang giliran berikutnya.` : `${card.name} sudah menyerang giliran ini.`, 'warn', 1300);
    return;
  }
  state.selectedAttackerUid = state.selectedAttackerUid === uid ? null : uid;
  sfx.select();
  draw();
}

function onEnemyTarget(uid) {
  if (state.selectedAttackerUid == null || state.busy) return;
  const attackerUid = state.selectedAttackerUid;
  state.selectedAttackerUid = null;
  attack('player', attackerUid, uid);
}

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const uid = Number(el.dataset.uid);
  if (action === 'start' || action === 'play-again') startGame();
  else if (action === 'to-title') { state.phase = 'title'; draw(); }
  else if (action === 'difficulty') { state.difficulty = el.dataset.diff; sfx.select(); draw(); }
  else if (action === 'end-turn') endPlayerTurn();
  else if (action === 'card-hand') onHandCard(uid);
  else if (action === 'board-player') onPlayerBoard(uid);
  else if (action === 'board-enemy') onEnemyTarget(uid);
  else if (action === 'hero-enemy') onEnemyTarget('hero');
  else if (action === 'help') { state.helpOpen = true; draw(); }
  else if (action === 'close-help') { state.helpOpen = false; draw(); }
  else if (action === 'mute') { state.muted = !isMuted(); setMuted(state.muted); draw(); }
  else if (action === 'restart') startGame();
  else if (action === 'concede') {
    if (state.phase === 'playing') { state.player.life = 0; log('Kamu menyerah dan menutup lapak.'); checkEnd(); draw(); }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { state.helpOpen = !state.helpOpen; draw(); return; }
  if (key === 'm') { state.muted = !isMuted(); setMuted(state.muted); draw(); return; }
  if (key === 'escape') {
    state.helpOpen = false; state.selectedAttackerUid = null; state.selectedHandUid = null; draw(); return;
  }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startGame(); return; }
  if ((state.phase === 'win' || state.phase === 'loss') && key === 'enter') { startGame(); return; }
  if (key === 'r' && state.phase !== 'title') { startGame(); return; }
  if (state.phase !== 'playing') return;
  if (key === ' ' || key === 'enter') { event.preventDefault(); endPlayerTurn(); }
  else if (/^[1-7]$/.test(key)) {
    const card = state.player.hand[Number(key) - 1];
    if (card) onHandCard(card.uid);
  }
});

// ---- deterministic screenshot staging (?shot=title|table|combo|win|loss) --
function stageCard(who, id, { canAttack = true, health = null, stealth = false } = {}) {
  const card = instantiate(cardById(id));
  card.canAttack = canAttack;
  card.justPlayed = !canAttack;
  card.stealth = stealth;
  if (health != null) card.health = health;
  state[who].board.push(card);
  return card;
}
function stageHand(who, ids) {
  state[who].hand = ids.map((id) => instantiate(cardById(id)));
}

function stageShot(kind) {
  const rng = seededRng(20261218);
  state.player = freshSide(rng);
  state.enemy = freshSide(rng);
  state.difficulty = 'normal';
  state.round = 6;
  state.score = 1240;
  state.stats = { cardsPlayed: 11, damageDealt: 34, kills: 4, combos: 1 };
  state.player.life = 21; state.enemy.life = 14;
  state.player.maxEnergy = 6; state.player.energy = 4;
  state.enemy.maxEnergy = 6; state.enemy.energy = 2;
  state.player.deck = state.player.deck.slice(0, 14);
  state.enemy.deck = state.enemy.deck.slice(0, 15);
  state.player.discard = [instantiate(cardById('kemangi-segar')), instantiate(cardById('kapulaga'))];
  state.enemy.discard = [instantiate(cardById('cabai-rawit')), instantiate(cardById('temulawak')), instantiate(cardById('kayu-manis'))];
  stageCard('enemy', 'rendang-bara', { health: 3 });
  stageCard('enemy', 'daun-pandan', { stealth: true });
  stageCard('enemy', 'kayu-manis');
  const attacker = stageCard('player', 'sambal-petir');
  stageCard('player', 'daun-salam');
  stageCard('player', 'kunyit-emas', { health: 2 });
  stageHand('player', ['jahe-bakar', 'sereh-wangi', 'cengkeh-asap', 'nasi-kuning', 'cabai-rawit']);
  stageHand('enemy', ['lada-hitam', 'kopi-tubruk', 'bunga-lawang', 'jamu-kuat']);
  state.log = [
    'Juragan menurunkan Rendang Bara (Cabai, 6/5).',
    'Sambal Petir ⚔ Rendang Bara: 3 damage, dibalas 6.',
    'Kunyit Emas wangi — reputasi kamu +2.',
    '— Ronde 6: giliranmu (6 koin) —',
    'Pilih kartu siap (bercahaya) lalu klik target!',
  ];
  state.phase = 'playing';
  state.turn = 'player';
  if (kind === 'table') {
    state.selectedAttackerUid = attacker.uid;
    state.banner = 'Ronde 6 — Giliranmu!';
  } else if (kind === 'combo') {
    state.score = 1610;
    state.round = 8;
    state.enemy.life = 9;
    state.player.energy = 1;
    stageCard('player', 'kerupuk-api', { canAttack: false });
    stageCard('player', 'lada-hitam', { canAttack: false });
    state.banner = '✦ RACIKAN SEMPURNA Cabai! +150 ✦';
    state.bannerKind = 'combo';
    stageHand('player', ['pala-raja', 'daun-pandan', 'kopi-tubruk', 'jamu-kuat']);
    state.log = [
      'Kamu menurunkan Kerupuk Api (Cabai, 4/3).',
      'Kamu menurunkan Lada Hitam (Cabai, 7/6).',
      'RACIKAN SEMPURNA Cabai! +150 poin, tarik 1 kartu.',
      'Juragan Bara tinggal 9 reputasi — serang!',
    ];
    state.floaters[attacker.uid] = '+150';
  } else if (kind === 'win') {
    state.enemy.life = 0;
    state.player.life = 17;
    state.score = 2380;
    state.phase = 'win';
    state.log.push('Sambal Petir menyerang Juragan Bara langsung: -5 reputasi (pedas!).');
    state.log.push('Juragan Bara kehabisan reputasi — kamu menang!');
  } else if (kind === 'loss') {
    state.player.life = 0;
    state.enemy.life = 11;
    state.score = 860;
    state.phase = 'loss';
    state.log.push('Reputasimu habis — Juragan Bara menang kali ini.');
  }
  draw();
}

if (SHOT === 'title') { state.phase = 'title'; draw(); }
else if (SHOT) stageShot(SHOT);
else draw();

// Exposed for headless play-tests; harmless in normal play.
window.__pasarRempah = { state, startGame, playCard, attack, endPlayerTurn };
