// render.js — one job: draw the reef. Reads world state, never mutates it.
// Moody deep-teal signature: god-rays, coral silhouettes, one huge manta.
import { W, H, COL, quotaForWave, multiplierFor } from './config.js';

const FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
const hash = (i, salt = 0) => {
  let x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function text(ctx, str, x, y, size, color, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, align = 'center') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, color, align);
  ctx.restore();
}
function pill(ctx, x, y, w, h, r = 18) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = COL.pill;
  ctx.fill();
  ctx.strokeStyle = COL.pillEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.deepTop);
  g.addColorStop(0.45, COL.deepMid);
  g.addColorStop(1, COL.deepBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // God-rays slanting from the surface.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const bx = 90 + i * 185 + Math.sin(world.t * 0.16 + i * 1.7) * 26;
    const wTop = 34 + hash(i, 3) * 46;
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.92);
    grad.addColorStop(0, 'rgba(165,240,222,0.20)');
    grad.addColorStop(1, 'rgba(165,240,222,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx, -10);
    ctx.lineTo(bx + wTop, -10);
    ctx.lineTo(bx + wTop + 190, H * 0.92);
    ctx.lineTo(bx + 120, H * 0.92);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Plankton / marine snow.
  ctx.fillStyle = 'rgba(200,245,235,0.5)';
  for (let i = 0; i < 90; i++) {
    const x = (hash(i, 1) * W + world.t * (4 + hash(i, 2) * 9) + world.currentX * 0.4) % W;
    const y = (hash(i, 5) * H + Math.sin(world.t * 0.7 + i) * 7 + H) % H;
    ctx.globalAlpha = 0.16 + hash(i, 7) * 0.4;
    ctx.beginPath();
    ctx.arc(x < 0 ? x + W : x, y, 1 + hash(i, 9) * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Far reef ridge + distant arches.
  ctx.fillStyle = COL.farReef;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) {
    ctx.lineTo(x, 588 - hash(x / 64, 11) * 92 - Math.sin(x * 0.004 + 2) * 34);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COL.farReef;
  ctx.lineWidth = 30;
  for (const ax of [215, 905]) {
    ctx.beginPath();
    ctx.arc(ax, 612, 88, Math.PI, 0);
    ctx.stroke();
  }
}

function drawCurrentStreaks(ctx, world) {
  const strength = Math.abs(world.currentX);
  if (strength < 14) return;
  const dir = Math.sign(world.currentX) || 1;
  ctx.save();
  ctx.strokeStyle = 'rgba(170,240,225,0.34)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const len = 26 + strength * 0.55;
  for (let i = 0; i < 26; i++) {
    const speed = 60 + strength * 2.1;
    let x = (hash(i, 21) * (W + 220) + world.t * speed * dir) % (W + 220);
    if (x < 0) x += W + 220;
    x -= 110;
    const y = 110 + hash(i, 23) * 500 + Math.sin(world.t + i * 2.1) * 8;
    ctx.globalAlpha = 0.14 + hash(i, 27) * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * len, y + world.currentY * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGate(ctx, world) {
  const g = world.gate;
  const ready = world.school.length > 0 && g.cooldown <= 0;
  const pulse = 0.72 + Math.sin(g.pulse * 3.4) * 0.28;
  ctx.save();
  ctx.translate(g.x, g.y);

  // Light spill.
  const spill = ctx.createRadialGradient(0, 0, 10, 0, 0, 235);
  spill.addColorStop(0, ready ? `rgba(95,242,200,${0.34 * pulse + 0.14})` : 'rgba(95,242,200,0.16)');
  spill.addColorStop(1, 'rgba(95,242,200,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(-240, -240, 480, 480);

  // Stone pillars + arch.
  ctx.fillStyle = COL.gateStone;
  ctx.strokeStyle = 'rgba(120,220,200,0.35)';
  ctx.lineWidth = 2;
  for (const sx of [-74, 52]) {
    ctx.beginPath();
    ctx.roundRect(sx, -128, 34, 268, 12);
    ctx.fill(); ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(-6, -104, 82, Math.PI, 0);
  ctx.lineWidth = 36;
  ctx.strokeStyle = COL.gateStone;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -104, 82, Math.PI, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(120,220,200,0.4)';
  ctx.stroke();

  // Glowing doorway.
  const door = ctx.createLinearGradient(0, -190, 0, 140);
  door.addColorStop(0, `rgba(170,255,232,${ready ? 0.82 : 0.46})`);
  door.addColorStop(0.6, `rgba(80,230,200,${ready ? 0.5 : 0.26})`);
  door.addColorStop(1, 'rgba(40,190,170,0.16)');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.moveTo(-42, 140);
  ctx.lineTo(-42, -96);
  ctx.quadraticCurveTo(-6, -168, 46, -96);
  ctx.lineTo(46, 140);
  ctx.closePath();
  ctx.fill();

  // Rune ring + orbiting motes.
  ctx.strokeStyle = `rgba(95,242,200,${0.55 + pulse * 0.4})`;
  ctx.lineWidth = ready ? 5 : 3;
  ctx.setLineDash([14, 11]);
  ctx.lineDashOffset = -world.t * 42;
  ctx.beginPath();
  ctx.ellipse(0, -6, 62, 126, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COL.gateGlow;
  for (let i = 0; i < 8; i++) {
    const a = world.t * 1.7 + (i / 8) * Math.PI * 2;
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 62, -6 + Math.sin(a) * 126, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Coral crowning the arch.
  drawCoralBranch(ctx, -86, -118, 0.68, COL.coralA, world.t);
  drawCoralBranch(ctx, 72, -112, 0.58, COL.coralC, world.t + 2);
  ctx.restore();

  if (world.mode === 'playing' || world.mode === 'paused') {
    shadowText(ctx, 'REEF GATE', g.x - 6, g.y - 212, 27, COL.gateGlow);
    if (ready) {
      shadowText(ctx, `BANK x${multiplierFor(world.school.length)}`, g.x - 6, g.y + 172, 30, COL.accent);
    }
  }
}

function drawCoralBranch(ctx, x, y, scale, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const branch = (bx, by, ang, len, w, depth) => {
    if (depth === 0 || len < 7) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(bx, by, w * 0.85, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const sway = Math.sin(t * 1.3 + bx * 0.05) * 0.03;
    const ex = bx + Math.cos(ang + sway) * len;
    const ey = by + Math.sin(ang + sway) * len;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    branch(ex, ey, ang - 0.48, len * 0.72, w * 0.72, depth - 1);
    branch(ex, ey, ang + 0.42, len * 0.76, w * 0.72, depth - 1);
  };
  branch(0, 0, -Math.PI / 2, 44, 9, 4);
  ctx.restore();
}

function drawForeground(ctx, world) {
  // Near reef floor.
  ctx.fillStyle = COL.nearReef;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 52) {
    ctx.lineTo(x, H - 26 - hash(x / 52, 31) * 44 - Math.sin(x * 0.006) * 12);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Seaweed ribbons.
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = 26 + i * 58 + hash(i, 33) * 30;
    const hgt = 66 + hash(i, 35) * 108;
    const sway = Math.sin(world.t * 1.15 + i * 1.4) * 17 + world.currentX * 0.16;
    ctx.strokeStyle = i % 3 === 0 ? '#0e6b57' : COL.weed;
    ctx.globalAlpha = 0.82;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 8);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.55, x + sway, H - hgt);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Colour coral accents along the floor.
  const spots = [
    [70, COL.coralA, 1.15], [185, COL.coralC, 0.8], [360, COL.coralB, 0.95],
    [560, COL.coralA, 0.7], [760, COL.coralC, 1.0], [955, COL.coralB, 0.8],
    [1185, COL.coralA, 1.1],
  ];
  for (const [x, c, s] of spots) drawCoralBranch(ctx, x, H - 18, s, c, world.t + x * 0.01);
  // Anemone dots.
  for (let i = 0; i < 40; i++) {
    const x = hash(i, 41) * W;
    const y = H - 12 - hash(i, 43) * 44;
    ctx.fillStyle = i % 2 ? 'rgba(95,242,200,0.75)' : 'rgba(255,157,226,0.7)';
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFish(ctx, f, world, isStray) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (isStray) {
    const pulse = 0.5 + Math.sin(world.t * 4 + f.phase) * 0.5;
    ctx.strokeStyle = f.hue;
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 24 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.rotate(f.angle);
  ctx.shadowColor = f.hue;
  ctx.shadowBlur = 16;
  const wag = Math.sin(world.t * 11 + f.phase) * 0.5;
  // Tail.
  ctx.fillStyle = f.hue;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-24, -10 + wag * 7);
  ctx.lineTo(-21, 0);
  ctx.lineTo(-24, 10 + wag * 7);
  ctx.closePath(); ctx.fill();
  // Body.
  const bg = ctx.createLinearGradient(-14, 0, 16, 0);
  bg.addColorStop(0, f.hue);
  bg.addColorStop(1, '#fffbe8');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.quadraticCurveTo(4, -10.5, -12, -4);
  ctx.quadraticCurveTo(-16, 0, -12, 4);
  ctx.quadraticCurveTo(4, 10.5, 17, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#07303f';
  ctx.beginPath(); ctx.arc(9, -2.6, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawJelly(ctx, j, world) {
  ctx.save();
  ctx.translate(j.x, j.y);
  const pulse = 1 + Math.sin(world.t * 3.1 + j.phase) * 0.09;
  ctx.scale(pulse, 2 - pulse > 0 ? 1 / pulse : 1);
  ctx.shadowColor = COL.jelly;
  ctx.shadowBlur = 26;
  const dome = ctx.createRadialGradient(0, -12, 4, 0, 0, j.r + 8);
  dome.addColorStop(0, 'rgba(255,180,240,0.95)');
  dome.addColorStop(0.55, 'rgba(199,146,255,0.78)');
  dome.addColorStop(1, 'rgba(130,80,220,0.35)');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, 0, j.r, Math.PI, 0);
  ctx.quadraticCurveTo(j.r * 0.6, j.r * 0.34, 0, j.r * 0.22);
  ctx.quadraticCurveTo(-j.r * 0.6, j.r * 0.34, -j.r, 0);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  // Core + spots.
  ctx.fillStyle = COL.jellyCore;
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.ellipse(0, -j.r * 0.34, j.r * 0.34, j.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc((hash(i, j.phase * 10) - 0.5) * j.r * 1.3, -j.r * (0.25 + hash(i, 3) * 0.5), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Tentacles.
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    const x0 = i * j.r * 0.24;
    const len = j.r * (1.7 + hash(i + 9, 5) * 0.8);
    const sway = Math.sin(world.t * 2.6 + j.phase + i * 0.9) * 13;
    ctx.strokeStyle = i % 2 ? 'rgba(255,143,214,0.82)' : 'rgba(199,146,255,0.82)';
    ctx.lineWidth = i === 0 ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(x0, j.r * 0.16);
    ctx.bezierCurveTo(x0 + sway, j.r * 0.16 + len * 0.35, x0 - sway, j.r * 0.16 + len * 0.7, x0 + sway * 0.7, j.r * 0.16 + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShark(ctx, sh, world) {
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.scale(sh.dir, 1);
  const wag = Math.sin(world.t * 5.2 + sh.phase) * 9;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  // Tail fin.
  ctx.fillStyle = COL.shark;
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.lineTo(-118, -40 + wag);
  ctx.lineTo(-104, 2 + wag * 0.5);
  ctx.lineTo(-116, 34 + wag);
  ctx.closePath(); ctx.fill();
  // Body.
  const bg = ctx.createLinearGradient(0, -34, 0, 34);
  bg.addColorStop(0, '#3d6a84');
  bg.addColorStop(0.55, COL.shark);
  bg.addColorStop(1, COL.sharkBelly);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(96, 2);
  ctx.quadraticCurveTo(52, -34, -26, -30);
  ctx.quadraticCurveTo(-84, -20, -88, 0);
  ctx.quadraticCurveTo(-84, 22, -20, 30);
  ctx.quadraticCurveTo(52, 34, 96, 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Dorsal + pectoral fins.
  ctx.fillStyle = '#274b60';
  ctx.beginPath();
  ctx.moveTo(-6, -29); ctx.quadraticCurveTo(8, -66, 30, -70);
  ctx.quadraticCurveTo(24, -44, 34, -28); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(26, 24); ctx.quadraticCurveTo(6, 58, -16, 62);
  ctx.quadraticCurveTo(2, 38, 6, 26); ctx.closePath(); ctx.fill();
  // Gills, eye, teeth.
  ctx.strokeStyle = 'rgba(10,35,48,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(44 - i * 9, 2, 17, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#0a1e2a';
  ctx.beginPath(); ctx.arc(66, -9, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(67.6, -10.6, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4fbff';
  for (let i = 0; i < 6; i++) {
    const tx = 58 + i * 6.4;
    ctx.beginPath();
    ctx.moveTo(tx, 13 + i * 0.7);
    ctx.lineTo(tx + 3.2, 21 + i * 0.7);
    ctx.lineTo(tx + 6.4, 13 + i * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,35,48,0.7)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(52, 13); ctx.quadraticCurveTo(76, 18, 95, 4); ctx.stroke();
  ctx.restore();
}

function drawManta(ctx, world) {
  const m = world.manta;
  ctx.save();
  ctx.translate(m.x, m.y);
  // Soft aura so the hero reads at thumbnail size.
  const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
  aura.addColorStop(0, 'rgba(120,230,215,0.20)');
  aura.addColorStop(1, 'rgba(120,230,215,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(-195, -195, 390, 390);
  if (m.invuln > 0 && Math.floor(world.t * 12) % 2 === 0) ctx.globalAlpha = 0.42;
  ctx.rotate(m.angle);
  const flap = Math.sin(m.flap) * 30;
  const wingY = 146 + flap;

  // Whip tail.
  ctx.strokeStyle = '#1b5069';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-72, 0);
  ctx.bezierCurveTo(-118, Math.sin(m.flap * 0.8) * 16, -158, Math.sin(m.flap * 0.8 - 1) * 30, -198, Math.sin(m.flap * 0.8 - 2) * 40);
  ctx.stroke();

  // Huge diamond wings.
  const wing = ctx.createLinearGradient(0, -wingY, 0, wingY);
  wing.addColorStop(0, '#1d5a76');
  wing.addColorStop(0.5, COL.mantaTop);
  wing.addColorStop(1, '#0c2f42');
  ctx.fillStyle = wing;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  // Broad crescent wings swept back from a blunt head — reads as a manta,
  // not a kite, even at contact-sheet thumbnail size.
  ctx.beginPath();
  ctx.moveTo(98, -16);                                      // blunt head, far side
  ctx.bezierCurveTo(72, -64, 18, -wingY * 0.86, -34, -wingY); // far leading edge to swept tip
  ctx.bezierCurveTo(-52, -wingY * 0.62, -66, -34, -80, -12);  // far trailing edge
  ctx.quadraticCurveTo(-88, 0, -80, 12);
  ctx.bezierCurveTo(-66, 34, -52, wingY * 0.62, -34, wingY);  // near trailing edge
  ctx.bezierCurveTo(18, wingY * 0.86, 72, 64, 98, 16);        // near leading edge
  ctx.quadraticCurveTo(108, 0, 98, -16);                      // mouth front
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Wing shading folds.
  ctx.strokeStyle = 'rgba(90,180,205,0.35)';
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(52, s * 18);
    ctx.quadraticCurveTo(6, s * wingY * 0.55, -28, s * wingY * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, s * 26);
    ctx.quadraticCurveTo(-14, s * wingY * 0.5, -44, s * wingY * 0.72);
    ctx.stroke();
  }
  // Rim light on leading edges.
  ctx.strokeStyle = 'rgba(140,235,220,0.8)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(98, -16);
  ctx.bezierCurveTo(72, -64, 18, -wingY * 0.86, -34, -wingY);
  ctx.moveTo(98, 16);
  ctx.bezierCurveTo(72, 64, 18, wingY * 0.86, -34, wingY);
  ctx.stroke();
  // Pale belly patch + spots (manta signature markings).
  ctx.fillStyle = 'rgba(207,232,226,0.66)';
  ctx.beginPath();
  ctx.ellipse(10, 0, 45, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18,60,82,0.75)';
  const spots = [[-24, -13, 6], [-6, 10, 7.5], [16, -8, 5], [30, 12, 4.4], [-34, 8, 4.6], [2, -19, 4]];
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
  // Cephalic lobes (the little horns) + eyes + mouth.
  ctx.fillStyle = '#1d5a76';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(88, s * 21, 19, 9, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071c28';
    ctx.beginPath(); ctx.arc(70, s * 24, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(71.8, s * 24 - 1.8, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d5a76';
  }
  ctx.strokeStyle = 'rgba(7,28,40,0.8)';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(78, 0, 15, -0.85, 0.85); ctx.stroke();
  // Bioluminescent wing-tip dots.
  ctx.fillStyle = COL.gateGlow;
  ctx.shadowColor = COL.gateGlow;
  ctx.shadowBlur = 13;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(-34, s * wingY * 0.96, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(34, s * 66, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawPearls(ctx, world) {
  for (const p of world.pearls) {
    if (p.taken) continue;
    const bob = Math.sin(world.t * 2.6 + p.phase) * 5;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowColor = COL.pearl;
    ctx.shadowBlur = 22;
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, 15);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, COL.pearl);
    g.addColorStop(1, '#e8b45c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(-4.5, -5.5, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 30, size / 30);
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.bezierCurveTo(-17, -2, -13, -15, -6, -15);
  ctx.bezierCurveTo(-2, -15, 0, -11, 0, -8);
  ctx.bezierCurveTo(0, -11, 2, -15, 6, -15);
  ctx.bezierCurveTo(13, -15, 17, -2, 0, 11);
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = '#ff5d73';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff5d73';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(220,240,235,0.4)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const m = world.manta;
  // WAVE top-left, huge.
  pill(ctx, 22, 18, 252, 92);
  shadowText(ctx, `WAVE ${world.wave}`, 44, 52, 46, COL.hudText, 'left');
  text(ctx, `BANKED ${world.bankedThisWave}/${quotaForWave(world.wave)}`, 46, 92, 21, COL.hudDim, 'left', 800);

  // SCORE top-center, huge.
  pill(ctx, W / 2 - 168, 18, 336, 92);
  text(ctx, 'SCORE', W / 2, 40, 20, COL.hudDim, 'center', 800);
  shadowText(ctx, String(world.score).padStart(6, '0'), W / 2, 80, 50, COL.accent);

  // LIVES pill top-right with huge hearts.
  const livesShown = Math.max(3, world.lives);
  const pillW = 118 + livesShown * 46;
  pill(ctx, W - 22 - pillW, 18, pillW, 92);
  text(ctx, 'LIVES', W - 22 - pillW + 20, 64, 25, COL.hudText, 'left', 900);
  for (let i = 0; i < livesShown; i++) {
    drawHeart(ctx, W - 22 - pillW + 132 + i * 46, 64, 38, i < world.lives);
  }

  // School + multiplier bottom-left.
  const mult = multiplierFor(world.school.length);
  pill(ctx, 22, H - 86, 430, 66);
  shadowText(ctx, `SCHOOL ${world.school.length}`, 44, H - 52, 34, COL.hudText, 'left');
  shadowText(ctx, `x${mult}`, 268, H - 52, 42, mult > 1 ? COL.accent : COL.hudDim, 'left');
  text(ctx, 'MULTIPLIER', 330, H - 52, 15, COL.hudDim, 'left', 800);

  // Dash + current bottom-right (two lines so nothing collides).
  pill(ctx, W - 22 - 330, H - 86, 330, 66);
  const dashReady = m.dashCd <= 0;
  text(ctx, dashReady ? 'DASH READY [SPACE]' : 'DASH CHARGING…', W - 22 - 308, H - 66, 21,
    dashReady ? COL.gateGlow : COL.hudDim, 'left', 900);
  ctx.fillStyle = 'rgba(210,245,235,0.22)';
  ctx.beginPath(); ctx.roundRect(W - 22 - 308, H - 46, 148, 11, 6); ctx.fill();
  ctx.fillStyle = COL.gateGlow;
  const frac = dashReady ? 1 : 1 - m.dashCd / 1.25;
  ctx.beginPath(); ctx.roundRect(W - 22 - 308, H - 46, 148 * frac, 11, 6); ctx.fill();
  const arrows = world.currentX >= 0 ? 'CURRENT >>>' : '<<< CURRENT';
  text(ctx, arrows, W - 44, H - 40, 17, 'rgba(170,240,225,0.9)', 'right', 900);

  // Objective hint while the school is empty.
  if (world.mode === 'playing' && world.school.length === 0) {
    shadowText(ctx, 'Gather stray fish — then bank them at the REEF GATE', W / 2, 142, 25, 'rgba(220,250,240,0.92)');
  }
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const a = Math.min(1, world.banner.t / 0.5, (2.4 - world.banner.t) / 0.25 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  pill(ctx, W / 2 - 330, 196, 660, 122, 24);
  shadowText(ctx, world.banner.text, W / 2, 240, 58, COL.accent);
  text(ctx, world.banner.sub, W / 2, 288, 24, COL.hudText, 'center', 800);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2,18,28,0.34)';
  ctx.fillRect(0, 0, W, H);
  shadowText(ctx, 'REEF SHEPHERD', W / 2, 128, 104, '#eafff6');
  shadowText(ctx, 'One huge manta. One glowing school. One hungry reef.', W / 2, 196, 29, COL.gateGlow);
  pill(ctx, W / 2 - 430, 470, 860, 168, 24);
  text(ctx, 'MOUSE or WASD / ARROWS — swim      SPACE — dash', W / 2, 508, 27, COL.hudText, 'center', 800);
  text(ctx, 'Gather stray fish to grow your school and multiplier,', W / 2, 548, 25, COL.hudDim, 'center', 700);
  text(ctx, 'bank them through the REEF GATE — dodge jellyfish and sharks!', W / 2, 582, 25, COL.hudDim, 'center', 700);
  const blink = 0.55 + Math.sin(world.t * 4) * 0.45;
  ctx.save();
  ctx.globalAlpha = blink;
  shadowText(ctx, 'PRESS ENTER OR CLICK TO DIVE', W / 2, 678, 34, COL.accent);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(2,14,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  pill(ctx, W / 2 - 400, 108, 800, 470, 30);
  shadowText(ctx, 'GAME OVER', W / 2, 182, 84, '#ff8fa0');
  text(ctx, 'FINAL SCORE', W / 2, 256, 30, COL.hudDim, 'center', 800);
  shadowText(ctx, String(world.score), W / 2, 330, 104, COL.accent);
  text(ctx, `WAVE ${world.wave}   ·   FISH BANKED ${world.totalBanked}   ·   BEST SCHOOL ${world.stats.bestSchool}`,
    W / 2, 414, 27, COL.hudText, 'center', 800);
  text(ctx, `PEARLS ${world.stats.pearls}   ·   FISH GATHERED ${world.stats.collected}`,
    W / 2, 456, 24, COL.hudDim, 'center', 700);
  const blink = 0.55 + Math.sin(world.t * 4) * 0.45;
  ctx.save();
  ctx.globalAlpha = blink;
  shadowText(ctx, 'PRESS R OR CLICK TO DIVE AGAIN', W / 2, 522, 33, COL.gateGlow);
  ctx.restore();
}

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((hash(Math.floor(world.t * 60), 51) - 0.5) * world.shake,
      (hash(Math.floor(world.t * 60), 53) - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawCurrentStreaks(ctx, world);
  drawGate(ctx, world);
  drawPearls(ctx, world);
  for (const s of world.strays) drawFish(ctx, s, world, true);
  for (const j of world.jellies) drawJelly(ctx, j, world);
  for (const sh of world.sharks) drawShark(ctx, sh, world);
  for (const f of world.school) drawFish(ctx, f, world, false);
  drawManta(ctx, world);
  drawForeground(ctx, world);

  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.7));
    shadowText(ctx, f.text, f.x, f.y, f.size, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,60,90,${world.flash * 0.4})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,8,14,0.5)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);

  if (world.mode === 'playing' || world.mode === 'paused') {
    drawHud(ctx, world);
    drawBanner(ctx, world);
  }
  if (world.mode === 'paused') {
    ctx.fillStyle = 'rgba(2,16,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    shadowText(ctx, 'PAUSED', W / 2, H / 2 - 24, 76, COL.hudText);
    text(ctx, 'Press P or ESC to resume', W / 2, H / 2 + 38, 27, COL.hudDim, 'center', 700);
  }
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
}
