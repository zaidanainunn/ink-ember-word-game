// INK & EMBER — staged scenes for the screenshots. Each shot builds a
// fixed, deterministic game state (no Date, no unseeded random) so the
// screenshot rig can re-take the same frame byte for byte.
import {
  SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE,
  computeHint, startGame,
} from './world.js';
import { scoreWord } from './words.js';

// Force the world into a mid-duel state with chosen values.
function stageDuel(world, opts) {
  startGame(world);
  const p = world.player;
  const r = world.rival;
  p.hp = opts.playerHp;
  p.score = opts.score;
  p.combo = opts.combo;
  p.bestWord = opts.bestWord || '';
  p.bestWordDamage = opts.bestWordDamage || 0;
  p.upgrades = opts.upgrades || {};
  if (opts.rackSize) p.rackSize = opts.rackSize;
  p.rack = opts.rack.slice();
  world.round = opts.round;
  r.hp = opts.rivalHp;
  r.rack = opts.rivalRack.slice();
  if (opts.intentWord) {
    const s = scoreWord(opts.intentWord, {});
    r.intentWord = opts.intentWord;
    r.intent = { word: opts.intentWord, damage: s.damage, heal: s.heal, element: s.element };
  } else {
    r.intentWord = null;
    r.intent = null;
  }
  world.typed = opts.typed || '';
  world.usedIdx = opts.usedIdx || [];
  world.log = opts.log || [];
  world.castBanner = opts.banner || null;
  world.message = opts.message || '';
  world.messageKind = opts.messageKind || 'info';
  computeHint(world);
}

export function stageShot(name, world) {
  if (name === 'start') {
    world.screen = SCREEN_TITLE;
    world.best = 1240;
    return { screen: SCREEN_TITLE, best: world.best };
  }
  if (name === 'play') {
    stageDuel(world, {
      playerHp: 28, score: 148, combo: 2, round: 4,
      bestWord: 'JAZZ', bestWordDamage: 18,
      rack: ['J', 'A', 'Z', 'Z', 'E', 'A', 'R'],
      typed: 'JAZZ', usedIdx: [0, 1, 2, 3],
      rivalHp: 9, rivalRack: ['F', 'R', 'O', 'S', 'T', 'A', 'M'],
      intentWord: 'FROST',
      log: [
        { text: 'You cast JAZZ — EMBER 18 damage, burn 2 (combo x1.2)', kind: 'ember' },
        { text: 'Voss casts FROST — STONE 5 damage.', kind: 'stone' },
        { text: 'You cast QUIET — WATER 7 damage, heal 6.', kind: 'water' },
      ],
      banner: { word: 'JAZZ', element: 'ember', damage: 18, heal: 0, side: 'player', text: 'You cast JAZZ — EMBER 18 damage, burn 2 (combo x1.2)' },
      message: '',
    });
    // The hint comes from computeHint (unused letters E A R → ARE, 4 damage
    // with the x1.2 combo, heal 4) — a real suggestion, not the typed word.
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'draft') {
    startGame(world);
    const p = world.player;
    p.hp = 26;
    p.score = 173;
    p.upgrades = { ember: true };
    world.screen = SCREEN_DRAFT;
    world.draft = [
      { id: 'ward', name: 'Ink Ward', desc: 'Heal 4 after every rival cast.', detail: 'Your ink shields you between rounds.' },
      { id: 'rack', name: 'Seventh Rune', desc: '+1 rack slot (8 letters).', detail: 'A wider rack finds longer words.' },
      { id: 'surge', name: 'Word Surge', desc: 'Combo builds twice as fast.', detail: 'Momentum is a weapon.' },
    ];
    world.rivalIndex = 0;
    return { screen: SCREEN_DRAFT, best: world.best };
  }
  if (name === 'end') {
    startGame(world);
    world.screen = SCREEN_OVER;
    world.result = {
      win: true, score: 486, best: 1240, rounds: 11,
      wordsCast: 14, bestWord: 'BLAZER', bestWordDamage: 16, rivalsBeaten: 3,
    };
    world.best = 1240;
    return { screen: SCREEN_OVER, best: world.best };
  }
  throw new Error(`unknown shot: ${name}`);
}
