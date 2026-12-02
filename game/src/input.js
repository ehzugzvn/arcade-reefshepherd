// input.js — one job: keyboard + mouse state, exposed as plain data.
// The world reads this; it never touches DOM events itself.
export function createInput(canvas, W, H) {
  const input = {
    keys: new Set(),
    mouse: { x: W * 0.4, y: H * 0.5, active: false, down: false },
    pressed: new Set(), // edge-triggered this frame, cleared by main
    anyGesture: false,
  };

  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * W,
      y: ((ev.clientY - r.top) / r.height) * H,
    };
  }

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
    input.anyGesture = true;
  });
  window.addEventListener('keyup', (ev) => input.keys.delete(ev.key.toLowerCase()));

  canvas.addEventListener('pointermove', (ev) => {
    const p = toGame(ev);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toGame(ev);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.active = true; input.mouse.down = true;
    input.pressed.add('click');
    input.anyGesture = true;
  });
  window.addEventListener('pointerup', () => { input.mouse.down = false; });

  // Desired swim direction: keys win; otherwise steer toward the mouse.
  input.axis = (manta) => {
    let x = 0, y = 0;
    const k = input.keys;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    if (x !== 0 || y !== 0) {
      const m = Math.hypot(x, y);
      return { x: x / m, y: y / m, strength: 1, viaKeys: true };
    }
    if (input.mouse.active) {
      const dx = input.mouse.x - manta.x;
      const dy = input.mouse.y - manta.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) return { x: dx / d, y: dy / d, strength: Math.min(1, d / 130), viaKeys: false };
    }
    return { x: 0, y: 0, strength: 0, viaKeys: false };
  };

  return input;
}
