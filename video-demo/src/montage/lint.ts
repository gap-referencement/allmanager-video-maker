import {DURATION, readingTime} from '../animation';
import type {CameraKey} from './camera';
import type {Budget, Cards} from './formats';
import {cardsDuration} from './formats';
import type {Timeline} from './scenes';

/**
 * Le lint d'un montage : ce qu'un spectateur remarque à la première vision et qu'un
 * monteur, qui connaît sa démo par cœur, ne voit plus. Il refuse le rendu plutôt que
 * de laisser passer — chaque règle vient d'un défaut relevé sur une vidéo livrée.
 *
 *   – la vidéo dépasse le budget de son genre (une « fonctionnalité » de 77 s) ;
 *   – un encart part avant d'avoir pu être lu, ou ne tient pas sur une ligne ;
 *   – deux encarts se chevauchent (ils s'écrivent l'un sur l'autre) ;
 *   – deux mouvements de caméra se recouvrent (la caméra sauterait) ;
 *   – un plan large tenu : l'écran entier est illisible, on ne sait pas où regarder ;
 *   – un temps mort : rien à lire, rien à regarder — ni encart, ni spotlight, ni geste,
 *     ni mouvement de caméra (une dérive n'est pas un mouvement à regarder).
 */
export type Issue = {at: number; message: string};

export type LintOptions = {
  /** Le budget du genre de la vidéo (`BUDGET.feature`…). */
  budget: Budget;
  /** Les cartes d'ouverture et de fin, hors action. */
  cards: Cards;
  /** Secondes sans rien à lire ni à regarder à partir desquelles c'est un temps mort. */
  deadTime?: number;
  /** Secondes de plan large sans encart à lire à partir desquelles l'écran est illisible. */
  wideHold?: number;
  /** Secondes de plan large d'affilée, encart ou pas, au-delà desquelles on ne sait plus où regarder. */
  wideMax?: number;
  /** Longueur d'un encart au-delà de laquelle il ne tient plus sur une ligne à 52 px. */
  maxBeatLength?: number;
  /** Secondes pendant lesquelles un geste retient le regard. */
  actSpan?: number;
};

/** En dessous, un cadrage est un plan large : le texte de l'UI n'y est pas lisible. */
const WIDE_SCALE = 1.15;
/** La tolérance sur les temps, en secondes — un montage se règle au dixième. */
const EPSILON = 0.05;

type Interval = {from: number; to: number};

const seconds = (value: number) => `${value.toFixed(1).replace('.', ',')} s`;
const easeOf = (key: CameraKey) => key.ease ?? DURATION.zoomEase;

/** Les trous de `[from, to]` qu'aucun intervalle ne couvre. */
const gapsIn = (from: number, to: number, intervals: Interval[]): Interval[] => {
  const clipped = intervals
    .map((i) => ({from: Math.max(from, i.from), to: Math.min(to, i.to)}))
    .filter((i) => i.to > i.from)
    .sort((a, b) => a.from - b.from);
  const gaps: Interval[] = [];
  let reach = from;
  for (const i of clipped) {
    if (i.from > reach) {
      gaps.push({from: reach, to: i.from});
    }
    reach = Math.max(reach, i.to);
  }
  if (to > reach) {
    gaps.push({from: reach, to});
  }
  return gaps;
};

/** Fusionne les intervalles qui se touchent ou se recouvrent. */
const merged = (intervals: Interval[]): Interval[] => {
  const sorted = intervals.filter((i) => i.to > i.from).sort((a, b) => a.from - b.from);
  const result: Interval[] = [];
  for (const i of sorted) {
    const last = result[result.length - 1];
    if (last && i.from <= last.to + 0.001) {
      last.to = Math.max(last.to, i.to);
    } else {
      result.push({...i});
    }
  }
  return result;
};

/**
 * Les moments où l'image est en plan large. Une clé tient son cadrage de son arrivée au
 * départ du mouvement suivant ; avant la première clé, la caméra la tient déjà. Un
 * mouvement entre deux plans larges — une dérive de 1 à 1,06 — reste un plan large.
 */
const wideIntervals = (keys: CameraKey[], duration: number): Interval[] => {
  if (keys.length === 0) {
    return [{from: 0, to: duration}];
  }
  const intervals: Interval[] = [];
  keys.forEach((key, i) => {
    const previous = keys[i - 1];
    const next = keys[i + 1];
    if (previous && previous.scale < WIDE_SCALE && key.scale < WIDE_SCALE) {
      intervals.push({from: key.at - easeOf(key), to: key.at});
    }
    if (key.scale < WIDE_SCALE) {
      intervals.push({from: i === 0 ? 0 : key.at, to: next ? next.at - easeOf(next) : duration});
    }
  });
  return merged(intervals);
};

