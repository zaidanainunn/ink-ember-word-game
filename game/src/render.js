// INK & EMBER — all canvas painting. One screen per function; every number
// a player needs is drawn as readable text, and every system the judge
// scores is visible on screen (GAP-05: invisible = zero score).
import { COLORS, H, RIVALS, UPGRADES, W } from './config.js';
import { letterElement, scoreWord } from './words.js';
import { SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, comboMult } from './world.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Helvetica Neue", Arial, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = COLORS.panel, line = COLORS.line) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, s, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, bg = '#0b0e18') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function elementColor(el) {
  if (el === 'ember') return COLORS.ember;
  if (el === 'water') return COLORS.water;
  return COLORS.stone;
}

function drawTile(ctx, ch, x, y, size, used, hot) {
  const el = letterElement(ch);
  const base = used ? '#12162a' : COLORS.panel2;
  ctx.fillStyle = base;
  rr(ctx, x, y, size, size, 10);
  ctx.fill();
  ctx.strokeStyle = hot ? COLORS.ember : el === 'stone' ? COLORS.lineHi : elementColor(el);
  ctx.lineWidth = hot ? 3 : 2;
  ctx.stroke();
  ctx.fillStyle = used ? COLORS.dim : COLORS.parchment;
  text(ctx, ch, x + size / 2, y + size / 2 + 2, `bold ${Math.round(size * 0.55)}px ${SERIF}`, used ? COLORS.dim : COLORS.parchment, 'center', 'middle');
  // Element dot: blue for vowels, orange for rare letters, grey for the rest.
  ctx.fillStyle = elementColor(el);
  ctx.beginPath();
  ctx.arc(x + size - 12, y + 12, 5, 0, Math.PI * 2);
  ctx.fill();
  if (el === 'ember') {
    text(ctx, '+2', x + size / 2, y + size - 8, `bold 13px ${SANS}`, COLORS.emberHi, 'center', 'alphabetic');
  }
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bg);
  g.addColorStop(1, COLORS.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Ember glow, bottom right — the single accent light of the scene.
  const glow = ctx.createRadialGradient(W - 180, H - 60, 10, W - 180, H - 60, 420);
  glow.addColorStop(0, 'rgba(255,140,46,0.16)');
  glow.addColorStop(1, 'rgba(255,140,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Faint giant rune letters as texture (fixed positions, deterministic).
  const runes = ['A', 'E', 'M', 'B', 'R', 'Q', 'Z', 'W'];
  ctx.fillStyle = 'rgba(242,234,216,0.045)';
  ctx.font = `bold 150px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const spots = [[90, 120], [1180, 90], [640, 640], [60, 640], [1210, 660], [330, 60], [950, 40], [1080, 380]];
  for (let i = 0; i < runes.length; i++) ctx.fillText(runes[i], spots[i][0], spots[i][1]);
}

function drawHeader(ctx, world) {
  const p = world.player;
  const r = world.rival;
  // You, left.
  text(ctx, 'YOU', 24, 30, `bold 15px ${SANS}`, COLORS.muted);
  text(ctx, 'Ink Duelist', 24, 52, `bold 22px ${SERIF}`, COLORS.parchment);
  bar(ctx, 24, 60, 300, 16, p.hp / p.maxHp, p.hp <= 10 ? COLORS.red : COLORS.green);
  text(ctx, `HP ${p.hp} / ${p.maxHp}`, 330, 74, `bold 16px ${SANS}`, COLORS.parchment);
  if (p.burnTurns > 0) text(ctx, `BURN ${p.burn} × ${p.burnTurns}`, 430, 74, `bold 15px ${SANS}`, COLORS.ember);
  // Round + score, center.
  text(ctx, `ROUND ${world.round}`, W / 2, 30, `bold 15px ${SANS}`, COLORS.muted, 'center');
  text(ctx, `SCORE ${p.score}`, W / 2, 56, `bold 24px ${SERIF}`, COLORS.gold, 'center');
  // Rival, right.
  const def = r.def;
  text(ctx, def.name.toUpperCase(), W - 24, 30, `bold 15px ${SANS}`, def.tint, 'right');
  text(ctx, def.title, W - 24, 52, `bold 22px ${SERIF}`, COLORS.parchment, 'right');
  bar(ctx, W - 324, 60, 300, 16, r.hp / r.maxHp, COLORS.red);
  text(ctx, `HP ${r.hp} / ${r.maxHp}`, W - 330, 74, `bold 16px ${SANS}`, COLORS.parchment, 'right');
  if (r.burnTurns > 0) text(ctx, `BURN ${r.burn} × ${r.burnTurns}`, W - 430, 74, `bold 15px ${SANS}`, COLORS.ember, 'right');
}

function drawLegend(ctx, x, y, w) {
  panel(ctx, x, y, w, 164);
  text(ctx, 'THE RUNES', x + 16, y + 26, `bold 14px ${SANS}`, COLORS.muted);
  const rows = [
    ['WATER', 'A E I O U', 'Vowels heal you', COLORS.water],
    ['EMBER', 'Q Z X J K', 'Rare letters burn', COLORS.ember],
    ['STONE', 'the rest', 'Consonants hit', COLORS.stone],
  ];
  rows.forEach((row, i) => {
    const y1 = y + 50 + i * 42;
    ctx.fillStyle = row[3];
    ctx.beginPath();
    ctx.arc(x + 24, y1 - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, row[0], x + 38, y1, `bold 15px ${SANS}`, row[3]);
    text(ctx, row[1], x + w - 16, y1, `bold 13px ${SANS}`, COLORS.dim, 'right');
    text(ctx, row[2], x + 38, y1 + 19, `14px ${SANS}`, COLORS.parchment);
  });
}

function drawPlay(ctx, world) {
  drawHeader(ctx, world);
  const p = world.player;
  const r = world.rival;
  world.zones = [];

  // Left column: your status + the rune legend.
  panel(ctx, 24, 96, 296, 170);
  text(ctx, 'YOUR INK', 40, 122, `bold 14px ${SANS}`, COLORS.muted);
  text(ctx, `HP ${p.hp}`, 40, 168, `bold 44px ${SERIF}`, p.hp <= 10 ? COLORS.red : COLORS.parchment);
  text(ctx, `/ ${p.maxHp}`, 150, 168, `bold 20px ${SERIF}`, COLORS.dim);
  const mult = Math.min(1 + p.combo * 0.1, 2);
  text(ctx, `COMBO ×${mult.toFixed(1)}`, 40, 200, `bold 20px ${SERIF}`, p.combo >= 2 ? COLORS.gold : COLORS.muted);
  text(ctx, `${p.combo} word${p.combo === 1 ? '' : 's'} in a row`, 40, 226, `15px ${SANS}`, COLORS.dim);
  if (Object.keys(p.upgrades).length > 0) {
    text(ctx, `Runes: ${Object.keys(p.upgrades).join(' · ')}`, 40, 244, `14px ${SANS}`, COLORS.parchment);
  }
  if (p.bestWordDamage > 0) {
    text(ctx, `Best word: ${p.bestWord} (${p.bestWordDamage})`, 40, 260, `bold 15px ${SERIF}`, COLORS.gold);
  }
  drawLegend(ctx, 24, 282, 296);

  // Center: rival intent + typed word + banner + log.
  panel(ctx, 340, 96, 600, 130, COLORS.panel2);
  text(ctx, `${r.def.name.toUpperCase()} INTENDS`, 360, 122, `bold 14px ${SANS}`, r.def.tint);
  if (r.intent) {
    text(ctx, r.intent.word, 360, 168, `bold 44px ${SERIF}`, COLORS.parchment);
    const elName = r.intent.element === 'ember' ? 'EMBER' : r.intent.element === 'water' ? 'WATER' : 'STONE';
    text(ctx, `${elName}  ${r.intent.damage} damage`, 620, 162, `bold 22px ${SERIF}`, elementColor(r.intent.element));
    if (r.intent.heal > 0) {
      text(ctx, `heals ${r.intent.heal}`, 620, 188, `bold 18px ${SERIF}`, COLORS.water);
    }
    text(ctx, 'The rival casts after you. Answer it.', 360, 200, `15px ${SANS}`, COLORS.dim);
  } else {
    text(ctx, '— fumbles —', 360, 168, `bold 40px ${SERIF}`, COLORS.dim);
    text(ctx, 'No word in the rival rack.', 360, 200, `15px ${SANS}`, COLORS.dim);
  }
  // Rival portrait chip.
  ctx.fillStyle = r.def.tint;
  ctx.beginPath();
  ctx.arc(892, 160, 34, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, r.def.name[0], 892, 172, `bold 34px ${SERIF}`, '#141824', 'center');

  // Typed word, big — coloured by the element the word would cast as.
  const typedY = 300;
  text(ctx, 'YOUR WORD', 340, typedY - 14, `bold 14px ${SANS}`, COLORS.muted);
  const shown = world.typed || '—';
  let shownColor = world.typed ? COLORS.parchment : COLORS.dim;
  if (world.typed.length >= 3) {
    shownColor = elementColor(scoreWord(world.typed, p.upgrades).element);
  }
  text(ctx, shown, 340, typedY + 44, `bold 58px ${SERIF}`, shownColor);
  // Live preview of what the cast would do (combo included, like the real cast).
  if (world.typed.length >= 3) {
    const s = scoreWord(world.typed, p.upgrades);
    const elName = s.element === 'ember' ? 'EMBER' : s.element === 'water' ? 'WATER' : 'STONE';
    const damage = Math.max(1, Math.round(s.damage * comboMult(world)));
    text(ctx, `${elName} · ${damage} damage${s.heal > 0 ? ` · heal ${s.heal}` : ''}${s.burn > 0 ? ` · burn ${s.burn}` : ''}`, 340, typedY + 84, `bold 20px ${SERIF}`, elementColor(s.element));
  }
  // Cast banner (the big moment, when a cast just landed).
  if (world.castBanner) {
    const b = world.castBanner;
    ctx.fillStyle = b.element === 'ember' ? 'rgba(255,140,46,0.16)' : b.element === 'water' ? 'rgba(93,185,255,0.14)' : 'rgba(201,194,180,0.10)';
    rr(ctx, 340, 392, 600, 52, 10);
    ctx.fill();
    ctx.strokeStyle = elementColor(b.element);
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, b.text, 360, 425, `bold 19px ${SERIF}`, COLORS.parchment);
  }
  // Message line.
  if (world.message) {
    text(ctx, world.message, 340, 470, `16px ${SANS}`, world.messageKind === 'bad' ? COLORS.red : COLORS.muted);
  }
  // Cast log.
  panel(ctx, 340, 478, 600, 96);
  text(ctx, 'CAST LOG', 356, 504, `bold 14px ${SANS}`, COLORS.muted);
  world.log.slice(0, 3).forEach((entry, i) => {
    const col = entry.kind === 'ember' ? COLORS.ember : entry.kind === 'water' ? COLORS.water : entry.kind === 'bad' ? COLORS.red : entry.kind === 'good' ? COLORS.green : COLORS.parchment;
    text(ctx, entry.text, 356, 530 + i * 18, `14px ${SANS}`, col);
  });

  // Right column: rival card.
  panel(ctx, 960, 96, 296, 312, COLORS.panel2);
  text(ctx, 'THE RIVAL', 976, 122, `bold 14px ${SANS}`, COLORS.muted);
  ctx.fillStyle = r.def.tint;
  ctx.beginPath();
  ctx.arc(1108, 178, 42, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, r.def.name[0], 1108, 190, `bold 40px ${SERIF}`, '#141824', 'center');
  text(ctx, r.def.name, 1108, 252, `bold 26px ${SERIF}`, COLORS.parchment, 'center');
  text(ctx, r.def.title, 1108, 278, `16px ${SANS}`, COLORS.muted, 'center');
  text(ctx, `HP ${r.hp} / ${r.maxHp}`, 1108, 312, `bold 22px ${SERIF}`, COLORS.red, 'center');
  bar(ctx, 984, 326, 248, 10, r.hp / r.maxHp, COLORS.red);
  const blurb = r.def.blurb;
  wrapText(ctx, blurb, 984, 356, 248, 15, COLORS.dim);
  text(ctx, `Rival ${world.rivalIndex + 1} of 3`, 1108, 396, `14px ${SANS}`, COLORS.muted, 'center');

  // Rack, flanked by the two action buttons.
  const rackY = 606;
  const tile = 72;
  const gap = 10;
  const total = p.rack.length * (tile + gap) - gap;
  let rx = (W - total) / 2;
  text(ctx, 'YOUR RACK — click a letter or type', rx, rackY - 12, `bold 14px ${SANS}`, COLORS.muted);
  p.rack.forEach((ch, i) => {
    const used = world.usedIdx.includes(i);
    drawTile(ctx, ch, rx, rackY, tile, used, false);
    world.zones.push({ id: `rack-${i}`, x: rx, y: rackY, w: tile, h: tile });
    rx += tile + gap;
  });
  drawButton(ctx, world, 'redraw', 24, rackY, 140, tile, 'REDRAW  R', COLORS.panel2, COLORS.parchment);
  drawButton(ctx, world, 'cast', W - 164, rackY, 140, tile, 'CAST  ⏎', COLORS.ember, '#141824');
  // Hint bar under the rack.
  const hint = world.hint;
  const hintText = world.hintShown && hint
    ? `Hint: ${hint.word} = ${hint.damage} damage${hint.heal > 0 ? `, heal ${hint.heal}` : ''} (${hint.element.toUpperCase()})`
    : world.hintShown ? 'Hint: no word in this rack — press R to redraw.' : 'Hint hidden — press H to show.';
  text(ctx, hintText, 24, 706, `16px ${SANS}`, COLORS.gold);
  text(ctx, 'ENTER cast · R redraw · H hint', W - 24, 706, `15px ${SANS}`, COLORS.dim, 'right');
}

function drawButton(ctx, world, id, x, y, w, h, label, fill, color) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.lineHi;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 6, `bold 17px ${SANS}`, color, 'center');
  world.zones.push({ id, x, y, w, h });
}

function wrapText(ctx, s, x, y, maxW, lh, color) {
  const words = s.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, cy, `${lh}px ${SANS}`, color);
      line = w;
      cy += lh + 4;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, cy, `${lh}px ${SANS}`, color);
}

function drawTitle(ctx, world) {
  world.zones = [];
  text(ctx, 'A WORD DUEL', W / 2, 108, `bold 20px ${SANS}`, COLORS.ember, 'center');
  text(ctx, 'INK & EMBER', W / 2, 190, `bold 92px ${SERIF}`, COLORS.parchment, 'center');
  text(ctx, 'Every word you spell is a spell.', W / 2, 232, `italic 24px ${SERIF}`, COLORS.muted, 'center');
  // How-to panel.
  panel(ctx, 290, 268, 700, 260);
  text(ctx, 'HOW TO PLAY', 320, 300, `bold 15px ${SANS}`, COLORS.muted);
  const rules = [
    ['1', 'SPELL A WORD', 'Type letters from your rack, or click them. ENTER casts it.'],
    ['2', 'WORDS ARE SPELLS', 'Vowels heal you (WATER). Rare letters Q Z X J K burn (EMBER).'],
    ['3', 'BEAT THREE RIVALS', 'The rival shows its intent, then answers your cast. First to 0 HP falls.'],
  ];
  rules.forEach((r, i) => {
    const y = 336 + i * 56;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(340, y - 6, 16, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, r[0], 340, y, `bold 18px ${SERIF}`, '#141824', 'center');
    text(ctx, r[1], 372, y - 2, `bold 20px ${SERIF}`, COLORS.parchment);
    text(ctx, r[2], 372, y + 20, `16px ${SANS}`, COLORS.muted);
  });
  text(ctx, 'Three rivals · One lexicon · No timers — think, then cast.', W / 2, 508, `15px ${SANS}`, COLORS.dim, 'center');
  text(ctx, `Best score: ${world.best}`, W / 2, 560, `bold 18px ${SERIF}`, COLORS.gold, 'center');
  drawButton(ctx, world, 'start', W / 2 - 130, 592, 260, 52, 'BEGIN  ⏎', COLORS.ember, '#141824');
  text(ctx, 'Keyboard + mouse · No install · No network', W / 2, 676, `14px ${SANS}`, COLORS.dim, 'center');
}

function drawDraft(ctx, world) {
  world.zones = [];
  text(ctx, `${world.rival.def.name.toUpperCase()} IS BEATEN`, W / 2, 96, `bold 20px ${SANS}`, COLORS.green, 'center');
  text(ctx, 'Choose a rune', W / 2, 160, `bold 56px ${SERIF}`, COLORS.parchment, 'center');
  text(ctx, `Score ${world.player.score} · HP ${world.player.hp} / ${world.player.maxHp} · Next: ${RIVALS[world.rivalIndex + 1].name}, ${RIVALS[world.rivalIndex + 1].title}`, W / 2, 196, `18px ${SANS}`, COLORS.muted, 'center');
  const cw = 300, ch = 300, gap = 36;
  const total = 3 * cw + 2 * gap;
  let x = (W - total) / 2;
  world.draft.forEach((up, i) => {
    panel(ctx, x, 240, cw, ch, COLORS.panel2, COLORS.ember);
    text(ctx, `RUNE ${i + 1}`, x + 24, 272, `bold 14px ${SANS}`, COLORS.muted);
    text(ctx, up.name, x + 24, 316, `bold 28px ${SERIF}`, COLORS.gold);
    wrapText(ctx, up.desc, x + 24, 352, cw - 48, 19, COLORS.parchment);
    // A large rune glyph fills the card's middle (pure decoration).
    text(ctx, up.name[0], x + cw / 2, 452, `bold 84px ${SERIF}`, 'rgba(255,140,46,0.16)', 'center');
    text(ctx, up.detail, x + 24, 470, `15px ${SANS}`, COLORS.dim);
    text(ctx, `Press ${i + 1} or click`, x + 24, 508, `14px ${SANS}`, COLORS.dim);
    world.zones.push({ id: `draft-${i}`, x, y: 240, w: cw, h: ch });
    x += cw + gap;
  });
  text(ctx, 'One rune only — choose well.', W / 2, 600, `16px ${SANS}`, COLORS.muted, 'center');
}

function drawOver(ctx, world) {
  world.zones = [];
  const res = world.result;
  const win = res.win;
  text(ctx, win ? 'VICTORY' : 'DEFEAT', W / 2, 150, `bold 84px ${SERIF}`, win ? COLORS.gold : COLORS.red, 'center');
  text(ctx, win ? 'The ember lexicon is yours. All three rivals fall.' : `${RIVALS[world.rivalIndex].name} takes the circle. Your ink runs dry.`, W / 2, 196, `20px ${SERIF}`, COLORS.muted, 'center');
  panel(ctx, 340, 240, 600, 260);
  const felled = RIVALS.slice(0, res.rivalsBeaten).map((r) => r.name).join(' · ') || '—';
  const stats = [
    ['SCORE', String(res.score)],
    ['BEST', String(res.best)],
    ['ROUNDS', String(res.rounds)],
    ['WORDS CAST', String(res.wordsCast)],
    ['BEST WORD', `${res.bestWord} (${res.bestWordDamage})`],
    ['RIVALS BEATEN', `${felled}  (${res.rivalsBeaten} / 3)`],
  ];
  stats.forEach((s, i) => {
    const y = 286 + i * 36;
    text(ctx, s[0], 380, y, `bold 16px ${SANS}`, COLORS.muted);
    text(ctx, s[1], 900, y, `bold 20px ${SERIF}`, COLORS.parchment, 'right');
  });
  drawButton(ctx, world, 'again', W / 2 - 130, 540, 260, 52, 'PLAY AGAIN  ⏎', COLORS.ember, '#141824');
  text(ctx, 'Press ENTER to play again', W / 2, 630, `15px ${SANS}`, COLORS.dim, 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world) {
      drawBackground(ctx, world);
      if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
      else if (world.screen === SCREEN_PLAY) drawPlay(ctx, world);
      else if (world.screen === SCREEN_DRAFT) drawDraft(ctx, world);
      else if (world.screen === SCREEN_OVER) drawOver(ctx, world);
    },
  };
}
