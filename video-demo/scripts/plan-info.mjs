#!/usr/bin/env node
/**
 * Vérifie le plan d'une vidéo sans rien rendre — en quelques secondes, pas en minutes :
 *
 *   npm run plan -- <slug> [--json]
 *
 * Il bundle `videos/<slug>/plan.ts` (esbuild, comme le ferait Remotion), l'exécute
 * dans Node — un plan n'est que des données : il n'importe ni React, ni les polices,
 * ni un composant — et imprime ce que le montage a décidé : la durée contre le budget,
 * le début de chaque scène, les compteurs. Un plan refusé (`assertTimeline`,
 * `assertCursor`, `windowFor`) sort en erreur avec son vrai message.
 *
 * `--json` est ce que `qa.mjs` lit pour connaître le plafond et la durée attendue.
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
const musicLine = (cue) =>
  !cue ? 'aucune musique' : cue.file ? `musique générée (${cue.file})` : `musique ${cue.track}`;
const fail = (message) => {
  if (json) {
    console.log(JSON.stringify({slug, refused: message}));
  } else {
    console.error(`✗ ${slug}\n${message}`);
  }
  process.exit(1);
};

// Le bundle vit sous node_modules/ pour que ses `require('remotion')` se résolvent.
const dir = path.join(root, 'node_modules', '.cache', 'video-demo');
const outfile = path.join(dir, `plan-${slug}.cjs`);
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

const {timeline, cards, budget, music, stage, fps, output} = plan;

/**
 * Ce que `qa.mjs` et le suivi ont besoin de savoir de la musique : d'où elle vient, et
 * si le rendu doit avoir une piste audio. Une vidéo sans `MUSIC` est muette.
 */
const musicInfo = (cue) => {
  if (!cue) return null;
  if (cue.file) return {source: 'generated', file: cue.file, duration: cue.duration};
  return {source: 'catalog', track: cue.track};
};
const cardsSeconds = cards.intro + cards.outro - cards.fade;
const info = {
  slug,
  fps,
  output,
  duration: cardsSeconds + timeline.duration,
  action: timeline.duration,
  cards: cardsSeconds,
  actionStart: cards.intro - cards.fade,
  budget: {name: budget.name, target: budget.target, max: budget.max},
  scenes: timeline.scenes,
  counts: {
    beats: timeline.beats.length,
    spots: timeline.spots.length,
    camera: timeline.camera.length,
    acts: timeline.acts.length,
  },
  music: musicInfo(music),
  window: stage.win,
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
  console.log(`   budget « ${budget.name} » : cible ${seconds(budget.target)}, max ${seconds(budget.max)}`);
  console.log(
    `   cartes ${seconds(cardsSeconds)} + action ${seconds(timeline.duration)} · ${fps} fps · ${output.width}×${output.height}`
  );
  console.log(
    `   scènes : ${timeline.scenes.map((scene) => `${scene.name} ${seconds(scene.start)} (${seconds(scene.duration)})`).join(' · ')}`
  );
  console.log(
    `   ${timeline.beats.length} encarts · ${timeline.spots.length} spotlights · ${timeline.camera.length} cadrages · ${timeline.acts.length} gestes · ${musicLine(music)}`
  );
  console.log('✓ montage accepté (assertTimeline), curseur accepté (assertCursor)');
}
