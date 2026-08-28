import type {SpringConfig} from 'remotion';

/**
 * Les deux ressorts de la charte. Le kit ne dit qu'une chose sur le mouvement, et
 * elle suffit : « les transitions restent discrètes ».
 */

/** Entrées : ressort sans aucun dépassement. */
export const CALM: Partial<SpringConfig> = {damping: 200};

/** Le seul rebond autorisé : la pastille de clic du curseur. */
export const POP: Partial<SpringConfig> = {damping: 12, stiffness: 200};
