# Reef Shepherd

A deep-teal arcade game: one huge manta ray shepherds a glowing school of
fish through a hungry reef. Gather stray fish to grow your trailing school —
every three fish raise your multiplier — then swim the whole school through
the glowing **Reef Gate** to bank points. A bigger school banks more, but
its tail is harder to protect: jellyfish and sharks scatter your fish, and a
direct hit costs a life. Currents push harder every wave.

![Reef Shepherd cover](screenshots/01-cover.jpg)

## How to play

Open `game/index.html` in a browser (or serve the `game/` folder).

| Input | Action |
| --- | --- |
| Mouse | Steer the manta |
| WASD / Arrow keys | Swim |
| SPACE | Dash (brief burst, cooldown shown bottom-right; dashing through a hazard is safe) |
| P / ESC | Pause |
| R | Restart |
| ENTER / Click | Start, and dive again after game over |

- **Gather** stray glowing fish — each joins your school and raises the
  multiplier (x1 up to x7).
- **Bank** by swimming through the Reef Gate: points = fish × 100 × multiplier.
  Bank the wave quota to advance; waves add jellyfish, sharks, quota and
  current strength. Every third wave grants an extra life (max 5).
- **Pearls** are worth +50 each.
- **Hazards:** jellyfish drift and pulse; sharks hunt your school's tail.
  A tail brush scatters 2 fish, a body hit scatters half the school and
  costs one of your 3 lives.

## Structure

- `main.ts` — copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`.
- `game/index.html` — canvas shell.
- `game/src/config.js` — tunables and palette.
- `game/src/random.js` — seeded RNG (deterministic reef and screenshots).
- `game/src/input.js` — keyboard + mouse state.
- `game/src/audio.js` — WebAudio synth SFX (no audio files).
- `game/src/world.js` — simulation: manta, school, gate, hazards, waves.
- `game/src/render.js` — canvas drawing: god-rays, coral, HUD, screens.
- `game/src/shots.js` — staged deterministic screenshot states (`?shot=cover|title|wave|gameover`).
- `game/src/main.js` — game loop and mode transitions.
- `screenshots/` — 1280×720 cover, title, late-wave and game-over shots.

No dependencies, no network requests. Add `?seed=N` to change the reef.
