import type {Side} from '../animation';
import type {CameraKey} from './camera';
import type {FocusCue} from './focus';

/**
 * Une vidéo marketing se décrit en **chapitres** bout à bout. Chaque chapitre fixe sa
 * durée, son ton (fond clair ou navy), ses transitions, et — comptés depuis son
 * début — son titre, ses pilules, ses listes, ses mises en avant et ses gestes.
 * Deux horloges, et une règle simple pour savoir laquelle : **ce qui est rendu à la
 * racine de la vidéo est ramené à l'horloge de la vidéo** (les titres, les pilules,
 * les listes, les tons — `buildTimeline` les décale) ; **ce qui vit dans la Sequence
 * du chapitre reste en secondes locales** (les mises en avant, la caméra, les
 * événements d'écran, le curseur — ils ne sont pas décalés).
 *
 * `timeline.starts[name]` donne le début de chaque chapitre, pour les rares fois où
 * l'on a besoin de passer d'une horloge à l'autre.
 */
export type Tone = 'light' | 'navy';

export type Align = 'center' | 'left' | 'right';

/** Le titre d'un chapitre : `**mots forts**` en gras, le reste en 500. */
export type HeadlineCue = {
  from: number;
  to: number;
  text: string;
  /** Centré en haut par défaut ; `left`/`right` le pose sur le côté d'un appareil, en trois lignes. */
  align?: Align;
  /** Le centre horizontal (composition, px) quand il est posé sur un côté. */
  x?: number;
  /** Le haut (composition, px). */
  y?: number;
  width?: number;
  /** `typed` : les mots arrivent un à un, floutés ; `fade` : d'un bloc. */
  entrance?: 'typed' | 'fade';
};

/** Une pilule : une icône, un mot, posée à un point de la composition. `check` : la seconde où sa case se coche. */
export type CalloutCue = {
  from: number;
  to: number;
  text: string;
  icon?: string;
  x: number;
  y: number;
  check?: number;
  /** La pilule blanche sur fond clair ; `tint` : lavande translucide sur fond navy. */
  variant?: 'light' | 'tint';
  /** Depuis quel bord elle glisse : celui de l'appareil qu'elle commente. */
  from_side?: Side;
};

export type ChecklistCue = {
  from: number;
  to: number;
  x: number;
  y: number;
  items: {label: string; at: number}[];
};

export type IconListCue = {
  from: number;
  to: number;
  x: number;
  y: number;
  items: {label: string; icon: string; at: number}[];
};

export type Transition = {
  kind: 'slide' | 'fade' | 'cut' | 'wipe';
  /** Pour `slide` : le bord d'où l'appareil vient (entrée) ou vers lequel il part (sortie). */
  side?: Side;
  dur?: number;
};

export type Chapter = {
  name: string;
  dur: number;
  tone?: Tone;
  enter?: Transition;
  exit?: Transition;
  headlines?: HeadlineCue[];
  callouts?: CalloutCue[];
  checklists?: ChecklistCue[];
  iconLists?: IconListCue[];
  focus?: FocusCue[];
  zoom?: CameraKey[];
  /** Les instants où l'écran fait quelque chose : il y a à regarder, même sans titre. */
  acts?: number[];
  /** Les moments où l'on lit quelque chose que le composant du chapitre dessine lui-même (le titre de l'ouverture, une signature). */
  reads?: {from: number; to: number}[];
};

export type PlacedChapter = {
  name: string;
  start: number;
  duration: number;
  tone: Tone;
  enter: Transition;
  exit: Transition;
  /** En secondes LOCALES au chapitre : `<Focused>` vit dans sa Sequence. */
  focus: FocusCue[];
  /** En secondes LOCALES au chapitre : `<Camera>` vit dans sa Sequence. */
  zoom: CameraKey[];
};

export type ToneCue = {from: number; to: number; tone: Tone};

export type Timeline = {
  chapters: PlacedChapter[];
  headlines: HeadlineCue[];
  callouts: CalloutCue[];
  checklists: ChecklistCue[];
  iconLists: IconListCue[];
  tones: ToneCue[];
  acts: number[];
  reads: {from: number; to: number}[];
  starts: Record<string, number>;
  duration: number;
};

const DEFAULT_ENTER: Transition = {kind: 'slide', side: 'right', dur: 0.8};
const DEFAULT_EXIT: Transition = {kind: 'slide', side: 'left', dur: 0.6};

const shift = <T extends {from: number; to: number}>(cue: T, start: number): T => ({
  ...cue,
  from: start + cue.from,
  to: start + cue.to,
});

export const buildTimeline = (chapters: Chapter[]): Timeline => {
  const placed: PlacedChapter[] = [];
  const headlines: HeadlineCue[] = [];
  const callouts: CalloutCue[] = [];
  const checklists: ChecklistCue[] = [];
  const iconLists: IconListCue[] = [];
  const tones: ToneCue[] = [];
  const acts: number[] = [];
  const reads: {from: number; to: number}[] = [];
  const starts: Record<string, number> = {};
  let cursor = 0;

  for (const chapter of chapters) {
    if (chapter.name in starts) {
      throw new Error(`Deux chapitres s'appellent « ${chapter.name} » : leurs événements se confondraient.`);
    }
    const start = cursor;
    starts[chapter.name] = start;
    const tone = chapter.tone ?? 'light';
    placed.push({
      name: chapter.name,
      start,
      duration: chapter.dur,
      tone,
      enter: chapter.enter ?? DEFAULT_ENTER,
      exit: chapter.exit ?? DEFAULT_EXIT,
      focus: chapter.focus ?? [],
      zoom: chapter.zoom ?? [],
    });
    for (const cue of chapter.headlines ?? []) {
      headlines.push(shift(cue, start));
    }
    for (const cue of chapter.callouts ?? []) {
      callouts.push({...shift(cue, start), check: cue.check === undefined ? undefined : start + cue.check});
    }
    for (const cue of chapter.checklists ?? []) {
      checklists.push({...shift(cue, start), items: cue.items.map((item) => ({...item, at: start + item.at}))});
    }
    for (const cue of chapter.iconLists ?? []) {
      iconLists.push({...shift(cue, start), items: cue.items.map((item) => ({...item, at: start + item.at}))});
    }
    for (const act of chapter.acts ?? []) {
      acts.push(start + act);
    }
    for (const read of chapter.reads ?? []) {
      reads.push(shift(read, start));
    }
    const last = tones[tones.length - 1];
    if (last && last.tone === tone) {
      last.to = start + chapter.dur;
    } else {
      tones.push({from: start, to: start + chapter.dur, tone});
    }
    cursor += chapter.dur;
  }

  return {chapters: placed, headlines, callouts, checklists, iconLists, tones, acts, reads, starts, duration: cursor};
};
