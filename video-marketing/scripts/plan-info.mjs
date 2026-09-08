#!/usr/bin/env node
/**
 * Vérifie le plan d'une vidéo sans rien rendre :
 *
 *   npm run plan -- <slug> [--json]
 *
 * Bundle `videos/<slug>/plan.ts` (esbuild), l'exécute dans Node — un plan n'est que
 * des données — et imprime ce que le montage a décidé : la durée contre le budget,
 * chaque chapitre, les compteurs. Un plan refusé sort en erreur avec son vrai message.
 */
import {build} from 'esbuild';
import {mkdirSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [slug, ...flags] = process.argv.slice(2);
const json = flags.includes('--json');

if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('usage : npm run plan -- <slug> [--json]');
  process.exit(2);
}

const seconds = (value) => `${value.toFixed(1).replace('.', ',')} s`;
let outfile;
const fail = (message) => {
  if (outfile) {
    rmSync(outfile, {force: true});
  }
  if (json) {
    console.log(JSON.stringify({slug, refused: message}));
  } else {
    console.error(`✗ ${slug}\n${message}`);
  }
  process.exit(1);
};

const dir = path.join(root, 'node_modules', '.cache', 'video-marketing');
outfile = path.join(dir, `plan-${slug}.cjs`);
mkdirSync(dir, {recursive: true});

let plan;
try {
  await build({
    entryPoints: [path.join(root, 'videos', slug, 'plan.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['remotion', 'react', 'react-dom', '@remotion/*'],
    logLevel: 'silent',
  });
  ({PLAN: plan} = createRequire(import.meta.url)(outfile));
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
} finally {
  rmSync(outfile, {force: true});
}
if (!plan) {
  fail(`videos/${slug}/plan.ts n'exporte pas PLAN`);
}

const {timeline, budget, music, fps, output} = plan;
const info = {
  slug,
  fps,
  output,
  duration: timeline.duration,
  budget: {name: budget.name, target: budget.target, max: budget.max},
  chapters: timeline.chapters.map((c) => ({name: c.name, start: c.start, duration: c.duration, tone: c.tone})),
  counts: {
    headlines: timeline.headlines.length,
    callouts: timeline.callouts.length,
    checklists: timeline.checklists.length,
    iconLists: timeline.iconLists.length,
    acts: timeline.acts.length,
  },
  /** Ce que `qa.mjs` et le suivi ont besoin de savoir : le rendu doit-il porter une piste audio. */
  music: music ? {source: 'generated', file: music.file, duration: music.duration} : null,
};

if (json) {
  console.log(JSON.stringify(info));
} else {
  const over =
    info.duration > budget.max
      ? ' — AU-DESSUS DU MAX'
      : info.duration > budget.target
        ? ' — au-dessus de la cible'
        : '';
  console.log(`== ${slug} : ${seconds(info.duration)}${over}`);
  console.log(
    `   budget « ${budget.name} » : cible ${seconds(budget.target)}, max ${seconds(budget.max)} · ${fps} fps · ${output.width}×${output.height}`
  );
  for (const c of info.chapters) {
    console.log(
      `   ${seconds(c.start).padStart(7)}  ${c.name.padEnd(14)} ${seconds(c.duration).padStart(7)}  ${c.tone === 'navy' ? '(navy)' : ''}`
    );
  }
  console.log(
    `   ${info.counts.headlines} titres · ${info.counts.callouts} pilules · ${info.counts.checklists} listes à coches · ${info.counts.iconLists} listes d'arguments · ${info.counts.acts} gestes · ${music ? `musique générée (${music.file})` : 'muette'}`
  );
  console.log('✓ montage accepté (assertTimeline)');
}
