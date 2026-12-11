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
// L'id de la composition (video.tsx) et le dossier de la voix (plan.ts) portent le nom de la vidéo.
for (const name of ['video.tsx', 'plan.ts']) {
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
  videos/${slug}/narration.json  ce que dit la voix, phrase par phrase, et laquelle (female | male)
  videos/${slug}/voice.json  la voix générée : durées et sous-titres — écrit par « cli voice », jamais à la main
  videos/${slug}/plan.ts     la carte-titre (HOOK), la carte de fin (END), les scènes calées sur la voix
  videos/${slug}/erp/        l'écran à reconstituer : layout, data, events, Screen
  videos/${slug}/raw/        les références (captures, vidéo, PDF) — jamais dans la vidéo
  public/${slug}/            les médias servis par staticFile('${slug}/…') : voice/*.mp3, pdf/page-N.png…

  npm run studio           la vidéo est dans la liste
  npm run plan -- ${slug}    vérifier le plan sans rendre
  node ../video-tracker/cli.mjs voice formation ${slug}   générer la voix (ElevenLabs)`);
