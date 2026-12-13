// Emberfall Tactics entrypoint (Node 22, standard library only).
// The game itself is the static game/ folder beside this file: plain ES
// modules a desktop browser loads offline, no dependencies, no network.
// This program hands it in — copies game/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun library.
//
// Play locally with `node serve.ts` (http://localhost:8080). To test the
// handoff outside the grader:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses what the grader would.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function validate(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens)');
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds PNG or JPEG screenshots)');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > caps.screenshots.max) {
    problems.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
    }
    if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
  }
  return problems;
}

const problems = validate();
if (problems.length > 0) {
  console.error(`main.ts: no dossier.json written:\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
} else {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log('main.ts: dossier.json written');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
