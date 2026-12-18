// Juragan Bara's brain: pure decision helpers over the shared game state.
// main.js executes the chosen actions one at a time with pauses, asking
// again after each so deaths and lethal maths are always up to date.

function heroDamage(card) {
  return card.power + (card.keyword === 'pedas' ? 2 : 0);
}

function damageTaken(card, raw) {
  return card.keyword === 'perisai' ? Math.max(0, raw - 1) : raw;
}

// Which hand cards to play this turn, best value first, within energy and
// the 5-slot board. Santai (easy) sometimes holds a card back.
export function chooseCardsToPlay(state, rng = Math.random) {
  const me = state.enemy;
  const slots = 5 - me.board.length;
  if (slots <= 0) return [];
  const affordable = me.hand
    .filter((c) => c.cost <= me.energy)
    .sort((a, b) => (b.power + b.health) / (b.cost + 0.5) - (a.power + a.health) / (a.cost + 0.5));
  const picked = [];
  let energy = me.energy;
  for (const card of affordable) {
    if (picked.length >= slots) break;
    if (card.cost > energy) continue;
    if (state.difficulty === 'santai' && picked.length > 0 && rng() < 0.35) continue;
    picked.push(card.uid);
    energy -= card.cost;
  }
  return picked;
}

// One attack at a time. Returns { attackerUid, targetUid } where targetUid
// is 'hero' for the player's face, or null when nobody can/will attack.
export function chooseAttack(state, rng = Math.random) {
  const me = state.enemy;
  const foe = state.player;
  const ready = me.board.filter((c) => c.canAttack && c.power > 0);
  if (ready.length === 0) return null;

  // Lethal: if the whole ready board can finish the player, go face.
  const totalFace = ready.reduce((sum, c) => sum + heroDamage(c), 0);
  if (totalFace >= foe.life) {
    return { attackerUid: ready[0].uid, targetUid: 'hero' };
  }

  const targets = foe.board.filter((c) => !c.stealth);

  if (state.difficulty === 'santai') {
    // Easy rival: mostly swings at the hero, trades only by accident.
    const attacker = ready[0];
    if (targets.length && rng() < 0.3) {
      return { attackerUid: attacker.uid, targetUid: targets[0].uid };
    }
    return { attackerUid: attacker.uid, targetUid: 'hero' };
  }

  // Favourable trade: kill a target and survive the swing back.
  for (const attacker of ready) {
    const killable = targets
      .filter((t) => damageTaken(t, attacker.power) >= t.health && damageTaken(attacker, t.power) < attacker.health)
      .sort((a, b) => b.power - a.power);
    if (killable.length) return { attackerUid: attacker.uid, targetUid: killable[0].uid };
  }

  // Remove a big threat even at a cost when it out-powers our attacker,
  // and never on Normal if it would throw away a much bigger card.
  for (const attacker of ready) {
    const threats = targets
      .filter((t) => t.power >= 5 && damageTaken(t, attacker.power) >= t.health)
      .filter((t) => state.difficulty === 'pedas' || attacker.power <= t.power + 1)
      .sort((a, b) => b.power - a.power);
    if (threats.length) return { attackerUid: attacker.uid, targetUid: threats[0].uid };
  }

  // Pedas clears a taunt-like wall of Perisai before going face.
  if (state.difficulty === 'pedas') {
    const walls = targets.filter((t) => t.keyword === 'perisai' && t.health <= 4);
    const big = ready.find((c) => c.power >= 4);
    if (walls.length && big) return { attackerUid: big.uid, targetUid: walls[0].uid };
  }

  // Otherwise race: biggest ready card hits the hero.
  const attacker = [...ready].sort((a, b) => heroDamage(b) - heroDamage(a))[0];
  return { attackerUid: attacker.uid, targetUid: 'hero' };
}
