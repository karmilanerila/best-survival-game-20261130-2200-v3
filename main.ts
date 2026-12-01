// FROSTFALL hand-in: copies this repo's game/ and screenshots/ into the
// grader's output directory and writes dossier.json there with the
// vendored make.fun library, so the judge can read the game.
// Node 22, standard library only. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, writeSync, closeSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The caps the gate itself enforces (see the kit's RULES.txt): the dossier
// text cap shapes the bytes; the rest refuse an entry the scorer would
// refuse outright, so a local run fails the same way the gate would.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail fast, in plain words, when the repo is missing a piece the gate
// would refuse anyway: no index.html, or not 3-4 real screenshots.
function preflight(repoRoot: string): string[] {
  const problems: string[] = [];
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((n) => !n.startsWith('.'))
      .filter((n) => statSync(join(shotsDir, n)).isFile());
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images, need 3-4`);
    }
    for (const name of shots) {
      if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
      if (statSync(join(shotsDir, name)).size > 262144) {
        problems.push(`screenshots/${name} is over 256 KiB`);
      }
    }
  }
  return problems;
}

function handIn(repoRoot: string, outDir: string): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outDir, CAPS);
  // Write the dossier directly (no temp file): the collector reads it as
  // another user, so it must be world-readable.
  const dossierPath = join(outDir, 'dossier.json');
  const fd = openSync(dossierPath, 'w', 0o644);
  try {
    writeSync(fd, dossier);
  } finally {
    closeSync(fd);
  }
  chmodSync(dossierPath, 0o644);
  // Read it back: the grader runs this program twice and both runs must
  // write the same bytes, so a mismatch here is a hard failure, not a
  // silent drift.
  const written = readFileSync(dossierPath);
  if (!written.equals(Buffer.from(dossier))) {
    throw new Error('dossier.json read-back differs from buildDossier output');
  }
}

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  const problems = preflight(repoRoot);
  if (problems.length > 0) {
    for (const p of problems) console.error(`main.ts: ${p}`);
    process.exitCode = 1;
  } else {
    handIn(repoRoot, outDir);
    console.log(`FROSTFALL handed in: game/ + screenshots/ + dossier.json -> ${outDir}`);
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
