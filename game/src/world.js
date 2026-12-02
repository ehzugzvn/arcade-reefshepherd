// world.js — one job: simulation. Manta, school, gate, hazards, waves.
// No DOM, no canvas: input arrives as data, sound leaves via callbacks.
import { W, H, CFG, quotaForWave, multiplierFor } from './config.js';
import { makeRng } from './random.js';

const FISH_HUES = ['#ffd94d', '#5ff2c8', '#ff9de2', '#7dd7ff', '#ffb35c'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed, rng,
    mode: 'title', // title | playing | paused | gameover
    t: 0, score: 0, wave: 1, lives: CFG.lives,
    bankedThisWave: 0, totalBanked: 0,
    manta: { x: 430, y: 360, vx: 60, vy: 0, angle: 0, flap: 0, invuln: 0, dashT: 0, dashCd: 0, dashX: 1, dashY: 0 },
    school: [], strays: [], jellies: [], sharks: [], pearls: [],
    particles: [], floats: [],
    gate: { x: 1135, y: 350, cooldown: 0, pulse: 0 },
    banner: null, shake: 0, flash: 0, currentX: 0, currentY: 0,
    pearlTimer: 4, frozen: false,
    stats: { collected: 0, banked: 0, pearls: 0, hits: 0, bestSchool: 0 },
  };
  seedAmbient(world);
  return world;
}

function seedAmbient(world) {
  // Title backdrop: a living reef, not an empty field.
  for (let i = 0; i < 9; i++) addSchoolFish(world, 430 - (i + 1) * 32, 360 + Math.sin(i * 0.9) * 26);
  for (let i = 0; i < 6; i++) spawnStray(world);
  spawnHazards(world);
  spawnPearlArc(world, 640, 545);
}

export function addSchoolFish(world, x, y) {
  const rng = world.rng;
  world.school.push({
    x, y, vx: 0, vy: 0, angle: 0,
    hue: FISH_HUES[world.school.length % FISH_HUES.length],
    phase: rng.range(0, Math.PI * 2),
  });
  world.stats.bestSchool = Math.max(world.stats.bestSchool, world.school.length);
}

export function spawnStray(world, x = null, y = null) {
  const rng = world.rng;
  let sx = x, sy = y, tries = 0;
  while (sx === null && tries++ < 24) {
    const cx = rng.range(90, 980), cy = rng.range(130, 610);
    if (Math.hypot(cx - world.manta.x, cy - world.manta.y) > 190) { sx = cx; sy = cy; }
  }
  if (sx === null) { sx = rng.range(120, 900); sy = rng.range(150, 580); }
  world.strays.push({
    x: sx, y: sy, vx: rng.range(-26, 26), vy: rng.range(-18, 18),
    angle: 0, hue: rng.pick(FISH_HUES), phase: rng.range(0, Math.PI * 2), fleeT: 0,
  });
}

function spawnHazards(world) {
  const rng = world.rng;
  const jellyCount = Math.min(7, CFG.jellyBase + world.wave - 1);
  while (world.jellies.length < jellyCount) {
    world.jellies.push({
      x: rng.range(620, 1060), y: rng.range(150, 580),
      baseX: 0, phase: rng.range(0, Math.PI * 2),
      r: rng.range(30, 42), drift: rng.range(9, 20) * rng.sign(), touchCd: 0,
    });
    const j = world.jellies[world.jellies.length - 1];
    j.baseX = j.x;
  }
  world.jellies.length = jellyCount;
  const sharkCount = world.wave < CFG.sharkFromWave ? 0 : Math.min(3, 1 + Math.floor((world.wave - 2) / 2));
  while (world.sharks.length < sharkCount) {
    const dir = rng.sign();
    world.sharks.push({
      x: dir > 0 ? -90 : W + 90, y: rng.range(180, 520),
      vx: dir * 120, vy: 0, dir, phase: rng.range(0, Math.PI * 2), touchCd: 0,
    });
  }
  world.sharks.length = sharkCount;
}

export function spawnPearlArc(world, cx = null, cy = null) {
  const rng = world.rng;
  const x0 = cx ?? rng.range(260, 860);
  const y0 = cy ?? rng.range(200, 540);
  world.pearls = [];
  for (let i = 0; i < 5; i++) {
    world.pearls.push({
      x: x0 + (i - 2) * 52, y: y0 - Math.sin((i / 4) * Math.PI) * 46,
      taken: false, phase: i * 0.7,
    });
  }
}

