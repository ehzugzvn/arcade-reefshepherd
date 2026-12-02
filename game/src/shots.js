// shots.js — one job: staged deterministic states for screenshots.
// ?shot=cover|title|wave|gameover freezes a composed peak-action frame.
// Normal play never touches this file's staging.
import { addSchoolFish, spawnStray, spawnPearlArc } from './world.js';

function placeSchoolArc(world, cx, cy, n) {
  // A trailing S-curve behind the manta: every fish visible in frame,
  // each angled along the curve toward the leader.
  world.school = [];
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({
      x: cx - 92 - i * 25,
      y: cy + 34 + Math.sin(i * 0.58) * 52 + i * 4,
    });
  }
  for (let i = 0; i < n; i++) {
    addSchoolFish(world, pts[i].x, pts[i].y);
    const f = world.school[world.school.length - 1];
    const ahead = i === 0 ? { x: cx, y: cy } : pts[i - 1];
    f.angle = Math.atan2(ahead.y - pts[i].y, ahead.x - pts[i].x);
  }
}

function jelly(world, x, y, r, phase) {
  return { x, y, baseX: x, phase, r, drift: 10, touchCd: 0 };
}
function shark(world, x, y, dir, phase) {
  return { x, y, vx: dir * 130, vy: 0, dir, phase, touchCd: 0 };
}

export function applyShot(world, name) {
  world.frozen = true;
  world.t = 12.96; // blink phase at peak brightness for title/game-over
  world.particles = [];
  world.floats = [];
  world.banner = null;
  world.shake = 0;
  world.flash = 0;

  if (name === 'title') {
    world.mode = 'title';
    world.manta.x = 510; world.manta.y = 362;
    world.manta.angle = -0.2; world.manta.flap = 1.1;
    placeSchoolArc(world, 510, 362, 11);
    world.strays = [];
    spawnStray(world, 210, 210); spawnStray(world, 760, 250); spawnStray(world, 880, 425);
    world.jellies = [jelly(world, 905, 215, 38, 1.2), jelly(world, 250, 520, 32, 3.4)];
    world.sharks = [shark(world, 1010, 585, -1, 0.6)];
    world.gate.x = 1135; world.gate.y = 350;
    spawnPearlArc(world, 640, 560);
    return true;
  }

  if (name === 'cover') {
    // Peak mid-action: huge manta, 14-fish glowing school, gate ready to bank.
    world.mode = 'playing';
    world.wave = 3; world.score = 12450; world.lives = 3;
    world.bankedThisWave = 5;
    world.manta.x = 560; world.manta.y = 340;
    world.manta.angle = -0.28; world.manta.flap = 0.9;
    world.manta.vx = 260; world.manta.vy = -30; world.manta.invuln = 0; world.manta.dashCd = 0;
    placeSchoolArc(world, 560, 340, 14);
    world.strays = [];
    spawnStray(world, 790, 255); spawnStray(world, 862, 330);
    spawnStray(world, 735, 475); spawnStray(world, 268, 158);
    world.jellies = [
      jelly(world, 925, 215, 38, 0.7),
      jelly(world, 955, 505, 36, 2.9),
      jelly(world, 175, 225, 33, 4.4),
    ];
    world.sharks = [shark(world, 845, 152, -1, 1.8)];
    world.gate.x = 1135; world.gate.y = 345; world.gate.cooldown = 0;
    spawnPearlArc(world, 640, 565);
    world.currentX = 58; world.currentY = 10;
    world.floats = [
      { x: 712, y: 198, text: '+1 FISH  x5', color: '#ffd94d', size: 32, life: 1.4, vy: 0 },
      { x: 415, y: 165, text: 'SCHOOL x5!', color: '#5ff2c8', size: 36, life: 1.4, vy: 0 },
    ];
    return true;
  }

  if (name === 'wave') {
    // Later wave, visibly harder: six jellies, two sharks, strong current.
    world.mode = 'playing';
    world.wave = 6; world.score = 38920; world.lives = 2;
    world.bankedThisWave = 9;
    world.manta.x = 455; world.manta.y = 400;
    world.manta.angle = -0.18; world.manta.flap = 2.2;
    world.manta.vx = 240; world.manta.vy = 40; world.manta.invuln = 0; world.manta.dashCd = 0.6;
    placeSchoolArc(world, 455, 400, 8);
    world.strays = [];
    spawnStray(world, 730, 180); spawnStray(world, 810, 520); spawnStray(world, 175, 230);
    world.jellies = [
      jelly(world, 700, 150, 38, 0.4), jelly(world, 845, 300, 42, 1.9),
      jelly(world, 760, 480, 35, 3.1), jelly(world, 980, 180, 34, 4.2),
      jelly(world, 300, 160, 32, 5.0), jelly(world, 985, 540, 39, 2.2),
    ];
    world.sharks = [shark(world, 885, 152, -1, 0.9), shark(world, 265, 562, 1, 3.3)];
    world.gate.x = 1135; world.gate.y = 345; world.gate.cooldown = 0;
    spawnPearlArc(world, 565, 588);
    world.currentX = -112; world.currentY = -18;
    world.floats = [
      { x: 655, y: 318, text: 'SCATTERED!', color: '#ff9de2', size: 32, life: 1.3, vy: 0 },
      { x: 430, y: 158, text: 'CURRENT RISING!', color: '#aaf0e1', size: 30, life: 1.3, vy: 0 },
    ];
    return true;
  }

  if (name === 'gameover') {
    world.mode = 'gameover';
    world.wave = 5; world.score = 27480; world.lives = 0;
    world.totalBanked = 41;
    world.stats.bestSchool = 16;
    world.stats.pearls = 13;
    world.stats.collected = 57;
    world.manta.x = 380; world.manta.y = 430;
    world.manta.angle = 0.3; world.manta.flap = 0.4;
    placeSchoolArc(world, 380, 430, 6);
    world.strays = [];
    spawnStray(world, 820, 230); spawnStray(world, 900, 480);
    world.jellies = [jelly(world, 940, 200, 38, 1.1), jelly(world, 240, 200, 33, 3.8)];
    world.sharks = [shark(world, 960, 590, -1, 2.0)];
    world.gate.x = 1135; world.gate.y = 350;
    spawnPearlArc(world, 640, 565);
    return true;
  }

  world.frozen = false;
  return false;
}
