import type {MusicCue} from '../audio';
import type {SubtitleCue, Voice} from '../voice';
import type {Budget, Cards} from './formats';
import {CARD_SAY_AT, cardsDuration} from './formats';
import type {Size} from './framing';
import {lintPlan} from './lint';
import type {Timeline} from './scenes';
import type {Stage} from './stage';

/**
 * Ce qu'un `plan.ts` livre à `<TrainingVideo>` : tout ce qui décrit une vidéo de
 * formation — la carte-titre, la carte de fin, la voix, la scène, le montage. Que des
 * données : un plan s'importe et se vérifie sans rien rendre (`npm run plan`).
 */

/** La carte-titre : le sujet de la formation, et la phrase que la voix dit dessus. */
export type Hook = {
  /** Le cartouche au-dessus du titre : « Formation · Propositions commerciales ». */
  badge?: string;
  /** Une ou deux lignes (`\n`). */
  title: string;
  /** Seulement si elle se lit sans réfléchir ; sinon vide. */
  line?: string;
  /** La phrase de `narration.json` dite sur la carte. */
  say?: string;
};

/** Une entrée de la carte de fin : une pastille, un libellé, une ligne de détail. */
export type EndItem = {dot: string; label: string; detail: string};

export type Ending = {
  title: string;
  items: EndItem[];
  /** Le cartouche bleu en signature. */
  footer?: string;
  /** La phrase de `narration.json` dite sur la carte. */
  say?: string;
};

/** Une phrase placée dans la vidéo, à l'horloge du rendu : ce que `<Voice>` et `<Subtitles>` jouent. */
export type Spoken = {
  id: string;
  /** Où elle est dite : `intro`, `outro`, ou le nom de sa scène. */
  where: string;
  at: number;
  duration: number;
  /** Le chemin servi par `staticFile()` ; `null` tant que la voix n'est qu'estimée. */
  file: string | null;
  cues: SubtitleCue[];
};

export type TrainingPlanInput = {
  fps: number;
  output: Size;
  budget: Budget;
  cards: Cards;
  hook: Hook;
  end: Ending;
  voice: Voice;
  /** Absente par défaut : une formation se suit à la voix. Présente, elle joue bas, sous la voix. */
  music?: MusicCue;
  stage: Stage;
  timeline: Timeline;
};

export type TrainingPlan = TrainingPlanInput & {
  /** Toutes les phrases, dans l'ordre où on les entend. */
  spoken: Spoken[];
};

/** La durée de la vidéo, cartes comprises. */
export const durationOf = (plan: TrainingPlanInput) => cardsDuration(plan.cards) + plan.timeline.duration;

/** L'action démarre sous la carte-titre qui s'efface. */
export const actionStartOf = (cards: Cards) => cards.intro - cards.fade;

/** Les phrases du plan, ramenées à l'horloge du rendu : la carte-titre, chaque scène, la carte de fin. */
export const spokenOf = (plan: TrainingPlanInput): Spoken[] => {
  const {voice, cards, hook, end, timeline} = plan;
  const actionStart = actionStartOf(cards);
  const place = (id: string, where: string, at: number): Spoken => {
    const line = voice.line(id);
    return {id, where, at, duration: line.duration, file: line.file, cues: line.cues};
  };
  return [
    ...(hook.say ? [place(hook.say, 'intro', CARD_SAY_AT)] : []),
    ...timeline.says.map((say) => place(say.id, say.scene, actionStart + say.at)),
    ...(end.say ? [place(end.say, 'outro', actionStart + timeline.duration + CARD_SAY_AT)] : []),
  ];
};

/**
 * Le plan, ou une erreur qui liste tout ce qui cloche, avec la seconde. Le studio
 * affiche l'erreur, le rendu s'arrête avant de commencer.
 */
export const assertPlan = (input: TrainingPlanInput): TrainingPlan => {
  const plan = {...input, spoken: spokenOf(input)};
  const issues = lintPlan(plan);
  if (issues.length > 0) {
    const plural = issues.length > 1 ? 's' : '';
    const seconds = (value: number) => `${value.toFixed(1).replace('.', ',')} s`;
    throw new Error(
      `Montage refusé, ${issues.length} problème${plural} :\n` +
        issues.map((issue) => `  – [${seconds(issue.at)}] ${issue.message}`).join('\n')
    );
  }
  return plan;
};
