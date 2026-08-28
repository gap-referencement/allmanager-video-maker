#!/usr/bin/env node
/**
 * Ce qui manque dans `public/` pour une vidéo :
 *
 *   npm run assets -- <slug>
 *
 * Bundle `videos/<slug>/assets.ts`, lit son manifeste (`ASSETS`) et vérifie chaque
 * fichier. Sort en erreur s'il en manque — avec, pour chacun, ce qu'on attend.
 */
import {build} from 'esbuild';
import {existsSync, mkdirSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [slug] = process.argv.slice(2);
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('usage : npm run assets -- <slug>');
  process.exit(2);
}

const dir = path.join(root, 'node_modules', '.cache', 'video-marketing');
const outfile = path.join(dir, `assets-${slug}.cjs`);
mkdirSync(dir, {recursive: true});

let manifest;
try {
  await build({
    entryPoints: [path.join(root, 'videos', slug, 'assets.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['remotion', 'react', 'react-dom', '@remotion/*'],
    logLevel: 'silent',
  });
  ({ASSETS: manifest} = createRequire(import.meta.url)(outfile));
} catch (error) {
  rmSync(outfile, {force: true});
  console.error(`✗ ${slug} : ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
rmSync(outfile, {force: true});
if (!manifest) {
  console.error(`videos/${slug}/assets.ts n'exporte pas ASSETS`);
  process.exit(1);
}

let missing = 0;
console.log(`== assets de ${slug}`);
for (const [key, spec] of Object.entries(manifest)) {
  const present = existsSync(path.join(root, 'public', spec.file));
  if (present) {
    console.log(`  ✓ ${key.padEnd(14)} public/${spec.file}`);
  } else {
    missing += 1;
    console.log(
      `  ✗ ${key.padEnd(14)} public/${spec.file}\n      attendu : ${spec.note}${spec.width ? ` (${spec.width}×${spec.height ?? '?'})` : ''}`
    );
  }
}
if (missing > 0) {
  console.log(
    `== ${missing} fichier${missing > 1 ? 's' : ''} à déposer ; en attendant, <Asset> dessine leur emplacement.`
  );
  process.exit(1);
}
console.log('== Tous les assets sont là.');
