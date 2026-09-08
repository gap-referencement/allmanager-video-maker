import type {MusicCue} from '../../src/audio';
import {COLORS} from '../../src/brand';
import type {CursorStep, FeaturePlan, Scene} from '../../src/montage';
import {
  BUDGET,
  CARDS,
  FRAME,
  WIDE,
  assertCursor,
  assertTimeline,
  buildTimeline,
  drift,
  stageFor,
} from '../../src/montage';
import type {ScreenEvents} from './erp/events';
import {SCREEN, TARGETS} from './erp/layout';

/**
 * Le plan de montage d'une vidéo « fonctionnalité » en motion design : l'écran est
 * reconstitué en React (`erp/`), c'est la vidéo qui joue l'utilisateur, et c'est CE
 * fichier qui pilote tout — les scènes, les cadrages, les encarts, les gestes.
 *
 *   carte-titre (l'accroche) → 3 à 5 scènes → carte de fin
 *
 * Le rythme : **on lit, puis on regarde**. Chaque scène = un encart qu'on a le temps
 * de lire (l'écran ne bouge pas), puis le geste, puis un arrêt sur image encadré avec
 * la phrase qui dit ce que ça change. Un geste ne démarre jamais dans les deux
 * premières secondes d'un encart.
 *
 * Chaque scène est nommée ; ses instants (`T`) sont comptés depuis son début et
 * servent aux trois : au montage (encarts, cadrages, spotlights), au lint (`acts` : les
 * gestes, ce qui distingue « on regarde » d'un temps mort) et à l'écran (`EVENTS`).
 * `assertTimeline` refuse le montage s'il dépasse le budget, si un encart part avant
 * d'être lu, si deux encarts ou deux mouvements de caméra se chevauchent, si un plan
 * large traîne ou si rien ne se passe. Que des données : `npm run plan -- <slug>` le
 * vérifie sans rien rendre.
 */

export const FPS = 30;

/** Le genre fixe le budget de durée, cartes comprises. */
export const KIND = BUDGET.feature;

/** Le cadre de sortie. Une déclinaison carrée ou verticale est une autre vidéo : ses cadrages lui sont propres. */
export const OUTPUT = FRAME.landscape;

/**
 * L'accroche : les trois premières secondes. Le titre est la promesse, dans les mots du
 * client ; la ligne dessous, ce qu'il n'a plus à faire — seulement si elle se lit sans
 * réfléchir ; sinon la laisser vide. Jamais de chiffre : le kit interdit d'en inventer.
 */
export const HOOK = {
  badge: 'Nouveau · Contrôle',
  title: 'Le contrôle,\nvalidé en un clic',
  line: 'Plus rien à ressaisir',
};

export const END = {
  title: 'Ce qui change pour vous',
  items: [
    {dot: COLORS.action, label: 'Un seul geste', detail: 'Le récapitulatif se fait tout seul'},
    {dot: COLORS.cyan, label: 'Rien à ressaisir', detail: 'Tout est prêt pour la signature'},
  ],
  footer: 'Disponible dès maintenant',
};

/**
 * La musique. Elle entre sous la carte-titre et s'éteint avec la carte de fin.
 *
 * Le défaut est une piste **générée pour cette vidéo**, taillée sur ce montage — un
 * mouvement par scène, la durée exacte de la vidéo :
 *
 *   node video-tracker/cli.mjs music demo <slug> --init   l'intention, à écrire dans music.json
 *   node video-tracker/cli.mjs music demo <slug>          la piste, et la ligne à coller ici
 *
 * À défaut (pas de clé ElevenLabs, pas de réseau), une ambiance du catalogue du socle
 * (`src/audio/tracks.ts`) : `corporate-upbeat` pour une fonctionnalité,
 * `tech-innovation` pour un changelog, `minimal` pour un tutoriel.
 *
 * Une vidéo sans musique ne déclare rien : laisser `music` absent de `PLAN`.
 */
export const MUSIC: MusicCue = {track: 'corporate-upbeat'};

