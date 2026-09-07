#!/usr/bin/env node
/**
 * Crée une vidéo depuis le template, sans toucher un fichier versionné :
 *
 *   npm run new -- <slug>
 *
 * Copie template/_video_ dans videos/<slug>/, y écrit l'id de la composition, et crée
 * public/<slug>/ (les médias servis par staticFile — Remotion n'a qu'un public/),
 * raw/ (les références : captures, vidéo, PDF) et frames/ (les images extraites).
 *
 * Écrit en Node et non en shell : la création d'une vidéo est la première commande d'un
 * poste neuf, elle doit marcher à l'identique sur macOS et sous Windows.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const die = (message) => {
  console.error(message);
  process.exit(2);
};

const slug = process.argv[2] ?? '';
if (!/^[a-z0-9-]+$/.test(slug))
  die("usage : npm run new -- <slug>   (minuscules, chiffres et tirets : c'est l'id de la composition)");

const dest = path.join(ROOT, 'videos', slug);
if (fs.existsSync(dest)) die(`videos/${slug} existe déjà`);

fs.cpSync(path.join(ROOT, 'template', '_video_'), dest, {recursive: true});
const composition = path.join(dest, 'video.tsx');
fs.writeFileSync(composition, fs.readFileSync(composition, 'utf8').replaceAll('_video_', slug));
for (const dir of [
  path.join(ROOT, 'public', slug),
  path.join(dest, 'raw'),
  path.join(dest, 'frames'),
  path.join(dest, 'out'),
])
  fs.mkdirSync(dir, {recursive: true});

console.log(`== videos/${slug} créée depuis le template
  videos/${slug}/plan.ts     l'accroche (HOOK), la carte de fin (END), la musique, les scènes
  videos/${slug}/erp/        l'écran à reconstituer : layout, data, events, Screen
  videos/${slug}/raw/        les références (captures, vidéo, PDF) — jamais dans la vidéo
  public/${slug}/            les médias servis par staticFile('${slug}/…') : pdf/page-N.png…

  npm run studio           la vidéo est dans la liste
  npm run plan -- ${slug}    vérifier le plan sans rendre`);
