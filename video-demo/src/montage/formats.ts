import type {Size} from './framing';

/**
 * Ce qu'une vidéo est avant d'être montée : un cadre de sortie, un genre — et le genre
 * fixe un budget de durée — et les deux cartes qui l'encadrent. Une vidéo
 * « fonctionnalité » qui dure 77 s n'est pas une longue vidéo, c'est deux vidéos ; le
 * budget est là pour que ça se voie au montage, pas à la diffusion.
 */

/** Les cadres de sortie. Une déclinaison est une autre vidéo : ses cadrages lui sont propres. */
export const FRAME = {
  /** Site, YouTube, README, mail : le format par défaut. */
  landscape: {width: 1920, height: 1080},
  /** Fil LinkedIn / Instagram. */
  square: {width: 1080, height: 1080},
  /** Reels, Shorts, TikTok — exige un écran recomposé en vertical. */
  portrait: {width: 1080, height: 1920},
} as const satisfies Record<string, Size>;

export type Budget = {
  name: string;
  /** La durée qu'on vise, cartes comprises. */
  target: number;
  /** Au-delà, `assertTimeline` refuse le montage. */
  max: number;
};

/**
 * Les budgets, en secondes et cartes comprises. Mesurés, pas souhaités : une
 * fonctionnalité montée « lire, puis regarder » (un encart lu, puis le geste, puis un
 * arrêt sur image) tient en 70 à 80 s ; à 48 s, le spectateur n'avait « pas le temps de
 * voir » (démo annotation, 2026-08-25). On ne gagne pas du temps en accélérant, on en
 * gagne en coupant une étape.
 */
export const BUDGET = {
  /** Une fonctionnalité précise, une seule idée : réseaux, mail client, changelog. */
  feature: {name: 'fonctionnalité', target: 75, max: 90},
  /** Une release : plusieurs fonctionnalités, une idée par étape. */
  changelog: {name: 'changelog', target: 120, max: 150},
  /** Un pas-à-pas d'aide : le seul genre qui a le droit d'être long. */
  tutorial: {name: 'tutoriel', target: 180, max: 240},
} as const satisfies Record<string, Budget>;

/** Les cartes d'ouverture et de fin, en secondes, et le fondu enchaîné qui les relie à l'action. */
export type Cards = {
  /** L'ouverture : le temps de lire l'accroche. */
  intro: number;
  /** La fin : le temps de lire la carte. */
  outro: number;
  /** Le fondu entre une carte et l'écran — il se recouvre avec l'action. */
  fade: number;
};

/** Les durées par défaut : une accroche de deux lignes, une carte de fin à deux entrées. */
export const CARDS: Cards = {intro: 3.5, outro: 5, fade: 0.5};

/** Les secondes que les cartes ajoutent à l'action : chaque fondu se joue sur l'action. */
export const cardsDuration = ({intro, outro, fade}: Cards) => intro + outro - fade;