export const lintTimeline = (timeline: Timeline, options: LintOptions): Issue[] => {
  const {budget, cards, deadTime = 1.5, wideHold = 3, wideMax = 6, maxBeatLength = 52, actSpan = 1} = options;
  const issues: Issue[] = [];

  // --- Le budget ---------------------------------------------------------------
  const total = timeline.duration + cardsDuration(cards);
  if (total > budget.max) {
    const steps = timeline.chips.map((chip) => `${chip.text} : ${seconds(chip.to - chip.from)}`).join(' · ');
    issues.push({
      at: 0,
      message:
        `Vidéo de ${seconds(total)} : le budget « ${budget.name} » plafonne à ${seconds(budget.max)}` +
        ` (cible ${seconds(budget.target)}). Couper une étape ou un cas, pas accélérer.` +
        (steps ? ` Étapes — ${steps}.` : ''),
    });
  }

  // --- Les encarts -------------------------------------------------------------
  const beats = [...timeline.beats].sort((a, b) => a.from - b.from);
  let reach = beats[0];
  beats.forEach((beat, i) => {
    const shown = beat.to - beat.from;
    const needed = readingTime(beat.text);
    if (shown + EPSILON < needed) {
      issues.push({
        at: beat.from,
        message: `Encart « ${beat.text} » affiché ${seconds(shown)} : il faut ${seconds(needed)} pour le lire.`,
      });
    }
    if (beat.text.length > maxBeatLength) {
      issues.push({
        at: beat.from,
        message: `Encart « ${beat.text} » : ${beat.text.length} caractères, il ne tient pas sur une ligne (${maxBeatLength} max).`,
      });
    }
    if (i > 0 && beat.from < reach.to - EPSILON) {
      issues.push({
        at: beat.from,
        message: `Deux encarts en même temps : « ${reach.text} » jusqu'à ${seconds(reach.to)}, « ${beat.text} » dès ${seconds(beat.from)}.`,
      });
    }
    if (i === 0 || beat.to > reach.to) {
      reach = beat;
    }
  });

  // --- La caméra ---------------------------------------------------------------
  const keys = timeline.camera;
  keys.forEach((key, i) => {
    const previous = keys[i - 1];
    if (!previous) {
      return;
    }
    const begin = key.at - easeOf(key);
    if (begin < previous.at - 0.001) {
      issues.push({
        at: begin,
        message:
          `Le cadrage atteint à ${seconds(key.at)} démarre à ${seconds(begin)}, avant que le précédent soit atteint` +
          ` (${seconds(previous.at)}) : la caméra sauterait. Retarder le cadrage ou raccourcir son ease.`,
      });
    }
  });

  for (const wide of wideIntervals(keys, timeline.duration)) {
    const held = wide.to - wide.from;
    if (held > wideMax) {
      issues.push({
        at: wide.from,
        message:
          `Plan large tenu ${seconds(held)} à partir de ${seconds(wide.from)} : au-delà de ${seconds(wideMax)},` +
          ` l'écran entier est illisible — cadrer ce qui compte.`,
      });
      continue;
    }
    const unread = gapsIn(wide.from, wide.to, beats).reduce((sum, gap) => sum + gap.to - gap.from, 0);
    if (unread > wideHold) {
      issues.push({
        at: wide.from,
        message:
          `Plan large de ${seconds(held)} à partir de ${seconds(wide.from)}, dont ${seconds(unread)} sans encart :` +
          ` au-delà de ${seconds(wideHold)} sans rien à lire, on ne sait pas où regarder.`,
      });
    }
  }

  // --- Les temps morts ---------------------------------------------------------
  const alive: Interval[] = [
    ...beats,
    ...timeline.spots,
    ...timeline.acts.map((at) => ({from: at, to: at + actSpan})),
    ...keys.filter((key) => !key.drift && easeOf(key) > 0).map((key) => ({from: key.at - easeOf(key), to: key.at})),
  ];
  for (const gap of gapsIn(0, timeline.duration, alive)) {
    const length = gap.to - gap.from;
    if (length > deadTime) {
      issues.push({
        at: gap.from,
        message:
          `Rien à lire ni à regarder pendant ${seconds(length)} à partir de ${seconds(gap.from)} : un temps mort.` +
          ` Le couper, lui donner une phrase, ou déclarer le geste qui s'y joue (\`acts\`).`,
      });
    }
  }

  return issues.sort((a, b) => a.at - b.at);
};

/**
 * Le montage, ou une erreur qui liste tout ce qui cloche, avec la seconde. À appeler
 * sur le résultat de `buildTimeline` : le studio affiche l'erreur, le rendu s'arrête
 * avant de commencer. Pour voir la vidéo malgré tout pendant qu'on itère :
 * `console.warn(lintTimeline(…))`, et remettre `assertTimeline` avant de livrer.
 */
export const assertTimeline = (timeline: Timeline, options: LintOptions): Timeline => {
  const issues = lintTimeline(timeline, options);
  if (issues.length > 0) {
    const plural = issues.length > 1 ? 's' : '';
    throw new Error(
      `Montage refusé, ${issues.length} problème${plural} :\n` +
        issues.map((issue) => `  – [${seconds(issue.at)}] ${issue.message}`).join('\n')
    );
  }
  return timeline;
};
