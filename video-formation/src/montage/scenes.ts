import {DURATION} from '../animation';
import type {CameraKey} from './camera';
import type {Rect} from './framing';

/**
 * Un montage se décrit en **scènes nommées**, bout à bout. Une scène, c'est une phrase
 * de la voix off et ce que l'écran fait pendant qu'on l'entend : sa durée (calée sur la
 * phrase), ses cadrages, ses spotlights, ses gestes et sa puce d'étape, tous comptés
 * depuis son début. `buildTimeline` les place et ramène leurs temps à l'horloge de
 * l'action ; `timeline.starts[name]` est le début de chaque scène, c'est là-dessus qu'un
 * écran cale ses événements.
 */

/** Un cadrage atteint à `at` secondes du début de la scène (en `ease` secondes). */
export type ZoomStep = CameraKey;

/**
 * Un cadre autour de `rects` (en fraction de l'écran), entre `from` et `to` : un trait,
 * rien ne s'assombrit. `outline` en donne la couleur — le bleu d'action par défaut.
 */
export type Spot = {from: number; to: number; rects: Rect[]; outline?: string};

/** À combien de secondes du début d'une scène sa phrase démarre, sauf mention contraire. */
export const SAY_AT = 0.3;

export type Scene = {
  /** Le nom, pour `timeline.starts`. */
  name: string;
  /** La durée, en secondes — presque toujours `VOICE.spoken(id) + une respiration`. */
  dur: number;
  /** La phrase de `narration.json` que la voix dit pendant la scène. */
  say?: string;
  /** Quand elle démarre, depuis le début de la scène (`SAY_AT` par défaut). */
  sayAt?: number;
  /** La puce d'étape affichée pendant la scène ; deux scènes voisines qui portent la même la gardent. */
  chip?: string;
  zoom?: ZoomStep[];
  spots?: Spot[];
  /**
   * Les instants où l'écran fait quelque chose — un clic, un panneau qui entre, une
   * coche qui se pose. Ce sont les mêmes instants que `T` → `EVENTS`, et c'est ce qui
   * distingue un geste d'un temps mort pour le lint.
   */
  acts?: number[];
};

/** Une scène placée dans l'action. */
export type PlacedScene = {name: string; start: number; duration: number};

export type ChipCue = {text: string; from: number; to: number};

/** Une phrase placée dans l'action : son identifiant et l'instant où elle démarre. */
export type SayCue = {id: string; at: number; scene: string};

export type Timeline = {
  scenes: PlacedScene[];
  camera: CameraKey[];
  spots: Spot[];
  chips: ChipCue[];
  says: SayCue[];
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
  const spots: Spot[] = [];
  const chips: ChipCue[] = [];
  const says: SayCue[] = [];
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
    for (const spot of scene.spots ?? []) {
      spots.push({...spot, from: start + spot.from, to: start + spot.to});
    }
    for (const act of scene.acts ?? []) {
      acts.push(start + act);
    }
    if (scene.say) {
      says.push({id: scene.say, at: start + (scene.sayAt ?? SAY_AT), scene: scene.name});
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

  return {scenes: placed, camera, spots, chips, says, acts, starts, duration: cursor};
};
