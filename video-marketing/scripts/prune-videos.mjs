#!/usr/bin/env node
/**
 * Les dossiers de `videos/` qui n'ont jamais dépassé le squelette et n'ont aucun
 * rendu : le suivi en tire un au sort à chaque vidéo demandée, et ceux qu'on
 * abandonne restent. Chacun enregistre une composition dans le studio et passe au
 * typecheck. Une vraie vidéo a toujours ajouté des fichiers (ses écrans, ses
 * chapitres) — c'est ce que la liste des fichiers dit, quelle que soit la version du
 * squelette.
 *
 *   npm run prune            liste ce qui serait supprimé
 *   npm run prune -- --yes   supprime, dossier de médias compris
 */
import {readFileSync, readdirSync, rmSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apply = process.argv.slice(2).includes('--yes');

const dirs = (base) => {
  try {
    return readdirSync(base, {withFileTypes: true}).filter((e) => e.isDirectory());
  } catch {
    return [];
  }
};

const files = (base, prefix = '') => {
  const out = [];
  for (const entry of readdirSync(base, {withFileTypes: true})) {
    const name = `${prefix}${entry.name}`;
    if (entry.isDirectory()) {
      if (['out', 'raw', 'frames', 'tracker'].includes(entry.name)) {
        continue;
      }
      out.push(...files(path.join(base, entry.name), `${name}/`));
    } else if (entry.isFile()) {
      out.push(name);
    }
  }
  return out.sort();
};

const normalise = (text, slug) => text.split(slug).join('_video_');

const template = path.join(root, 'template', '_video_');
const reference = new Map(files(template).map((f) => [f, readFileSync(path.join(template, f), 'utf8')]));

const rendered = (dir) => {
  try {
    return readdirSync(path.join(dir, 'out')).some((f) => f.endsWith('.mp4'));
  } catch {
    return false;
  }
};

const skeletal = (dir) => {
  const own = files(dir);
  return own.length === reference.size && own.every((f) => reference.has(f));
};

const untouched = (dir, slug) =>
  files(dir).every((f) => normalise(readFileSync(path.join(dir, f), 'utf8'), slug) === reference.get(f));

const videos = path.join(root, 'videos');
const stale = dirs(videos)
  .map((e) => e.name)
  .filter((slug) => {
    const dir = path.join(videos, slug);
    return !rendered(dir) && skeletal(dir);
  });

if (stale.length === 0) {
  console.log('== Aucun dossier vierge : rien à purger.');
  process.exit(0);
}

for (const slug of stale) {
  const media = path.join(root, 'public', slug);
  const hasMedia = (() => {
    try {
      return statSync(media).isDirectory() && readdirSync(media).length > 0;
    } catch {
      return false;
    }
  })();
  const state = untouched(path.join(videos, slug), slug) ? 'jamais touché' : 'aucun écran ajouté';
  console.log(
    `  ${apply ? '✗ supprimé' : '·'} videos/${slug}   (${state})${hasMedia ? ' — public/' + slug + ' garde des médias, conservé' : ''}`
  );
  if (apply) {
    rmSync(path.join(videos, slug), {recursive: true, force: true});
    if (!hasMedia) {
      rmSync(media, {recursive: true, force: true});
    }
  }
}

if (!apply) {
  console.log(
    `== ${stale.length} dossier(s) au squelette et sans rendu. \`npm run prune -- --yes\` pour les supprimer.`
  );
}