/** La scène : l'écran reconstitué (16:9) dans la fenêtre flottante, sous la bande des encarts — et tout ce qu'il faut pour viser dedans. */
export const STAGE = stageFor(SCREEN, OUTPUT);
const {spot, zoomOn, focusOn, onScreen, centerOf} = STAGE;

/** Un cadrage par zone visée. */
const FOCUS = {
  button: focusOn(TARGETS.button, 1.8),
  summary: focusOn(TARGETS.summary, 1.6),
};

const CHIP = {
  act: '1 · Le geste',
  proof: '2 · Ce qui apparaît',
};

/** Les instants de chaque scène, depuis son début — un geste après son encart, jamais pendant. */
const T = {
  open: {dur: 5},
  act: {dur: 9.5, click: 3.8, summary: 4.4},
  proof: {dur: 7.5},
};

const SCENES: Scene[] = [
  // Ouverture : l'écran en entier, une seule fois, avec une dérive lente — la promesse redite au moment où on la voit.
  {
    name: 'open',
    dur: T.open.dur,
    zoom: [
      {at: 0, ...WIDE},
      // Centré pour ne rien rogner : garde le bord gauche de l'écran.
      {at: 4.3, ease: 4.3, drift: true, ...zoomOn(906, 540, 1.06)},
    ],
    beats: [{from: 0.3, to: 4.4, text: 'Nouveau : validez le contrôle en un clic'}],
  },

  // 1 · Le geste : l'encart, puis le clic (l'encart est lu), puis ce qui apparaît.
  {
    name: 'act',
    dur: T.act.dur,
    chip: CHIP.act,
    zoom: [
      {at: 0.7, ...FOCUS.button},
      {at: T.act.summary + 0.7, ...FOCUS.summary},
    ],
    beats: [
      {from: 0.3, to: 4.0, text: 'Un clic sur « Valider le contrôle »'},
      {from: 4.9, to: 8.4, text: 'Le récapitulatif apparaît'},
    ],
    acts: [T.act.click, T.act.summary],
  },

  // 2 · La preuve : un arrêt sur image encadré, et la phrase qui dit ce que ça change.
  {
    name: 'proof',
    dur: T.proof.dur,
    chip: CHIP.proof,
    zoom: [drift(FOCUS.summary, 0, T.proof.dur)],
    spots: [{from: 0.4, to: 7.2, rects: [spot(TARGETS.summary)], outline: COLORS.action}],
    beats: [{from: 0.5, to: 4.4, text: 'Tout est prêt pour la signature'}],
  },
];

export const TIMELINE = assertTimeline(buildTimeline(SCENES), {budget: KIND, cards: CARDS});

/** Ce que `<FeatureVideo>` assemble. */
export const PLAN: FeaturePlan = {
  fps: FPS,
  output: OUTPUT,
  budget: KIND,
  cards: CARDS,
  hook: HOOK,
  end: END,
  music: MUSIC,
  stage: STAGE,
  timeline: TIMELINE,
};

const S = TIMELINE.starts;

/** Ce que l'écran anime, en secondes de l'action — les mêmes instants que le montage. */
export const EVENTS: ScreenEvents = {
  clickAt: S.act + T.act.click,
  summaryAt: S.act + T.act.summary,
};

const rest = onScreen({x: 1100, y: 620});

/** Le curseur se place pendant qu'on lit, clique quand l'encart est lu, et s'écarte de ce qui apparaît. */
export const CURSOR: CursorStep[] = assertCursor([
  {t: 0, ...rest},
  {t: S.act + 1.8, ...rest},
  {t: S.act + T.act.click - 0.4, ...centerOf(TARGETS.button)},
  {t: S.act + T.act.click, ...centerOf(TARGETS.button), click: true},
  {t: S.act + T.act.click + 0.6, ...centerOf(TARGETS.button)},
  {
    t: S.act + T.act.summary + 1.5,
    ...onScreen({x: TARGETS.summary.x + TARGETS.summary.width + 40, y: TARGETS.summary.y + 40}),
  },
]);
