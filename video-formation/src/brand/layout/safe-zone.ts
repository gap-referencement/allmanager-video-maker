/**
 * Zones sûres d'un cadre 1920×1080 : les marges à l'intérieur desquelles rien
 * d'important ne doit être posé (les lecteurs et les téléphones rognent les bords).
 *
 * P-06 les impose sans les chiffrer ; on prend la convention broadcast « action safe »
 * de 5 % : 96 px sur les côtés, 54 px en haut et en bas.
 */
export const SAFE = {x: 96, y: 54} as const;
