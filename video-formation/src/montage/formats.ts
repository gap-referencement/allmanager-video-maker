import type {Size} from './framing';

/**
 * Ce qu'une vidéo de formation est avant d'être montée : un cadre de sortie, un budget
 * de durée, et les deux cartes qui l'encadrent. Une formation explique **une**
 * fonctionnalité ; au-delà de trois minutes ce n'est plus une vidéo courte, c'est deux
 * vidéos — le budget est là pour que ça se voie au montage, pas à la diffusion.
 */

/** Le cadre de sortie : YouTube, donc paysage. Les CSM ne publient nulle part ailleurs. */
export const FRAME = {
  landscape: {width: 1920, height: 1080},
} as const satisfies Record<string, Size>;

export type Budget = {
  name: string;
  /** La durée qu'on vise, cartes comprises. */
  target: number;
  /** Au-delà, `assertPlan` refuse le montage. */
  max: number;
};

/**
 * Le budget, en secondes et cartes comprises. Trois minutes est le plafond du besoin
 * (« vidéo courte par fonctionnalité, 3 min max ») ; on vise deux, parce qu'une voix
 * qui explique un écran retient l'attention moins longtemps qu'on le croit.
 */
export const BUDGET = {
  training: {name: 'formation', target: 120, max: 180},
} as const satisfies Record<string, Budget>;

/** Les cartes d'ouverture et de fin, en secondes, et le fondu enchaîné qui les relie à l'action. */
export type Cards = {
  /** L'ouverture : le temps que la voix annonce le sujet. */
  intro: number;
  /** La fin : le temps que la voix conclue. */
  outro: number;
  /** Le fondu entre une carte et l'écran — il se recouvre avec l'action. */
  fade: number;
};

/** Les durées sans voix sur les cartes ; un plan les allonge de ce que la voix y dit. */
export const CARDS: Cards = {intro: 3.5, outro: 4.5, fade: 0.5};

/** À combien de secondes du début d'une carte sa phrase démarre. */
export const CARD_SAY_AT = 0.5;

/** La carte d'une phrase de `spoken` secondes : la phrase, puis une respiration. */
export const cardFor = (spoken: number, breath = 0.9) => Number((CARD_SAY_AT + spoken + breath).toFixed(2));

/** Les secondes que les cartes ajoutent à l'action : chaque fondu se joue sur l'action. */
export const cardsDuration = ({intro, outro, fade}: Cards) => intro + outro - fade;
