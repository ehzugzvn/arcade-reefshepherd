// audio.js — one job: WebAudio synth SFX. No files, no network.
// Context is created lazily on the first user gesture (autoplay policy).
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.3, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    collect(n) { // rising blip as the school grows
      const base = 520 * Math.pow(1.059, Math.min(12, n));
      tone(base, 0.14, 'sine', 0.45);
      tone(base * 1.5, 0.18, 'triangle', 0.25, null, 0.05);
    },
    pearl() { tone(1318, 0.22, 'sine', 0.4); tone(1975, 0.3, 'sine', 0.22, null, 0.07); },
    bank(mult) { // little chord arpeggio, brighter with multiplier
      [523, 659, 784, 1046].forEach((f, i) => tone(f * (1 + mult * 0.02), 0.34, 'triangle', 0.4, null, i * 0.07));
      noise(0.25, 0.08);
    },
    dash() { noise(0.22, 0.35); tone(300, 0.2, 'sine', 0.18, 620); },
    hit() { tone(160, 0.35, 'sawtooth', 0.4, 60); noise(0.3, 0.3); },
    scatter() { [880, 740, 587].forEach((f, i) => tone(f, 0.16, 'square', 0.12, f * 0.8, i * 0.06)); },
    wave() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.38, null, i * 0.09)); },
    gameOver() { [494, 440, 349, 262].forEach((f, i) => tone(f, 0.45, 'triangle', 0.4, null, i * 0.22)); },
    start() { [262, 392, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.35, null, i * 0.08)); },
  };
}
