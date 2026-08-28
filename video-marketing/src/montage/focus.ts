/**
 * Mettre en avant seulement des composants choisis d'un écran reconstitué. Un écran
 * découpe sa page en `<Part id>` ; un chapitre déclare, entre `from` et `to`, les
 * identifiants à garder nets — tout le reste s'estompe (`dim`) ou, en plus, la partie
 * gardée se soulève de la page (`lift`). Les temps sont relatifs au chapitre dans le
 * plan, absolus une fois placés.
 */
export type FocusMode = 'dim' | 'lift';

export type FocusCue = {
  from: number;
  to: number;
  /** Les identifiants des `<Part>` à garder nets. */
  only: string[];
  mode?: FocusMode;
};

export type FocusState = {cue: FocusCue; strength: number};

/** Le fondu d'une mise en avant, aux deux bouts. */
export const FOCUS_RAMP = 0.4;

/**
 * Les mises en avant actives à l'instant `t`, chacune avec sa progression (0..1, fondu
 * de `FOCUS_RAMP` aux deux bouts). Deux cues qui se chevauchent se croisent : ce que
 * l'une lâche, l'autre le tient — l'écran ne se ré-éclaire pas entre les deux. Pour
 * enchaîner deux mises en avant sans flash, faire commencer la seconde `FOCUS_RAMP`
 * avant la fin de la première.
 */
export const focusStates = (cues: FocusCue[], t: number): FocusState[] =>
  cues
    .filter((cue) => t >= cue.from && t <= cue.to)
    .map((cue) => ({
      cue,
      strength: Math.min(1, Math.max(0, Math.min((t - cue.from) / FOCUS_RAMP, (cue.to - t) / FOCUS_RAMP))),
    }));
