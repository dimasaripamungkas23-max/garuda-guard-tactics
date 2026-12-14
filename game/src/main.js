// Garuda Guard boot + loop. Clicks are converted from window pixels to
// the 1280x800 logical field the world and renderer share. ?seed=N fixes
// crits; ?shot=cover|move|volcano|victory stages screenshot scenes.
// window.render_game_to_text / advanceTime expose the game to playtests.

import { BOARD, FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACT, createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EV, PHASE } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function toLogical(clientX, clientY) {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  return {
    x: (clientX - (window.innerWidth - FIELD.width * scale) / 2) / scale,
    y: (clientY - (window.innerHeight - FIELD.height * scale) / 2) / scale,
  };
}
const input = createInput(canvas, toLogical);

function playEvents(events) {
  if (!events) return;
  if (events & EV.select) audio.select();
  if (events & EV.move) audio.move();
  if (events & EV.sword) audio.sword();
  if (events & EV.bow) audio.bow();
  if (events & EV.cannon) audio.cannon();
  if (events & EV.magic) audio.magic();
  if (events & EV.heal) audio.heal();
  if (events & EV.hurt) audio.hurt();
  if (events & EV.crit) audio.crit();
  if (events & EV.death) audio.death();
  if (events & EV.hornPlayer) audio.horn(true);
  if (events & EV.hornEnemy) audio.horn(false);
  if (events & EV.victory) audio.victory();
  if (events & EV.defeat) audio.defeat();
  if (events & EV.denied) audio.denied();
}

let lastPhase = '';
function announce() {
  const phase = world.state.phase;
  if (phase === lastPhase) return;
  lastPhase = phase;
  const lines = {
    [PHASE.title]: 'Garuda Guard. Click to start the battle.',
    [PHASE.player]: `Your move, turn ${world.state.turn}. ${world.state.map.objective}`,
    [PHASE.enemy]: 'Enemy phase.',
    [PHASE.mapclear]: 'Map cleared. Click for the next map.',
    [PHASE.victory]: 'Victory. The temple is saved.',
    [PHASE.defeat]: 'Defeat. Click to try again.',
  };
  if (lines[phase]) status.textContent = lines[phase];
}

function hoverTile() {
  const hover = input.hover();
  if (!hover) return null;
  const x = Math.floor((hover.x - BOARD.x) / BOARD.tile);
  const y = Math.floor((hover.y - BOARD.y) / BOARD.tile);
  return x >= 0 && y >= 0 && x < BOARD.cols && y < BOARD.rows ? { x, y } : null;
}

window.render_game_to_text = () => JSON.stringify({
  game: 'Garuda Guard — turn-based tactics',
  coordinates: `board ${BOARD.cols}x${BOARD.rows}, origin top-left, heroes start left`,
  ...world.summary(),
});

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    playEvents(world.step(STEP, { actions: input.takeActions(), click: input.takeClick() }));
  }
  renderer.draw(world, hoverTile());
  announce();
};

if (shot) {
  stageShot(shot, world);
  renderer.draw(world, null);
  requestAnimationFrame(() => {
    renderer.draw(world, null);
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    accumulator += dt;
    let actions = input.takeActions();
    const click = input.takeClick();
    if (click || actions) audio.unlock();
    if (actions & ACT.mute) audio.toggleMute();
    if (actions & ACT.full) {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.();
    }
    actions &= ~(ACT.mute | ACT.full);
    let first = true;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      playEvents(world.step(STEP, { actions: first ? actions : 0, click: first ? click : null }));
      first = false;
    }
    renderer.draw(world, hoverTile());
    announce();
  };
  requestAnimationFrame(frame);
}
