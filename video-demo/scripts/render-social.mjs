#!/usr/bin/env node
/**
 * Rend les images de contexte d'une vidéo :
 *
 *   npm run social -- <slug> [--json]
 *
 * `videos/<slug>/social.tsx` déclare trois propositions ; le socle en fait une `<Still>`
 * par proposition et par format. Ce script bundle **une seule fois** et sort les neuf
 * PNG dans `public/<slug>/social/` — hors git, comme la vidéo.
 *
 * Le titre et la note de chaque proposition voyagent dans les `defaultProps` de la
 * composition : c'est ce qui permet de les relire ici sans exécuter un fichier qui
 * importe React. `--json` les rend au suivi, qui les affiche dans la page.
 */
import {bundle} from '@remotion/bundler';
import {getCompositions, renderStill} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [slug, ...flags] = process.argv.slice(2);
const json = flags.includes('--json');

if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('usage : npm run social -- <slug> [--json]');
  process.exit(2);
}

const fail = (message) => {
  if (json) console.log(JSON.stringify({slug, refused: message}));
  else console.error(`✗ ${slug}\n${message}`);
  process.exit(1);
};

const say = (line) => {
  if (!json) console.log(line);
};

const source = path.join(root, 'videos', slug, 'social.tsx');
if (!fs.existsSync(source)) {
  fail(`pas de videos/${slug}/social.tsx — les images de contexte se déclarent là`);
}

say(`… bundling du socle`);
let serveUrl;
try {
  serveUrl = await bundle({entryPoint: path.join(root, 'src', 'remotion', 'entry.ts')});
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

const prefix = `${slug}-social-`;
let compositions;
try {
  compositions = await getCompositions(serveUrl);
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

const refusedStill = compositions.find((c) => c.id === `${slug}-social`);
if (refusedStill) fail(`videos/${slug}/social.tsx est refusé — ouvrez-le dans le studio pour voir le message`);

const mine = compositions.filter((c) => c.id.startsWith(prefix));
if (!mine.length) fail(`aucune image déclarée pour ${slug} — SOCIAL est-il exporté par social.tsx ?`);

const dir = path.join(root, 'public', slug, 'social');
fs.mkdirSync(dir, {recursive: true});

const images = [];
for (const composition of mine) {
  const rest = composition.id.slice(prefix.length);
  const cut = rest.lastIndexOf('-');
  const key = rest.slice(0, cut);
  const format = rest.slice(cut + 1);
  const file = `${key}-${format}.png`;
  const output = path.join(dir, file);
  await renderStill({composition, serveUrl, output, imageFormat: 'png', overwrite: true});
  const {title = '', note = ''} = composition.defaultProps ?? {};
  images.push({
    key,
    format,
    file,
    title: String(title),
    note: String(note),
    width: composition.width,
    height: composition.height,
    bytes: fs.statSync(output).size,
  });
  say(`  ✓ ${file}  ${composition.width} × ${composition.height}`);
}

if (json) {
  console.log(JSON.stringify({slug, dir: path.relative(root, dir), images}));
} else {
  const keys = [...new Set(images.map((i) => i.key))];
  console.log(
    `== ${images.length} images dans public/${slug}/social/ — ${keys.length} propositions × ${images.length / keys.length} formats`
  );
}
