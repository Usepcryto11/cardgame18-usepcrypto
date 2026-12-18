// Pasar Rempah: Duel Racik — make.fun hand-in program (Node 22, stdlib only).
// Copies this repo's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes dossier.json
// with the vendored make.fun library. The output directory itself is never
// deleted; only the entries inside it are cleared, so a rerun into the same
// folder produces exactly the same files. Deterministic: no timestamps.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scorer caps for this bounty: dossier text, screenshot count/size, and the
// game/ tree limits that share /output's own entry budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearInside(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// A plain-language refusal list, so a local run shows every cap that is over
// instead of only the first one buildDossier stops at.
function refusalLines(dir: string): string[] {
  const lines: string[] = [];
  const walk = (rel: string, acc: { entries: number; bytes: number }) => {
    for (const entry of readdirSync(join(dir, 'game', rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      acc.entries++;
      if (Buffer.byteLength(path) > caps.game_path_max_bytes!) {
        lines.push(`game/${path}: path over ${caps.game_path_max_bytes} bytes`);
      }
      if (entry.isDirectory()) walk(path, acc);
      else if (entry.isFile()) acc.bytes += lstatSync(join(dir, 'game', path)).size;
      else lines.push(`game/${path}: not a plain file or directory`);
    }
  };
  if (!existsSync(join(dir, 'game', 'index.html'))) lines.push('game/index.html: missing');
  else {
    const acc = { entries: 0, bytes: 0 };
    walk('', acc);
    if (acc.entries > caps.game_max_files!) lines.push(`game/: ${acc.entries} entries (max ${caps.game_max_files})`);
    if (acc.bytes > caps.game_max_bytes!) lines.push(`game/: ${acc.bytes} bytes (max ${caps.game_max_bytes})`);
  }
  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length === 0) lines.push('screenshots/: no image (first by name is the cover)');
  if (shots.length > caps.screenshots!.max!) {
    lines.push(`screenshots/: ${shots.length} files (max ${caps.screenshots!.max}): ${shots.join(', ')}`);
  }
  for (const name of shots) {
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > caps.screenshots!.max_bytes!) {
      lines.push(`screenshots/${name}: ${bytes} bytes (max ${caps.screenshots!.max_bytes})`);
    }
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      lines.push(`screenshots/${name}: name must be letters, digits and . _ -`);
    }
  }
  return lines;
}

clearInside(outDir);
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('Pasar Rempah: Duel Racik handed in — game/, screenshots/ and dossier.json written.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const lines = refusalLines(outDir);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const line of lines) console.error(`  ${line}`);
  console.error(`  (buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