export function startGame(world) {
  const keepSeed = world.seed;
  const fresh = createWorld(keepSeed);
  Object.assign(world, fresh);
  world.mode = 'playing';
  world.school = [];
  world.manta.x = 300; world.manta.y = 380; world.manta.vx = 90; world.manta.vy = 0;
  world.banner = { text: 'WAVE 1', sub: `Bank ${quotaForWave(1)} fish through the reef gate`, t: 2.2 };
}

function addFloat(world, x, y, text, color = '#ffd94d', size = 30) {
  world.floats.push({ x, y, text, color, size, life: 1.5, vy: -46 });
}

function burst(world, x, y, color, n = 22, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const s = world.rng.range(speed * 0.25, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      life: world.rng.range(0.4, 1.0), maxLife: 1, color, r: world.rng.range(2, 5),
    });
  }
}

export function scatterFish(world, n) {
  const lost = world.school.splice(Math.max(0, world.school.length - n), n);
  for (const f of lost) {
    const a = world.rng.range(0, Math.PI * 2);
    world.strays.push({
      x: f.x, y: f.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230,
      angle: a, hue: f.hue, phase: f.phase, fleeT: 0.9,
    });
  }
  return lost.length;
}

export function bankSchool(world, audio) {
  const n = world.school.length;
  if (n === 0) return 0;
  const mult = multiplierFor(n);
  const points = n * CFG.fishPoints * mult;
  world.score += points;
  world.bankedThisWave += n;
  world.totalBanked += n;
  world.stats.banked += n;
  addFloat(world, world.gate.x - 90, world.gate.y - 130, `+${points}  BANK x${mult}`, '#5ff2c8', 44);
  burst(world, world.gate.x, world.gate.y, '#5ff2c8', 34, 260);
  burst(world, world.gate.x, world.gate.y, '#ffd94d', 18, 190);
  world.school = [];
  world.gate.cooldown = 1.1;
  // Keep the arch low enough that its label never hides under the LIVES pill.
  world.gate.y = world.rng.range(335, 520);
  if (audio) audio.bank(mult);
  if (world.bankedThisWave >= quotaForWave(world.wave)) {
    world.wave += 1;
    world.bankedThisWave = 0;
    spawnHazards(world);
    let sub = `Bank ${quotaForWave(world.wave)} fish — current rising`;
    if (world.wave % 3 === 0 && world.lives < 5) { world.lives += 1; sub += ' · +1 LIFE'; }
    world.banner = { text: `WAVE ${world.wave}`, sub, t: 2.4 };
    if (audio) audio.wave();
  }
  return points;
}

function hurtManta(world, audio, fromX, fromY) {
  const m = world.manta;
  world.lives -= 1;
  world.stats.hits += 1;
  m.invuln = CFG.invulnTime;
  world.shake = 14;
  world.flash = 0.55;
  const a = Math.atan2(m.y - fromY, m.x - fromX);
  m.vx = Math.cos(a) * 380; m.vy = Math.sin(a) * 380;
  const lost = scatterFish(world, Math.ceil(world.school.length / 2));
  addFloat(world, m.x, m.y - 90, lost > 0 ? `HIT! -${lost} FISH` : 'HIT!', '#ff5d73', 42);
  burst(world, m.x, m.y, '#ff5d73', 26, 240);
  if (audio) { audio.hit(); if (lost > 0) audio.scatter(); }
  if (world.lives <= 0) {
    world.mode = 'gameover';
    if (audio) audio.gameOver();
  }
}

