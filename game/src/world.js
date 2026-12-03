// INK & EMBER — game state and rules. Turn-based word duel: the player
// spells a word, it resolves as a spell (damage / heal / burn by element),
// then the rival answers with the word it already announced as its intent.
import {
  BEST_KEY, COMBO_CAP, COMBO_STEP, EMBER_BURN, EMBER_BURN_TURNS,
  GRAND_WORD_LEN, LETTER_BAG, MIN_WORD, PLAYER_MAX_HP,
  RACK_SIZE, RARE_BONUS, RIVALS, STORAGE_BEST, UPGRADES, WATER_HEAL_PER_VOWEL,
} from './config.js';
import { findBestWord, isWord, scoreWord } from './words.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DRAFT = 'draft';
export const SCREEN_OVER = 'over';

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    round: 1,
    totalRounds: 0,
    rivalIndex: 0,
    player: {
      hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, rack: [], rackSize: RACK_SIZE,
      combo: 0, score: 0, burn: 0, burnTurns: 0, upgrades: {},
      wordsCast: 0, bestWord: '', bestWordDamage: 0,
    },
    rival: null,
    typed: '',
    usedIdx: [],
    log: [],
    message: '',
    messageKind: '',
    hint: null,
    hintShown: true,
    draft: [],
    result: null,
    castBanner: null, // {word, element, damage, heal, side, text}
    best: readBest(),
    zones: [],
  };
  return world;
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_BEST) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    window.localStorage.setItem(STORAGE_BEST, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function drawLetter(rng) {
  return LETTER_BAG[rng.int(LETTER_BAG.length)];
}

export function dealRack(world, size) {
  const rack = [];
  for (let i = 0; i < size; i++) rack.push(drawLetter(world.rng));
  return rack;
}

function log(world, text, kind = 'info') {
  world.log.unshift({ text, kind });
  if (world.log.length > 4) world.log.length = 4;
}

export function computeHint(world) {
  // Only letters not already spent on the typed word can form the hint.
  // Keen Eye makes the hint always the best word; without it the hint is a
  // good-but-not-perfect suggestion (skill 0.6 picks a random playable word).
  const unused = world.player.rack.filter((_, i) => !world.usedIdx.includes(i));
  const skill = world.player.upgrades.keen ? 1 : 0.6;
  const best = findBestWord(unused, world.rng, skill);
  if (!best) { world.hint = null; return; }
  const s = scoreWord(best, world.player.upgrades);
  // The hint shows the damage the cast would actually deal (combo included).
  const damage = Math.max(1, Math.round(s.damage * comboMult(world)));
  world.hint = { word: best, damage, heal: s.heal, element: s.element };
}

export function computeIntent(world) {
  const rival = world.rival;
  if (!rival) return;
  const def = RIVALS[world.rivalIndex];
  const word = findBestWord(rival.rack, world.rng, def.skill);
  if (!word) {
    rival.intentWord = null;
    rival.intent = null;
    return;
  }
  const s = scoreWord(word, {});
  rival.intentWord = word;
  rival.intent = { word, damage: s.damage, heal: s.heal, element: s.element };
}

export function startDuel(world, rivalIndex) {
  const def = RIVALS[rivalIndex];
  world.rivalIndex = rivalIndex;
  world.round = 1;
  world.screen = SCREEN_PLAY;
  world.typed = '';
  world.usedIdx = [];
  world.log = [];
  world.draft = [];
  world.castBanner = null;
  world.player.combo = 0;
  world.player.burn = 0;
  world.player.burnTurns = 0;
  world.player.rack = dealRack(world, world.player.rackSize);
  world.rival = {
    def, hp: def.hp, maxHp: def.hp,
    rack: dealRack(world, RACK_SIZE),
    intentWord: null, intent: null, burn: 0, burnTurns: 0,
  };
  computeIntent(world);
  computeHint(world);
  log(world, `${def.name} ${def.title} steps into the circle.`, 'info');
  log(world, def.blurb, 'info');
  world.message = 'Spell a word from your rack — ENTER casts it.';
  world.messageKind = 'info';
}

export function startGame(world) {
  world.player.hp = PLAYER_MAX_HP;
  world.player.maxHp = PLAYER_MAX_HP;
  world.player.score = 0;
  world.player.combo = 0;
  world.player.upgrades = {};
  world.player.rackSize = RACK_SIZE;
  world.player.wordsCast = 0;
  world.player.bestWord = '';
  world.player.bestWordDamage = 0;
  world.player.burn = 0;
  world.player.burnTurns = 0;
  world.result = null;
  startDuel(world, 0);
}

function applyBurn(world, side) {
  const who = side === 'player' ? world.player : world.rival;
  if (!who || who.burnTurns <= 0 || who.burn <= 0) return;
  who.hp = Math.max(0, who.hp - who.burn);
  log(world, `${side === 'player' ? 'You' : who.def.name} burn${side === 'player' ? '' : 's'} for ${who.burn}.`, 'burn');
  who.burnTurns -= 1;
  if (who.burnTurns === 0) who.burn = 0;
}

export function typeLetter(world, ch) {
  if (world.screen !== SCREEN_PLAY) return;
  const up = ch.toUpperCase();
  const idx = world.player.rack.findIndex((c, i) => c === up && !world.usedIdx.includes(i));
  if (idx === -1) return;
  world.usedIdx.push(idx);
  world.typed += up;
  world.message = '';
}

export function backspace(world) {
  if (world.screen !== SCREEN_PLAY) return;
  if (world.typed.length === 0) return;
  world.typed = world.typed.slice(0, -1);
  world.usedIdx.pop();
  world.message = '';
}

export function redrawRack(world) {
  if (world.screen !== SCREEN_PLAY) return;
  world.player.rack = dealRack(world, world.player.rackSize);
  world.typed = '';
  world.usedIdx = [];
  world.player.combo = 0;
  computeHint(world);
  world.message = 'Rack redrawn — combo lost.';
  world.messageKind = 'info';
  log(world, 'You redraw your rack.', 'info');
}

function refillRack(world, side) {
  const who = side === 'player' ? world.player : world.rival;
  const size = side === 'player' ? world.player.rackSize : RACK_SIZE;
  while (who.rack.length < size) who.rack.push(drawLetter(world.rng));
}

function consumeTyped(world) {
  const used = new Set(world.usedIdx);
  world.player.rack = world.player.rack.filter((_, i) => !used.has(i));
  world.typed = '';
  world.usedIdx = [];
  refillRack(world, 'player');
}

function comboMult(world) {
  const step = world.player.upgrades.surge ? COMBO_STEP * 2 : COMBO_STEP;
  return Math.min(1 + world.player.combo * step, COMBO_CAP);
}

export { comboMult };

export function submitWord(world) {
  if (world.screen !== SCREEN_PLAY) return;
  const word = world.typed;
  if (word.length < MIN_WORD) {
    world.message = `Too short — words need at least ${MIN_WORD} letters.`;
    world.messageKind = 'bad';
    return;
  }
  if (!isWord(word)) {
    world.message = `"${word}" is not in the lexicon — it fizzles.`;
    world.messageKind = 'bad';
    log(world, `"${word}" fizzles — not a word.`, 'bad');
    return;
  }
  const p = world.player;
  const s = scoreWord(word, p.upgrades);
  const mult = comboMult(world);
  const damage = Math.max(1, Math.round(s.damage * mult));
  const heal = s.heal;
  const rival = world.rival;
  rival.hp = Math.max(0, rival.hp - damage);
  if (s.burn > 0) { rival.burn = s.burn; rival.burnTurns = s.burnTurns; }
  p.hp = Math.min(p.maxHp, p.hp + heal);
  p.score += damage + heal + (word.length >= GRAND_WORD_LEN ? 5 : 0);
  p.combo += 1;
  p.wordsCast += 1;
  if (damage > p.bestWordDamage) { p.bestWordDamage = damage; p.bestWord = word; }
  const elName = s.element === 'ember' ? 'EMBER' : s.element === 'water' ? 'WATER' : 'STONE';
  const banner = `You cast ${word} — ${elName} ${damage} damage${heal > 0 ? `, heal ${heal}` : ''}${s.burn > 0 ? `, burn ${s.burn}` : ''}${mult > 1 ? ` (combo x${mult.toFixed(1)})` : ''}`;
  world.castBanner = { word, element: s.element, damage, heal, side: 'player', text: banner };
  log(world, banner, s.element);
  world.message = '';
  consumeTyped(world);
  computeHint(world);
  if (rival.hp <= 0) {
    rivalDefeated(world);
    return;
  }
  rivalCast(world);
}

function rivalCast(world) {
  const rival = world.rival;
  const def = rival.def;
  const intent = rival.intent;
  if (!intent) {
    log(world, `${def.name} fumbles — no word in the rack.`, 'info');
    rival.rack = dealRack(world, RACK_SIZE);
    computeIntent(world);
    endRound(world);
    return;
  }
  const s = scoreWord(intent.word, {});
  const damage = s.damage;
  world.player.hp = Math.max(0, world.player.hp - damage);
  if (s.burn > 0) { world.player.burn = s.burn; world.player.burnTurns = s.burnTurns; }
  if (s.heal > 0) rival.hp = Math.min(rival.maxHp, rival.hp + s.heal);
  const elName = s.element === 'ember' ? 'EMBER' : s.element === 'water' ? 'WATER' : 'STONE';
  log(world, `${def.name} casts ${intent.word} — ${elName} ${damage} damage${s.heal > 0 ? `, heals ${s.heal}` : ''}${s.burn > 0 ? `, burn ${s.burn}` : ''}.`, s.element);
  if (world.player.upgrades.ward) {
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 4);
    log(world, 'Ink Ward mends you for 4.', 'water');
  }
  // Rival refills the letters it spent.
  const spent = intent.word.split('');
  for (const ch of spent) {
    const i = rival.rack.indexOf(ch);
    if (i !== -1) rival.rack.splice(i, 1);
  }
  refillRack(world, 'rival');
  if (world.player.hp <= 0) {
    gameOver(world, false);
    return;
  }
  endRound(world);
}

