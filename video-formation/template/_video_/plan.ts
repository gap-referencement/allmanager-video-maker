import {COLORS} from '../../src/brand';
import type {CursorStep, Scene} from '../../src/montage';
import {
  BUDGET,
  CARDS,
  FRAME,
  SAY_AT,
  WIDE,
  assertCursor,
  assertPlan,
  buildTimeline,
  cardFor,
  stageFor,
} from '../../src/montage';
import {voiceOf} from '../../src/voice';
import type {ScreenEvents} from './erp/events';
import {SCREEN, TARGETS} from './erp/layout';
import VOICE_FILE from './voice.json';

/**
 * Le plan de montage d'une vidéo de formation : l'écran est reconstitué en React
 * (`erp/`), la voix off explique, et c'est CE fichier qui cale l'un sur l'autre.
 *
 *   carte-titre (le sujet) → une scène par phrase → carte de fin
 *
 * Le rythme : **la voix dit, l'écran montre, au même moment**. Un plan = un écran : chaque
 * scène porte un plan de `narration.json` (`say`) et dure ce que dure cette phrase, plus une
 * respiration : `VOICE.spoken('valider') + 0.9`. Aucune durée n'est écrite en dur — quand
 * le texte change, la voix est régénérée (`cli voice`) et tout le montage suit.
 *
 * Dans une scène, le geste tombe sur le mot qui le nomme : on lit dans `voice.json` à
 * quelle seconde ce mot est dit (`cues`), et on y pose le clic. Les instants (`T`) sont
 * comptés depuis le début de la scène et servent aux trois : au montage (cadrages,
 * cadres), au lint (`acts`) et à l'écran (`EVENTS`).
 *
 * `assertPlan` refuse le montage s'il dépasse trois minutes, si deux phrases se
 * chevauchent, si une phrase déborde de sa scène, si deux cadrages se recouvrent ou si rien ne
 * se passe. Que des données : `npm run plan -- <slug>` le vérifie sans rien rendre.
 */

export const FPS = 30;

/** Trois minutes au plus, cartes comprises. */
export const KIND = BUDGET.training;

/** YouTube : paysage. */
export const OUTPUT = FRAME.landscape;

/** La voix : ses phrases, leurs durées mesurées, leurs sous-titres. Écrite par `cli voice`, jamais à la main. */
export const VOICE = voiceOf(VOICE_FILE, '_video_/voice');

/**
 * La carte-titre : le sujet de la formation, dans les mots de l'utilisateur. La voix
 * l'annonce (`say`) ; la carte dure le temps de sa phrase.
 */
export const HOOK = {
  badge: 'Formation · Commandes',
  title: 'Valider le contrôle\nd’une commande',
  say: 'intro',
};

/** La carte de fin : ce qu'il faut retenir, en deux ou trois lignes. Jamais de chiffre inventé. */
export const END = {
  title: 'À retenir',
  items: [
    {dot: COLORS.action, label: 'Vérifier les produits', detail: 'Ils sont listés au centre de la commande'},
    {dot: COLORS.cyan, label: 'Valider le contrôle', detail: 'Un clic, en haut à droite'},
  ],
  say: 'outro',
};

/** Les cartes durent ce que la voix y dit. */
export const CARD_TIMES = {
  ...CARDS,
  intro: cardFor(VOICE.spoken('intro')),
  outro: cardFor(VOICE.spoken('outro'), 1.4),
};

/** La scène : l'écran reconstitué (16:9) dans la fenêtre flottante, entre la puce et les sous-titres. */
export const STAGE = stageFor(SCREEN, OUTPUT);
const {spot, focusOn, onScreen, centerOf} = STAGE;

/** La caméra ne s'approche que là où l'on clique ; le reste se montre écran entier, avec un cadre. */
const FOCUS = {
  button: focusOn(TARGETS.button, 1.5),
};

const CHIP = {
  order: '1 · La commande',
  validate: '2 · Valider le contrôle',
};

/**
 * Les instants de chaque scène, depuis son début. Une scène dure sa phrase, plus une
 * respiration ; un geste se pose sur le mot qui le nomme (ici « On clique », dit à 2,5 s
 * du début du plan — relevé dans `voice.json`).
 */
const T = {
  ecran: {dur: VOICE.spoken('ecran') + 0.9},
  valider: {dur: VOICE.spoken('valider') + 0.9, click: SAY_AT + 2.9},
  recap: {dur: VOICE.spoken('recap') + 1.1, summary: 0.2},
};

const SCENES: Scene[] = [
  // L'écran en entier, comme l'utilisateur le voit ; un cadre désigne ce dont la voix parle.
  {
    name: 'ecran',
    dur: T.ecran.dur,
    say: 'ecran',
    chip: CHIP.order,
    zoom: [{at: 0, ...WIDE}],
    spots: [{from: 3.8, to: T.ecran.dur - 0.3, rects: [spot(TARGETS.products)], outline: COLORS.action}],
  },

  // Le geste : le seul moment où la caméra s'approche — elle est sur le bouton avant que la voix dise « cliquez ».
  {
    name: 'valider',
    dur: T.valider.dur,
    say: 'valider',
    chip: CHIP.validate,
    zoom: [{at: 1.6, ...FOCUS.button}],
    acts: [T.valider.click],
  },

  // Ce qui apparaît : la caméra revient à l'écran entier, un cadre désigne le résultat pendant que la voix le lit.
  {
    name: 'recap',
    dur: T.recap.dur,
    say: 'recap',
    chip: CHIP.validate,
    zoom: [{at: 0.9, ...WIDE}],
    spots: [{from: 1.2, to: T.recap.dur - 0.3, rects: [spot(TARGETS.summary)], outline: COLORS.action}],
    acts: [T.recap.summary],
  },
];

export const TIMELINE = buildTimeline(SCENES);

/** Ce que `<TrainingVideo>` assemble — ou une erreur qui dit, à la seconde près, ce qui cloche. */
export const PLAN = assertPlan({
  fps: FPS,
  output: OUTPUT,
  budget: KIND,
  cards: CARD_TIMES,
  hook: HOOK,
  end: END,
  voice: VOICE,
  stage: STAGE,
  timeline: TIMELINE,
});

const S = TIMELINE.starts;

/** Ce que l'écran anime, en secondes de l'action — les mêmes instants que le montage. */
export const EVENTS: ScreenEvents = {
  clickAt: S.valider + T.valider.click,
  summaryAt: S.recap + T.recap.summary,
};

const rest = onScreen({x: 1100, y: 620});

/** Le curseur attend pendant que la voix décrit, va au bouton quand elle l'annonce, et s'écarte de ce qui apparaît. */
export const CURSOR: CursorStep[] = assertCursor([
  {t: 0, ...rest},
  {t: S.valider + 0.6, ...rest},
  {t: S.valider + T.valider.click - 0.4, ...centerOf(TARGETS.button)},
  {t: S.valider + T.valider.click, ...centerOf(TARGETS.button), click: true},
  {t: S.valider + T.valider.click + 0.6, ...centerOf(TARGETS.button)},
  {
    t: S.recap + 1.4,
    ...onScreen({x: TARGETS.summary.x + TARGETS.summary.width + 40, y: TARGETS.summary.y + 40}),
  },
]);
