import type {SpringConfig} from 'remotion';

/**
 * Les ressorts de l'habillage. Le kit ne dit qu'une chose du mouvement : « les
 * transitions restent discrètes ». Une vidéo marketing a le droit d'être un peu plus
 * vive qu'une démo, pas d'être élastique.
 */

/** Entrées : aucun dépassement. */
export const CALM: Partial<SpringConfig> = {damping: 200};

/** Une pilule, une coche, un logo qui se pose : un dépassement de quelques pour cent, une fois. */
export const LIVELY: Partial<SpringConfig> = {damping: 16, stiffness: 150};

/** Le seul vrai rebond : la pastille de clic du curseur, l'éclat d'une étoile. */
export const POP: Partial<SpringConfig> = {damping: 12, stiffness: 200};