function endRound(world) {
  world.totalRounds += 1;
  applyBurn(world, 'player');
  applyBurn(world, 'rival');
  if (world.player.hp <= 0) { gameOver(world, false); return; }
  if (world.rival.hp <= 0) { rivalDefeated(world); return; }
  world.round += 1;
  computeIntent(world);
  computeHint(world);
}

function rivalDefeated(world) {
  const def = world.rival.def;
  const p = world.player;
  const bonus = 25 + p.hp * 2;
  p.score += bonus;
  p.hp = Math.min(p.maxHp, p.hp + 6);
  log(world, `${def.name} is beaten! +${bonus} score, +6 HP restored.`, 'good');
  if (world.rivalIndex >= RIVALS.length - 1) {
    gameOver(world, true);
    return;
  }
  world.screen = SCREEN_DRAFT;
  world.draft = pickDraft(world);
  world.message = '';
}

function pickDraft(world) {
  const pool = UPGRADES.filter((u) => !world.player.upgrades[u.id]);
  const shuffled = world.rng.shuffle(pool);
  return shuffled.slice(0, 3);
}

export function chooseUpgrade(world, index) {
  if (world.screen !== SCREEN_DRAFT) return;
  const up = world.draft[index];
  if (!up) return;
  world.player.upgrades[up.id] = true;
  if (up.id === 'rack') world.player.rackSize = 8;
  log(world, `You take the ${up.name} rune.`, 'good');
  startDuel(world, world.rivalIndex + 1);
}

function gameOver(world, win) {
  const p = world.player;
  const score = p.score + (win ? 100 : 0);
  const best = Math.max(world.best, score);
  if (score > world.best) {
    world.best = score;
    saveBest(score);
  }
  world.result = {
    win, score, best, rounds: world.totalRounds,
    wordsCast: p.wordsCast, bestWord: p.bestWord || '—',
    bestWordDamage: p.bestWordDamage, rivalsBeaten: win ? RIVALS.length : world.rivalIndex,
  };
  world.screen = SCREEN_OVER;
  world.castBanner = null;
}
