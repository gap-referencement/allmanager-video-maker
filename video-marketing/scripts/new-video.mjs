#!/usr/bin/env node
/**
 * Crée une vidéo depuis le template, sans toucher un fichier versionné :
 *
 *   npm run new -- <slug>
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
for (const name of ['video.tsx', 'assets.ts']) {
  const file = path.join(dest, name);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('_video_', slug));
}
for (const dir of [
  path.join(ROOT, 'public', slug),
  path.join(dest, 'raw'),
  path.join(dest, 'frames'),
  path.join(dest, 'out'),
])
  fs.mkdirSync(dir, {recursive: true});

console.log(`== videos/${slug} créée depuis le template
  videos/${slug}/plan.ts        les chapitres : titres, pilules, listes, mises en avant, gestes
  videos/${slug}/video.tsx      les chapitres → leurs composants
  videos/${slug}/chapters/      ce que chaque chapitre montre (appareils, écrans, curseur)
  videos/${slug}/erp/           les écrans de l'ERP à reconstituer : layout, data, events, Screen
  videos/${slug}/assets.ts      les médias venus d'ailleurs, à déposer dans public/${slug}/
  videos/${slug}/raw/           les références (captures, vidéo) — jamais dans la vidéo

  au besoin, à créer dans le dossier de la vidéo :
  videos/${slug}/mobile/        les écrans de l'application des techniciens
  videos/${slug}/anim/          les animations propres à cette vidéo — jamais dans src/

  npm run studio              la vidéo est dans la liste
  npm run plan -- ${slug}       vérifier le plan sans rendre
  npm run assets -- ${slug}     ce qui manque dans public/`);
