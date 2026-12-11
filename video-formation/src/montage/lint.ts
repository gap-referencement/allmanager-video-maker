import {DURATION} from '../animation';
import type {CameraKey} from './camera';
import {cardsDuration} from './formats';
import {SUBTITLES} from './framing';
import type {TrainingPlan} from './training';

/**
 * Le lint d'un montage de formation : ce qu'un spectateur remarque à la première vision
 * et qu'un monteur, qui connaît sa vidéo par cœur, ne voit plus. Il refuse le rendu
 * plutôt que de laisser passer.
 *
 *   – la vidéo dépasse trois minutes : c'est deux vidéos ;
 *   – deux phrases se chevauchent, ou une phrase déborde de sa scène ou de la vidéo —
 *     l'écran ne montre alors plus ce que la voix décrit ;
 *   – une phrase n'est dite nulle part, ou l'est deux fois ;
 *   – un sous-titre ne tient pas sur ses deux lignes ;
 *   – deux mouvements de caméra se recouvrent (la caméra sauterait) ;
 *   – un temps mort : ni voix, ni cadre, ni geste, ni mouvement de caméra.
 *
 * Il ne reproche jamais un plan large : un tutoriel montre l'écran entier, et ne cadre
 * que là où l'on clique ou là où il faut lire.
 */
export type Issue = {at: number; message: string};

export type LintOptions = {
  /** Secondes sans voix ni rien à regarder à partir desquelles c'est un temps mort. */
  deadTime?: number;
  /** Le silence qu'il faut entre deux phrases pour qu'on entende qu'elles sont deux. */
  breath?: number;
  /** Secondes pendant lesquelles un geste retient le regard. */
  actSpan?: number;
};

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

export const lintPlan = (plan: TrainingPlan, options: LintOptions = {}): Issue[] => {
  const {deadTime = 2.5, breath = 0.2, actSpan = 1} = options;
  const {timeline, cards, budget, spoken, voice} = plan;
  const issues: Issue[] = [];
  const actionStart = cards.intro - cards.fade;
  const total = timeline.duration + cardsDuration(cards);

  // --- Le budget ---------------------------------------------------------------
  if (total > budget.max) {
    const longest = [...spoken].sort((a, b) => b.duration - a.duration).slice(0, 3);
    issues.push({
      at: 0,
      message:
        `Vidéo de ${seconds(total)} : une ${budget.name} plafonne à ${seconds(budget.max)}` +
        ` (cible ${seconds(budget.target)}). Couper une fonctionnalité ou raccourcir le texte, pas accélérer.` +
        ` Phrases les plus longues — ${longest.map((s) => `${s.id} : ${seconds(s.duration)}`).join(' · ')}.`,
    });
  }

  // --- La voix -----------------------------------------------------------------
  const said = new Map<string, number>();
  for (const line of spoken) said.set(line.id, (said.get(line.id) ?? 0) + 1);
  for (const [id, count] of said) {
    if (count > 1) {
      issues.push({at: 0, message: `La phrase « ${id} » est dite ${count} fois : une phrase, une scène.`});
    }
  }
  for (const id of voice.ids) {
    if (!said.has(id)) {
      issues.push({
        at: 0,
        message: `La phrase « ${id} » de narration.json n'est dite nulle part : la poser sur une scène (\`say\`) ou la retirer.`,
      });
    }
  }

  const ordered = [...spoken].sort((a, b) => a.at - b.at);
  ordered.forEach((line, i) => {
    const end = line.at + line.duration;
    const previous = ordered[i - 1];
    if (previous && line.at < previous.at + previous.duration + breath - EPSILON) {
      issues.push({
        at: line.at,
        message:
          `La phrase « ${line.id} » démarre à ${seconds(line.at)}, alors que « ${previous.id} » finit à` +
          ` ${seconds(previous.at + previous.duration)} : il faut ${seconds(breath)} de silence entre deux phrases.`,
      });
    }
    if (line.where === 'intro' && end > cards.intro + EPSILON) {
      issues.push({
        at: line.at,
        message: `La phrase « ${line.id} » (${seconds(line.duration)}) déborde de la carte-titre (${seconds(cards.intro)}) : cards.intro = cardFor(VOICE.spoken('${line.id}')).`,
      });
    }
    if (line.where === 'outro' && end > total - 0.4 + EPSILON) {
      issues.push({
        at: line.at,
        message: `La phrase « ${line.id} » (${seconds(line.duration)}) est coupée par la fin de la vidéo : cards.outro = cardFor(VOICE.spoken('${line.id}')).`,
      });
    }
    const scene = timeline.scenes.find((s) => s.name === line.where);
    if (scene) {
      const sceneEnd = actionStart + scene.start + scene.duration;
      if (end > sceneEnd + EPSILON) {
        issues.push({
          at: line.at,
          message:
            `La phrase « ${line.id} » finit ${seconds(end - sceneEnd)} après sa scène « ${scene.name} » :` +
            ` l'écran serait déjà passé à la suite. Allonger la scène (dur: VOICE.spoken('${line.id}') + …).`,
        });
      }
    }
    for (const cue of line.cues) {
      const long = cue.lines.find((text) => text.length > SUBTITLES.maxChars + 4);
      if (cue.lines.length > SUBTITLES.lines || long) {
        issues.push({
          at: line.at + cue.from,
          message:
            `Sous-titre « ${cue.lines.join(' / ')} » : il ne tient pas sur ${SUBTITLES.lines} lignes de` +
            ` ${SUBTITLES.maxChars} caractères. Relancer la voix (cli voice) : c'est elle qui découpe.`,
        });
      }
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

  // --- Les temps morts ---------------------------------------------------------
  // À l'horloge de l'action : la voix y est ramenée, les cartes ont la leur.
  const alive: Interval[] = [
    ...spoken.map((line) => ({from: line.at - actionStart, to: line.at - actionStart + line.duration})),
    ...timeline.spots,
    ...timeline.acts.map((at) => ({from: at, to: at + actSpan})),
    ...keys.filter((key) => easeOf(key) > 0).map((key) => ({from: key.at - easeOf(key), to: key.at})),
  ];
  for (const gap of gapsIn(0, timeline.duration, alive)) {
    const length = gap.to - gap.from;
    if (length > deadTime) {
      issues.push({
        at: gap.from,
        message:
          `Ni voix ni rien à regarder pendant ${seconds(length)} à partir de ${seconds(gap.from)} : un temps mort.` +
          ` Le couper, ou déclarer le geste qui s'y joue (\`acts\`).`,
      });
    }
  }

  return issues.sort((a, b) => a.at - b.at);
};