export function update(world, input, dt, audio) {
  if (world.frozen || world.mode === 'paused') return;
  world.t += dt;
  const m = world.manta;

  // Current: a sideways river that strengthens every wave.
  const strength = CFG.currentBase + (world.wave - 1) * CFG.currentPerWave;
  const dirWave = world.wave % 2 === 0 ? -1 : 1;
  world.currentX = dirWave * strength * (0.55 + 0.45 * Math.sin(world.t * 0.4));
  world.currentY = Math.sin(world.t * 0.55 + world.wave) * strength * 0.22;

  if (world.banner) { world.banner.t -= dt; if (world.banner.t <= 0) world.banner = null; }
  world.shake = Math.max(0, world.shake - dt * 42);
  world.flash = Math.max(0, world.flash - dt * 1.6);
  world.gate.cooldown = Math.max(0, world.gate.cooldown - dt);
  world.gate.pulse += dt;

  // --- Manta movement -------------------------------------------------
  if (world.mode === 'playing') {
    const axis = input.axis(m);
    if (input.pressed.has(' ') && m.dashCd <= 0 && axis.strength > 0) {
      m.dashT = CFG.dashTime; m.dashCd = CFG.dashCooldown;
      m.dashX = axis.x; m.dashY = axis.y;
      if (audio) audio.dash();
      burst(world, m.x, m.y, '#bdf3e6', 12, 130);
    }
    m.dashCd = Math.max(0, m.dashCd - dt);
    m.invuln = Math.max(0, m.invuln - dt);
    if (m.dashT > 0) {
      m.dashT -= dt;
      m.vx = m.dashX * CFG.dashSpeed;
      m.vy = m.dashY * CFG.dashSpeed;
      world.particles.push({
        x: m.x - m.dashX * 60, y: m.y - m.dashY * 60,
        vx: -m.dashX * 60, vy: -m.dashY * 60 - 26,
        life: 0.55, maxLife: 0.55, color: '#bdf3e6', r: world.rng.range(3, 7),
      });
    } else {
      const tx = axis.x * CFG.mantaSpeed * axis.strength + world.currentX * 0.55;
      const ty = axis.y * CFG.mantaSpeed * axis.strength + world.currentY * 0.55;
      const k = Math.min(1, (CFG.mantaAccel / CFG.mantaSpeed) * dt);
      m.vx += (tx - m.vx) * k;
      m.vy += (ty - m.vy) * k;
    }
  } else {
    // Title / game-over drift: slow patrol so the reef stays alive.
    const cx = world.mode === 'title' ? 470 : m.x;
    const cy = 360 + Math.sin(world.t * 0.5) * 70;
    m.vx += ((cx + Math.cos(world.t * 0.32) * 150 - m.x) * 0.55 - m.vx) * dt;
    m.vy += ((cy - m.y) * 0.8 - m.vy) * dt;
  }
  m.x = clamp(m.x + m.vx * dt, 64, W - 64);
  m.y = clamp(m.y + m.vy * dt, 96, H - 66);
  const speed = Math.hypot(m.vx, m.vy);
  if (speed > 24) {
    const target = Math.atan2(m.vy, m.vx);
    let d = target - m.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    m.angle += d * Math.min(1, dt * 7);
  }
  m.flap += dt * (3.2 + speed / 55 + (m.dashT > 0 ? 7 : 0));

  // --- School: follow-the-leader chain --------------------------------
  let leader = m;
  for (const f of world.school) {
    const dx = leader.x - f.x, dy = leader.y - f.y;
    const d = Math.hypot(dx, dy) || 1;
    const wiggle = Math.sin(world.t * 6 + f.phase) * 13;
    const px = -dy / d, py = dx / d;
    const tx = leader.x - (dx / d) * CFG.schoolGap + px * wiggle;
    const ty = leader.y - (dy / d) * CFG.schoolGap + py * wiggle;
    f.vx += ((tx - f.x) * 9 - f.vx) * Math.min(1, dt * 7);
    f.vy += ((ty - f.y) * 9 - f.vy) * Math.min(1, dt * 7);
    f.x += (f.vx + world.currentX * 0.18) * dt;
    f.y += (f.vy + world.currentY * 0.18) * dt;
    if (Math.hypot(f.vx, f.vy) > 16) f.angle = Math.atan2(f.vy, f.vx);
    leader = f;
  }

  // --- Strays ----------------------------------------------------------
  const wantStrays = Math.min(9, 5 + world.wave);
  if (world.mode === 'playing') {
    while (world.strays.length < wantStrays) spawnStray(world);
  }
  for (const s of world.strays) {
    s.fleeT = Math.max(0, s.fleeT - dt);
    const wander = s.fleeT > 0 ? 0 : 1;
    s.vx += (Math.sin(world.t * 0.9 + s.phase) * 34 * wander + world.currentX * 0.35 - s.vx) * dt * 1.4;
    s.vy += (Math.cos(world.t * 1.15 + s.phase) * 26 * wander + world.currentY * 0.35 - s.vy) * dt * 1.4;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 50) s.vx += 130 * dt * 4;
    if (s.x > 1030) s.vx -= 130 * dt * 4;
    s.y = clamp(s.y, 118, H - 84);
    if (Math.hypot(s.vx, s.vy) > 10) s.angle = Math.atan2(s.vy, s.vx);
  }

  // --- Hazards ---------------------------------------------------------
  for (const j of world.jellies) {
    j.touchCd = Math.max(0, j.touchCd - dt);
    j.y += Math.sin(world.t * 0.8 + j.phase) * 21 * dt + j.drift * dt * 0.35;
    j.x = j.baseX + Math.sin(world.t * 0.42 + j.phase) * 46 + world.currentX * 0.12 * Math.sin(world.t * 0.3);
    if (j.y < 130) j.drift = Math.abs(j.drift);
    if (j.y > H - 120) j.drift = -Math.abs(j.drift);
    j.y = clamp(j.y, 124, H - 110);
  }
  for (const sh of world.sharks) {
    sh.touchCd = Math.max(0, sh.touchCd - dt);
    const sharkSpeed = 118 + world.wave * 13;
    // Sharks hunt the school tail; with no school they hunt the manta.
    const prey = world.school.length > 2 ? world.school[world.school.length - 1] : m;
    const wantY = world.mode === 'playing' ? prey.y : 300 + Math.sin(world.t * 0.6 + sh.phase) * 130;
    sh.vy += (clamp((wantY - sh.y) * 1.5, -105, 105) - sh.vy) * dt * 1.6;
    sh.vx = sh.dir * sharkSpeed;
    sh.x += sh.vx * dt;
    sh.y = clamp(sh.y + sh.vy * dt, 128, H - 104);
    if (sh.x > W + 130) { sh.dir = -1; }
    if (sh.x < -130) { sh.dir = 1; }
  }

  // --- Pearls ----------------------------------------------------------
  world.pearlTimer -= dt;
  if (world.mode === 'playing' && world.pearlTimer <= 0 && world.pearls.every((p) => p.taken)) {
    spawnPearlArc(world);
    world.pearlTimer = 9;
  }

  // --- Interactions (playing only) -------------------------------------
  if (world.mode === 'playing') {
    // Collect strays.
    for (let i = world.strays.length - 1; i >= 0; i--) {
      const s = world.strays[i];
      if (s.fleeT <= 0 && world.school.length < CFG.schoolMax &&
          dist(m, s) < CFG.mantaRadius + CFG.strayRadius) {
        world.strays.splice(i, 1);
        addSchoolFish(world, s.x, s.y);
        world.school[world.school.length - 1].hue = s.hue;
        world.stats.collected += 1;
        world.score += 10;
        const mult = multiplierFor(world.school.length);
        addFloat(world, s.x, s.y - 34, `+1 FISH  x${mult}`, s.hue, 27);
        burst(world, s.x, s.y, s.hue, 10, 120);
        if (audio) audio.collect(world.school.length);
      }
    }
    // Pearls.
    for (const p of world.pearls) {
      if (!p.taken && dist(m, p) < CFG.pearlRadius + 26) {
        p.taken = true;
        world.score += CFG.pearlPoints;
        world.stats.pearls += 1;
        addFloat(world, p.x, p.y - 30, `+${CFG.pearlPoints}`, '#fff3c9', 28);
        burst(world, p.x, p.y, '#fff3c9', 12, 130);
        if (audio) audio.pearl();
      }
    }
    // Bank through the gate.
    const g = world.gate;
    const inGate = Math.abs(m.x - g.x) < 74 && Math.abs(m.y - g.y) < 118;
    if (inGate && world.school.length > 0 && g.cooldown <= 0) bankSchool(world, audio);

    // Hazard contact.
    const dashing = m.dashT > 0;
    const hazards = [
      ...world.jellies.map((j) => ({ x: j.x, y: j.y, r: j.r * 0.78, ref: j })),
      ...world.sharks.map((s) => ({ x: s.x + s.dir * 34, y: s.y, r: 52, ref: s })),
    ];
    for (const hz of hazards) {
      if (!dashing && m.invuln <= 0 && dist(m, hz) < CFG.hitRadius + hz.r) {
        hurtManta(world, audio, hz.x, hz.y);
        break;
      }
      // A hazard brushing the tail scatters fish — protect the school.
      if (hz.ref.touchCd <= 0 && world.school.length > 0) {
        const tail = world.school[world.school.length - 1];
        if (dist(tail, hz) < hz.r + 20) {
          hz.ref.touchCd = 1.6;
          const lost = scatterFish(world, Math.min(2, world.school.length));
          if (lost > 0) {
            addFloat(world, tail.x, tail.y - 40, 'SCATTERED!', '#ff9de2', 30);
            if (audio) audio.scatter();
          }
        }
      }
    }
  }

  // --- Particles & floats ----------------------------------------------
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += (p.vy - 34) * dt;
    p.vx *= 1 - dt * 1.7; p.vy *= 1 - dt * 1.7;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.life -= dt; f.y += f.vy * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
  // Ambient bubbles.
  if (world.rng.next() < dt * 7) {
    world.particles.push({
      x: world.rng.range(0, W), y: H + 8, vx: world.currentX * 0.4, vy: -world.rng.range(26, 62),
      life: world.rng.range(2.5, 5), maxLife: 5, color: 'rgba(190,240,230,0.55)', r: world.rng.range(1.5, 4),
    });
  }
}
