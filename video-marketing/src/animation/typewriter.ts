import {DURATION} from './durations';

/**
 * Un texte qui s'écrit : combien de caractères sont visibles à `t`, à `letter`
 * secondes par lettre depuis `at`. Le rythme est assez vif pour ne pas être un temps
 * mort, assez lent pour être vu.
 */
export const typedCount = (text: string, t: number, at: number, letter = DURATION.letter) =>
  Math.max(0, Math.min(text.length, Math.floor((t - at) / letter)));
