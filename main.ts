// main.ts — one job: copy the playable game and its screenshots into
// MAKEFUN_OUTPUT_DIR for the grader. Never removes or chmods the output
// directory itself; only creates subdirectories inside it.
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR;

if (!out) {
  console.error("MAKEFUN_OUTPUT_DIR is not set");
  process.exit(1);
}

for (const name of ["game", "screenshots"]) {
  const src = join(here, name);
  if (!existsSync(src)) {
    console.error(`missing ${name}/ next to main.ts`);
    process.exit(1);
  }
  const dest = join(out, name);
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

console.log(`Reef Shepherd copied to ${out} (game/ + screenshots/)`);
