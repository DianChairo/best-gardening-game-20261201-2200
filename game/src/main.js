// Sunnypatch Valley boot: wire the canvas, the input and the loop together,
// and stage a screenshot scene when the page opens with ?shot=<name>.

import { newGarden, SCREENS, tick } from './state.js';
import { bindInput, setBuyHook } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { buySeeds } from './state.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let garden = newGarden();
setBuyHook((g, cropId, count) => buySeeds(g, cropId, count));

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, garden);
  // Freeze the day clock where the scene put it, so the capture is steady.
  garden.message = shot === 'title'
    ? 'Welcome to Sunnypatch Valley!'
    : 'Watered crops grow; dry crops wilt. Rain waters everything for free.';
}

function restartYear() {
  // Mutate the same object in place: the input handlers close over it.
  Object.assign(garden, newGarden());
  garden.screen = SCREENS.PLAY;
  sfx.yearEnd();
}

bindInput(canvas, garden, (action) => {
  if (action === 'restart') restartYear();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) tick(garden, dt);
  setMuted(garden.muted);
  drawScene(ctx, garden, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
