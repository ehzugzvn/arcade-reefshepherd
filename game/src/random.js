// random.js — one job: seeded deterministic RNG (mulberry32).
// Same seed => same reef, same spawns, same screenshots.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    int(lo, hi) { return Math.floor(this.range(lo, hi + 1)); },
    pick(arr) { return arr[Math.floor(this.next() * arr.length) % arr.length]; },
    sign() { return this.next() < 0.5 ? -1 : 1; },
  };
}

export function seedFromUrl() {
  try {
    const p = new URLSearchParams(window.location.search);
    const s = parseInt(p.get('seed') || '', 10);
    return Number.isFinite(s) ? s : 20261202;
  } catch {
    return 20261202;
  }
}
