// Lantern Cove — hand-in program for the make.fun fishing-game bounty.
//
// The playable game lives beside this file in game/ (plain static files: an
// index.html plus ES modules under src/, no library, no network). This program
// stages that folder and the screenshots/ renders into the output directory and
// asks the vendored make.fun library to summarise them into dossier.json, which
// is the document the judge reads.
//
// Local check (MAKEFUN_OUTPUT_DIR stands in for the grader's /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps mirror the scorer's gate: at most 4 screenshots of 256 KiB each,
// a bounded game tree, and 160 KiB of source text in the dossier.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageFolder(name: string): void {
  const from = join(entryDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

try {
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outputDir, 'screenshots')).sort();
  console.log(
    `Lantern Cove staged in ${outputDir}: dossier.json ${dossier.length} bytes, ` +
    `${shots.length} screenshots (cover: ${shots[0] ?? 'none'})`,
  );
} catch (err) {
  console.error(`dossier refused: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
