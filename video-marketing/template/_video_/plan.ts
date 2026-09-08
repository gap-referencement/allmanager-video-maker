import {COLORS} from '../../src/brand';
import type {Chapter, CursorStep, FocusCue, MarketingPlan} from '../../src/montage';
import {BUDGET, FRAME, WINDOW, assertCursor, assertTimeline, buildTimeline, stageIn} from '../../src/montage';
import type {ScreenEvents} from './erp/events';
import {SCREEN, TARGETS} from './erp/layout';

/**
 * Le plan de montage d'une vidéo marketing : des chapitres bout à bout, et pour
 * chacun ce qui s'y lit (le titre, les pilules, les listes) et ce qui s'y regarde
 * (les gestes de l'écran, les mises en avant). Tout est compté depuis le début du
 * chapitre. `buildTimeline` ramène à l'horloge de la vidéo ce qui est rendu à sa
 * racine (titres, pilules, listes) et laisse en secondes locales ce qui vit dans la
 * Sequence du chapitre (mises en avant, caméra, `EVENTS`, curseur). `assertTimeline`
 * refuse le montage s'il dépasse le budget, si un titre part avant d'être lu, si
 * rien ne se passe. Que des données : `npm run plan -- <slug>` le vérifie sans rendre.
 *
 *   ouverture (le réseau) → un chapitre par idée → signature
 */
export const FPS = 30;
export const OUTPUT = FRAME.landscape;
export const KIND = BUDGET.presentation;

/** L'ouverture : la promesse, en majuscules, et les pictogrammes qui l'entourent. */
export const TITLE = 'ALL MANAGER, LE LOGICIEL\nPOUR MENUISERIE TOUT EN 1';
export const ICONS = [
  {icon: 'thumbsUp', color: COLORS.orange, x: 745, y: 130},
  {icon: 'smartphone', color: COLORS.gold, x: 490, y: 240},
  {icon: 'users', color: COLORS.green, x: 1195, y: 215},
  {icon: 'calendarCheck', color: COLORS.orange, x: 1535, y: 315},
  {icon: 'pieChart', color: COLORS.blueLight, x: 315, y: 690},
  {icon: 'bell', color: COLORS.orange, x: 645, y: 740, size: 64},
  {icon: 'boxes', color: COLORS.green, x: 880, y: 930},
  {icon: 'receipt', color: COLORS.blueLight, x: 1180, y: 795},
  {icon: 'creditCard', color: COLORS.gold, x: 1565, y: 785},
] as const;
export const OPENING = {title: 0.3, icons: 0.8, titleOut: 3.6, mark: 3.9, lines: 4.3, zoom: 5.9, end: 7.2};

/** La signature. */
export const TAGLINE = 'le copilote de votre entreprise de menuiserie';
export const CLOSING = {gather: 0.2, wordmark: 1.6, tagline: 2.8, fade: 6.2, end: 7};

/** Le chapitre « fonctionnalité » : la fenêtre au centre, sous le titre. */
const stage = stageIn(SCREEN, WINDOW.center);
const T = {
  intro: {dur: 7.2},
  feature: {dur: 11, checks: [4.2, 5.0], click: 6.2, callout: 7.2, focus: 8.6},
  outro: {dur: 7},
};

const FOCUS: FocusCue[] = [{from: T.feature.focus, to: T.feature.dur - 0.7, only: ['table'], mode: 'dim'}];

const CHAPTERS: Chapter[] = [
  {
    name: 'intro',
    dur: T.intro.dur,
    enter: {kind: 'cut'},
    exit: {kind: 'cut'},
    reads: [{from: OPENING.title, to: OPENING.titleOut}],
    acts: [OPENING.mark, OPENING.lines, OPENING.lines + 0.8, OPENING.zoom, OPENING.zoom + 0.8],
  },
  {
    name: 'feature',
    dur: T.feature.dur,
    enter: {kind: 'slide', side: 'bottom'},
    exit: {kind: 'slide', side: 'left'},
    headlines: [
      {
        from: 0.2,
        to: T.feature.dur - 0.6,
        text: '**SUIVEZ** et **ANTICIPEZ** chaque étape de la commande\njusqu’à la **RÉCEPTION** du chantier',
      },
    ],
    callouts: [
      {
        from: T.feature.callout,
        to: T.feature.dur - 0.7,
        text: 'Réception ARC',
        icon: 'square',
        check: T.feature.callout + 1.2,
        ...stage.beside(TARGETS.table),
      },
    ],
    focus: FOCUS,
    acts: [...T.feature.checks, T.feature.click],
  },
  {
    name: 'outro',
    dur: T.outro.dur,
    enter: {kind: 'cut'},
    exit: {kind: 'cut'},
    reads: [{from: CLOSING.tagline, to: CLOSING.fade}],
    acts: [CLOSING.gather, CLOSING.gather + 0.7, CLOSING.wordmark, CLOSING.wordmark + 0.8],
  },
];

export const TIMELINE = assertTimeline(buildTimeline(CHAPTERS), {budget: KIND});

/**
 * La musique, quand la vidéo en a une : une piste **générée pour elle**, taillée sur ces
 * chapitres — un mouvement par chapitre, la durée exacte de la vidéo. Elle n'existe
 * qu'une fois le montage arrêté :
 *
 *   node video-tracker/cli.mjs music marketing <slug> --init   l'intention, à écrire dans music.json
 *   node video-tracker/cli.mjs music marketing <slug>          la piste, et la ligne à coller ici
 *
 *   export const MUSIC: MusicCue = {file: '_video_/music/piste-1.mp3', duration: 111.5};
 *
 * Tant que rien n'est déclaré, la vidéo est muette et `npm run qa` l'attend muette.
 */
export const PLAN: MarketingPlan = {fps: FPS, output: OUTPUT, budget: KIND, timeline: TIMELINE};

const chapter = (name: string) => {
  const found = TIMELINE.chapters.find((c) => c.name === name);
  if (!found) {
    throw new Error(`Chapitre inconnu : ${name}`);
  }
  return found;
};

/** Ce que le chapitre « feature » donne à ses composants : sa scène, ses cadrages, ses mises en avant. */
export const FEATURE = {
  stage,
  zoom: chapter('feature').zoom,
  focus: chapter('feature').focus,
};

/** Ce que l'écran anime, en secondes LOCALES au chapitre : il vit dans sa Sequence. */
export const EVENTS: ScreenEvents = {
  checksAt: [...T.feature.checks],
  clickAt: T.feature.click,
};

const rest = stage.onScreen({x: 1000, y: 700});
const check = (i: number) =>
  stage.centerOf({x: TARGETS.table.x + 22, y: TARGETS.table.y + 118 + i * 56, width: 18, height: 18});

/**
 * Le curseur du chapitre « feature », en fractions de l'écran et en secondes locales :
 * il se place pendant qu'on lit, clique quand le titre est lu, s'écarte de ce qui apparaît.
 */
export const CURSOR: CursorStep[] = assertCursor([
  {t: 0, ...rest, hidden: true},
  {t: 2.5, ...rest},
  {t: T.feature.checks[0] - 0.4, ...check(0)},
  {t: T.feature.checks[0], ...check(0), click: true},
  {t: T.feature.checks[1] - 0.3, ...check(1)},
  {t: T.feature.checks[1], ...check(1), click: true},
  {t: T.feature.click - 0.4, ...stage.centerOf(TARGETS.button)},
  {t: T.feature.click, ...stage.centerOf(TARGETS.button), click: true},
  {t: T.feature.click + 1, ...rest},
  {t: T.feature.dur, ...rest, hidden: true},
]);
