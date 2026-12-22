// Sunset Bay GP — make.fun entry builder.
// Copies game/ and screenshots/ into the output directory, then writes
// dossier.json with the vendored make.fun library (byte-for-byte the same
// code the scorer runs).
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  for (const dir of ['game', 'screenshots']) {
    const src = join(here, dir);
    if (!existsSync(src)) throw new Error(`missing ${dir}/ next to main.ts`);
    mkdirSync(join(out, dir), { recursive: true });
    cpSync(src, join(out, dir), { recursive: true });
  }
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  console.error('build failed:', err instanceof Error ? err.message : err);
  process.exit(1);
}
