import {plainText} from '../text/markup';

/**
 * Le plancher de tenue d'un titre à l'écran, en secondes : 30 caractères par seconde,
 * plus 0,5 s. C'est le rythme de la vidéo de référence (Présentation All Manager
 * 2025 : « Mets à jour le PLANNING en 2 CLICS » tenu 1,7 s, un titre de 90 caractères
 * 5,5 s) — validé par son propriétaire comme LE rythme à reproduire, pas une règle de
 * confort de lecture (les démos, elles, lisent à 14 c/s). Le lint ne refuse donc que
 * ce qui passe plus vite que l'original. Les marques `**` ne comptent pas.
 */
export const readingTime = (text: string) => Math.max(1.4, plainText(text).length / 30 + 0.5);
