// main.js — one job: glue. Canvas, game loop, mode transitions.
import { W, H } from './config.js';
import { seedFromUrl } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, update } from './world.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas, W, H);
const audio = createAudio();
const world = createWorld(seedFromUrl());

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShot(world, shot);

function handleTransitions() {
  const p = input.pressed;
  if (p.size > 0 && input.anyGesture) audio.unlock();
  if (world.frozen) return;

  if (world.mode === 'title') {
    if (p.has('enter') || p.has('click')) {
      startGame(world);
      audio.start();
    }
  } else if (world.mode === 'playing') {
    if (p.has('p') || p.has('escape')) world.mode = 'paused';
    else if (p.has('r')) { startGame(world); audio.start(); }
  } else if (world.mode === 'paused') {
    if (p.has('p') || p.has('escape') || p.has('enter')) world.mode = 'playing';
    else if (p.has('r')) { startGame(world); audio.start(); }
  } else if (world.mode === 'gameover') {
    if (p.has('r') || p.has('enter') || p.has('click')) {
      startGame(world);
      audio.start();
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  handleTransitions();
  update(world, input, dt, audio);
  draw(ctx, world);
  input.pressed.clear();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: let automated playtests read state and drive the loop
// through the same public transitions a player uses.
window.__game = {
  world,
  input,
  start: () => { startGame(world); },
  snapshot: () => ({
    mode: world.mode,
    score: world.score,
    wave: world.wave,
    lives: world.lives,
    school: world.school.length,
    strays: world.strays.length,
    banked: world.totalBanked,
    manta: { x: Math.round(world.manta.x), y: Math.round(world.manta.y) },
    gate: { x: world.gate.x, y: Math.round(world.gate.y) },
  }),
};
