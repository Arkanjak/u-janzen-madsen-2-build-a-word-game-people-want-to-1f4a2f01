// FROSTSTEP hand-in program: copies the static game and its screenshots to the
// output directory and writes the dossier summary the judge reads.
// Run locally with: MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with: node serve.ts  (then open the printed localhost address)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = import.meta.dirname;
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`FROSTSTEP dossier written to ${join(out, 'dossier.json')}`);
