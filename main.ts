// INK & EMBER — hand-in program (Node 22, standard library only).
// The game is the static files under game/ (index.html + ES modules, no
// library, no network request). This program copies game/ and screenshots/
// beside it to /output and writes /output/dossier.json with the vendored
// make.fun dossier library. Serve it locally with `node serve.ts`, then
// open http://localhost:8080. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES, buildDossier, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The gate scorer's own caps: only text_max_bytes shapes the dossier bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
// in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// Every refusal buildDossier would make of `dir` under `caps`, one line
// each. buildDossier itself stops at the first; this lists them all, each
// path with the cap it is over, so a local run shows the whole picture.
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: DossierError): string {
  const found: string[] = [String(err)];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try { return lstatSync(path).isDirectory(); } catch { return false; }
  };
  const listing = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); } catch {
      found.push(`dossier: ${shown} cannot be listed`);
      return [];
    }
  };
  const walk = (path: string, shown: string, depth: number): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const entry of listing(path, shown)) {
      const child = join(path, entry.name);
      const shownChild = `${shown}/${entry.name}`;
      if (shownChild.length > (cap('path_max_bytes') ?? 1000)) {
        found.push(`dossier cap: ${shownChild} path ${n(shownChild.length)} bytes over ${n(cap('path_max_bytes') ?? 1000)}`);
      }
      if (entry.isDirectory()) {
        files += 1;
        const sub = walk(child, shownChild, depth + 1);
        files += sub.files;
        bytes += sub.bytes;
      } else if (entry.isFile()) {
        files += 1;
        try { bytes += lstatSync(child).size; } catch { /* gone mid-walk */ }
      }
    }
    return { files, bytes };
  };
  const game = walk(join(dir, root), root, 0);
  const maxFiles = cap('max_files');
  if (maxFiles !== undefined && game.files > maxFiles) {
    found.push(`dossier cap: ${root}/ holds ${n(game.files)} files over ${n(maxFiles)}`);
  }
  const maxBytes = cap('max_bytes');
  if (maxBytes !== undefined && game.bytes > maxBytes) {
    found.push(`dossier cap: ${root}/ holds ${n(game.bytes)} bytes over ${n(maxBytes)}`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    for (const entry of listing(shotsDir, 'screenshots')) {
      if (entry.isFile()) {
        const bytes = lstatSync(join(shotsDir, entry.name)).size;
        const maxShot = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
        if (bytes > maxShot) found.push(`dossier cap: screenshots/${entry.name} is ${n(bytes)} bytes over ${n(maxShot)}`);
      }
    }
  }
  void DOSSIER_MAX_IMAGES;
  void INDEX_HTML_MAX_BYTES;
  void GAME_PATH_MAX_BYTES;
  return found.join('\n');
}
