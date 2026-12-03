// INK & EMBER — boot and the one loop. Input is dispatched every frame,
// the world advances only on player actions (turn-based: no wall-clock in
// the rules), and the renderer paints what is there. Four screens: title,
// play, draft, game over.
//
// ?seed=N fixes the deal. ?shot=start|play|draft|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets the
// document title to SHOT_READY for the screenshot rig.
import { H, W } from './config.js';
import {
  SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE,
  backspace, chooseUpgrade, createWorld, redrawRack, startGame,
  submitWord, typeLetter,
} from './world.js';
import { attachInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(text) {
  if (status) status.textContent = text;
}

function dispatch(ev) {
  if (ev.type === 'click') {
    const zone = world.zones.find((z) => ev.x >= z.x && ev.x <= z.x + z.w && ev.y >= z.y && ev.y <= z.y + z.h);
    if (!zone) return;
    handleAction(zone.id);
    return;
  }
  if (ev.type !== 'key') return;
  const key = ev.key;
  if (world.screen === SCREEN_TITLE) {
    if (key === 'Enter' || key === ' ') { startGame(world); announce('The duel begins.'); }
    return;
  }
  if (world.screen === SCREEN_DRAFT) {
    if (key === '1' || key === '2' || key === '3') chooseUpgrade(world, Number(key) - 1);
    return;
  }
  if (world.screen === SCREEN_OVER) {
    if (key === 'Enter' || key === ' ') { startGame(world); announce('A new duel begins.'); }
    return;
  }
  if (world.screen !== SCREEN_PLAY) return;
  if (key === 'Enter') { submitWord(world); announce(world.message || 'Cast.'); return; }
  if (key === 'Backspace') { backspace(world); return; }
  if (key === 'r' || key === 'R') { redrawRack(world); return; }
  if (key === 'h' || key === 'H') { world.hintShown = !world.hintShown; return; }
  if (/^[a-zA-Z]$/.test(key)) typeLetter(world, key);
}

function handleAction(id) {
  if (id === 'start' || id === 'again') { startGame(world); announce('The duel begins.'); return; }
  if (id === 'cast') { submitWord(world); return; }
  if (id === 'redraw') { redrawRack(world); return; }
  if (id === 'hint') { world.hintShown = !world.hintShown; return; }
  if (id.startsWith('rack-')) {
    const i = Number(id.slice(5));
    const ch = world.player.rack[i];
    if (ch && !world.usedIdx.includes(i)) typeLetter(world, ch);
    return;
  }
  if (id.startsWith('draft-')) {
    chooseUpgrade(world, Number(id.slice(6)));
  }
}

attachInput(canvas, dispatch);

if (shot) {
  stageShot(shot, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      document.title = 'SHOT_READY';
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
} else {
  function frame() {
    renderer.draw(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
