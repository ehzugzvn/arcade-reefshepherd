// config.js — one job: every tunable number and colour for Reef Shepherd.
export const W = 1280;
export const H = 720;

export const CFG = {
  mantaSpeed: 335,          // px/s cruise
  mantaAccel: 1400,         // px/s^2 toward input
  dashSpeed: 720,           // px/s burst
  dashTime: 0.22,           // s
  dashCooldown: 1.25,       // s
  mantaRadius: 54,          // collect / gate radius (wings are wider visually)
  hitRadius: 40,            // forgiving hazard radius
  invulnTime: 2.0,          // s after a hit
  lives: 3,
  schoolGap: 30,            // px between trailing fish
  schoolMax: 24,
  strayRadius: 26,          // collect distance bonus
  pearlRadius: 34,
  pearlPoints: 50,
  fishPoints: 100,          // per fish, before multiplier, on bank
  quotaBase: 6,             // fish to bank to clear wave 1
  quotaPerWave: 3,          // extra per wave
  currentBase: 26,          // px/s sideways push, wave 1
  currentPerWave: 17,       // extra push per wave
  jellyBase: 2,
  sharkFromWave: 2,
};

export const COL = {
  deepTop: '#0a3d52',
  deepMid: '#052b3d',
  deepBot: '#02141d',
  ray: 'rgba(150, 235, 220, 0.10)',
  farReef: '#07303f',
  midReef: '#05222f',
  nearReef: '#03161f',
  coralA: '#ff7a59',
  coralB: '#ffb35c',
  coralC: '#e85d8a',
  weed: '#127a63',
  gateGlow: '#5ff2c8',
  gateStone: '#0d4256',
  mantaTop: '#123c52',
  mantaEdge: '#2e7d99',
  mantaBelly: '#cfe8e2',
  fishA: '#ffd94d',
  fishB: '#5ff2c8',
  fishC: '#ff9de2',
  jelly: '#c792ff',
  jellyCore: '#ff8fd6',
  shark: '#31566b',
  sharkBelly: '#9fc4d4',
  pearl: '#fff3c9',
  hudText: '#f4fffa',
  hudDim: 'rgba(210, 245, 235, 0.78)',
  pill: 'rgba(2, 24, 34, 0.72)',
  pillEdge: 'rgba(95, 242, 200, 0.55)',
  accent: '#ffd94d',
  danger: '#ff5d73',
};

export function quotaForWave(wave) {
  return CFG.quotaBase + (wave - 1) * CFG.quotaPerWave;
}
export function multiplierFor(schoolSize) {
  return 1 + Math.min(6, Math.floor(schoolSize / 3));
}
