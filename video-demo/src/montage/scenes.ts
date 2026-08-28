import {DURATION} from '../animation';
import type {CameraKey} from './camera';
import type {Rect} from './framing';

/**
 * Un montage se décrit en **scènes nommées**, bout à bout. Une scène fixe sa durée et,
 * **à l'intérieur**, comptés depuis son début : ses cadrages, ses encarts, ses
 * spotlights, ses gestes et sa puce d'étape. `buildTimeline` les place et ramène tous
 * leurs temps à l'horloge de l'action ; `timeline.starts[name]` est le début de chaque
 * scène, c'est là-dessus qu'un écran cale ses événements.
 */

/** Un cadrage atteint à `at` secondes du début de la scène (en `ease` secondes). */
export type ZoomStep = CameraKey;

/** Un encart en haut de l'image, avec sa pastille de couleur éventuelle. */
export type Beat = {from: number; to: number; text: string; dot?: string};

/**
 * Un spotlight : tout s'assombrit sauf `rects` (en fraction de l'écran), entre `from`
 * et `to`. `outline` borde les trous d'un trait : la couleur de l'encre que l'on
 * montre, ou le bleu d'action.
 */
export type Spot = {from: number; to: number; rects: Rect[]; outline?: string};

export type Scene = {
  /** Le nom, pour `timeline.starts`. */
  name: string;
  /** La durée, en secondes. */
  dur: number;
  /** La puce d'étape affichée pendant la scène ; deux scènes voisines qui portent la même la gardent. */
  chip?: string;
  zoom?: ZoomStep[];
  beats?: Beat[];
  spots?: Spot[];
  /**
   * Les instants où l'écran fait quelque chose — un clic, un panneau qui entre, une
   * coche qui se pose : il y a à regarder, même sans encart. Ce sont les mêmes instants
   * que `T` → `EVENTS`, et c'est ce qui distingue un geste d'un temps mort pour le lint.
   */
  acts?: number[];
};

/** Une scène placée dans l'action. */
export type PlacedScene = {name: string; start: number; duration: number};

export type ChipCue = {text: string; from: number; to: number};

export type Timeline = {
  scenes: PlacedScene[];
  camera: CameraKey[];
  beats: Beat[];
  spots: Spot[];
  chips: ChipCue[];
  /** Les gestes, en secondes de l'action. */
  acts: number[];
  /** Le début de chaque scène nommée : c'est là-dessus qu'un écran cale ses événements. */
  starts: Record<string, number>;
  duration: number;
};

/** Place les scènes bout à bout et ramène tous leurs temps à l'horloge de l'action. */
export const buildTimeline = (scenes: Scene[]): Timeline => {
  const placed: PlacedScene[] = [];
  const camera: CameraKey[] = [];
  const beats: Beat[] = [];
  const spots: Spot[] = [];
  const chips: ChipCue[] = [];
  const acts: number[] = [];
  const starts: Record<string, number> = {};
  let cursor = 0;

  for (const scene of scenes) {
    if (scene.name in starts) {
      throw new Error(`Deux scènes s'appellent « ${scene.name} » : leurs événements se confondraient.`);
    }
    const start = cursor;
    starts[scene.name] = start;
    placed.push({name: scene.name, start, duration: scene.dur});

    for (const step of scene.zoom ?? []) {
      camera.push({
        ...step,
        at: start + step.at,
        ease: step.ease ?? (camera.length === 0 ? 0 : DURATION.zoomEase),
      });
    }
    for (const beat of scene.beats ?? []) {
      beats.push({...beat, from: start + beat.from, to: start + beat.to});
    }
    for (const spot of scene.spots ?? []) {
      spots.push({...spot, from: start + spot.from, to: start + spot.to});
    }
    for (const act of scene.acts ?? []) {
      acts.push(start + act);
    }
    if (scene.chip) {
      const last = chips[chips.length - 1];
      if (last && last.text === scene.chip && Math.abs(last.to - start) < 0.001) {
        last.to = start + scene.dur;
      } else {
        chips.push({text: scene.chip, from: start, to: start + scene.dur});
      }
    }

    cursor += scene.dur;
  }

  return {scenes: placed, camera, beats, spots, chips, acts, starts, duration: cursor};
};
