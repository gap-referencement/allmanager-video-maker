/**
 * Temps de lecture d'un texte à l'écran, en secondes.
 *
 * Les normes de sous-titrage donnent 15 à 17 caractères par seconde comme vitesse
 * confortable (20 étant le plafond). On descend à 14 — le spectateur découvre une UI
 * qu'il ne connaît pas, et à 16 il n'avait « pas le temps de voir » (retour mesuré sur
 * la démo annotation, 2026-08-25) — et on ajoute 1,2 s de repérage, le temps que l'œil
 * quitte l'écran pour l'encart et y revienne.
 *
 * C'est le seul bouton à tourner si le montage paraît trop lent ou trop rapide : il
 * agit sur toutes les vidéos d'un coup.
 */
export const readingTime = (text: string) => Math.max(2.5, text.length / 14 + 1.2);
