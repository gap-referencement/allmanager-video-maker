import type {Size} from './framing';

/** Les cadres de sortie. Une déclinaison est une autre vidéo : ses placements lui sont propres. */
export const FRAME = {
  landscape: {width: 1920, height: 1080},
  square: {width: 1080, height: 1080},
  portrait: {width: 1080, height: 1920},
} as const satisfies Record<string, Size>;

export type Budget = {name: string; target: number; max: number};

/**
 * Les budgets, en secondes. Un chapitre lu « on lit, puis on regarde » fait 6 à 12 s ;
 * une présentation produit en dix chapitres tient en 90 à 100 s — la vidéo de
 * référence (Présentation All Manager 2025) fait 95 s. On ne gagne pas du temps en
 * accélérant, on en gagne en coupant un chapitre.
 */
export const BUDGET = {
  /** Un spot réseaux : une idée, un appareil. */
  spot: {name: 'spot', target: 30, max: 45},
  /** Une présentation produit : l'ouverture, huit à douze chapitres, la signature. */
  presentation: {name: 'présentation', target: 95, max: 120},
  /** Une vitrine longue : un webinaire, un salon. */
  showcase: {name: 'vitrine', target: 150, max: 180},
} as const satisfies Record<string, Budget>;
