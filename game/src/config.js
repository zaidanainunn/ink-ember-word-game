// INK & EMBER — configuration: one visual direction, one accent rule.
// Direction: ink-dark parchment world (deep indigo panels, warm parchment text).
// Accent rule: ember orange is ONLY for fire / damage / primary actions.
// Water blue is only for vowels / healing. Everything else stays ink + parchment.
export const W = 1280;
export const H = 720;

export const COLORS = {
  bg: '#141824',
  bg2: '#10141f',
  panel: '#1b2340',
  panel2: '#232c4d',
  line: '#2c3a5e',
  lineHi: '#4a5a8a',
  parchment: '#f2ead8',
  muted: '#aab4d4',
  dim: '#7c88ad',
  ember: '#ff8c2e',
  emberHi: '#ffb347',
  emberDim: '#7a3d12',
  water: '#5db9ff',
  waterDim: '#17456b',
  stone: '#c9c2b4',
  gold: '#ffd76a',
  red: '#ff5a5a',
  green: '#7ddc8a',
  purple: '#c9a7ff',
};

export const PLAYER_MAX_HP = 40;
export const RACK_SIZE = 7;
export const MIN_WORD = 3;
export const MAX_WORD = 7;

// Vowels are WATER (heal). Rare letters are EMBER (bonus damage + burn).
export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
export const RARE = new Set(['Q', 'Z', 'X', 'J', 'K']);
export const RARE_BONUS = 2; // +damage per rare letter
export const WATER_HEAL_PER_VOWEL = 2;
export const EMBER_BURN = 2; // damage per turn
export const EMBER_BURN_TURNS = 2;
export const GRAND_WORD_LEN = 6; // +2 damage "GRAND" bonus
export const GRAND_BONUS = 2;
export const COMBO_STEP = 0.1; // +10% damage per combo step
export const COMBO_CAP = 2.0;

// Letter draw weights: vowels common enough that words are findable.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDEEEEEEEEEEEEFFGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUUVVWWXYYZ';

export const RIVALS = [
  { name: 'Pip', title: 'The Apprentice', hp: 30, skill: 0.55, tint: '#5db9ff', blurb: 'A nervous first-year. His words are short, his aim is worse.' },
  { name: 'Mira', title: 'The Adept', hp: 38, skill: 0.78, tint: '#c9a7ff', blurb: 'A duellist of the middle halls. She reads your rack and answers in kind.' },
  { name: 'Voss', title: 'The Archmage', hp: 46, skill: 0.95, tint: '#ff8c2e', blurb: 'The keeper of the ember lexicon. He never wastes a letter.' },
];

export const UPGRADES = [
  { id: 'ember', name: 'Ember Heart', desc: 'Ember casts deal +3 damage.', detail: 'Rare letters burn brighter.' },
  { id: 'ward', name: 'Ink Ward', desc: 'Heal 4 after every rival cast.', detail: 'Your ink shields you between rounds.' },
  { id: 'rack', name: 'Seventh Rune', desc: '+1 rack slot (8 letters).', detail: 'A wider rack finds longer words.' },
  { id: 'surge', name: 'Word Surge', desc: 'Combo builds twice as fast.', detail: 'Momentum is a weapon.' },
  { id: 'mend', name: 'Deep Well', desc: 'Water casts heal +4.', detail: 'Vowels run deeper now.' },
  { id: 'keen', name: 'Keen Eye', desc: 'Hints always show the best word.', detail: 'You see the sharpest line.' },
];

export const BEST_KEY = 'ink-ember-best';
export const STORAGE_BEST = 'ink-ember-best-score';
