import {DURATION, readingTime} from '../animation';
import {plainText} from '../text/markup';
import type {HeadlineCue, PlacedChapter, Timeline} from './chapters';
import type {Budget} from './formats';

/**
 * Le lint d'un montage : ce qu'un spectateur remarque à la première vision et qu'un
 * monteur, qui connaît sa vidéo par cœur, ne voit plus. Il refuse le rendu :
 *
 *   – la vidéo dépasse le budget de son genre ;
 *   – un titre part avant d'avoir pu être lu, ou ne tient pas sur deux lignes ;
 *   – une pilule ne tient pas sur une ligne ;
 *   – deux titres en même temps (ils s'écriraient l'un sur l'autre) ;
 *   – un chapitre trop court pour être vu, ou trop long pour une seule idée ;
 *   – un temps mort : rien à lire, rien à regarder — ni titre, ni pilule qui arrive, ni
 *     coche, ni geste, ni mise en avant, ni appareil qui entre ou sort.
 */
export type Issue = {at: number; message: string};

export type LintOptions = {
  budget: Budget;
  deadTime?: number;
  minChapter?: number;
  maxChapter?: number;
  maxHeadlineLength?: number;
  maxCalloutLength?: number;
  actSpan?: number;
};

const EPSILON = 0.05;

const exitTail = (chapter: PlacedChapter) =>
  chapter.exit.kind === 'slide' || chapter.exit.kind === 'fade' ? (chapter.exit.dur ?? DURATION.exit) : 0;
const seconds = (value: number) => `${value.toFixed(1).replace('.', ',')} s`;

type Interval = {from: number; to: number};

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

export const lintTimeline = (timeline: Timeline, options: LintOptions): Issue[] => {
  const {
    budget,
    deadTime = 1.5,
    minChapter = 2,
    maxChapter = 24,
    maxHeadlineLength = 100,
    maxCalloutLength = 40,
    actSpan = 1,
  } = options;
  const issues: Issue[] = [];

  if (timeline.duration > budget.max) {
    const steps = timeline.chapters.map((c) => `${c.name} : ${seconds(c.duration)}`).join(' · ');
    issues.push({
      at: 0,
      message:
        `Vidéo de ${seconds(timeline.duration)} : le budget « ${budget.name} » plafonne à ${seconds(budget.max)}` +
        ` (cible ${seconds(budget.target)}). Couper un chapitre, pas accélérer. Chapitres — ${steps}.`,
    });
  }

  for (const chapter of timeline.chapters) {
    if (chapter.duration < minChapter) {
      issues.push({
        at: chapter.start,
        message: `Chapitre « ${chapter.name} » : ${seconds(chapter.duration)}, trop court pour être vu (${seconds(minChapter)} minimum).`,
      });
    }
    if (chapter.duration > maxChapter) {
      issues.push({
        at: chapter.start,
        message: `Chapitre « ${chapter.name} » : ${seconds(chapter.duration)}, trop long pour une seule idée (${seconds(maxChapter)} maximum) — le couper en deux.`,
      });
    }
  }

  const headlines = [...timeline.headlines].sort((a, b) => a.from - b.from);
  let reach: HeadlineCue | undefined;
  headlines.forEach((headline) => {
    const shown = headline.to - headline.from;
    const needed = readingTime(headline.text);
    const plain = plainText(headline.text);
    if (shown + EPSILON < needed) {
      issues.push({
        at: headline.from,
        message: `Titre « ${plain} » affiché ${seconds(shown)} : il faut ${seconds(needed)} pour le lire.`,
      });
    }
    if (plain.length > maxHeadlineLength) {
      issues.push({
        at: headline.from,
        message: `Titre « ${plain} » : ${plain.length} caractères, il ne tient pas sur deux lignes (${maxHeadlineLength} max).`,
      });
    }
    if (reach && headline.from < reach.to - EPSILON) {
      issues.push({
        at: headline.from,
        message: `Deux titres en même temps : « ${plainText(reach.text)} » jusqu'à ${seconds(reach.to)}, « ${plain} » dès ${seconds(headline.from)}.`,
      });
    }
    if (!reach || headline.to > reach.to) {
      reach = headline;
    }
  });

  for (const callout of timeline.callouts) {
    if (callout.text.length > maxCalloutLength) {
      issues.push({
        at: callout.from,
        message: `Pilule « ${callout.text} » : ${callout.text.length} caractères, elle ne tient pas sur une ligne (${maxCalloutLength} max).`,
      });
    }
    if (callout.to - callout.from < 1.5) {
      issues.push({
        at: callout.from,
        message: `Pilule « ${callout.text} » affichée ${seconds(callout.to - callout.from)} : on n'a pas le temps de la voir.`,
      });
    }
  }

  const alive: Interval[] = [
    ...headlines,
    ...timeline.reads,
    ...timeline.callouts.map((c) => ({from: c.from, to: c.from + 1.2})),
    ...timeline.callouts
      .filter((c) => c.check !== undefined)
      .map((c) => ({from: c.check as number, to: (c.check as number) + 0.8})),
    ...timeline.checklists.flatMap((c) => c.items.map((item) => ({from: item.at, to: item.at + 0.8}))),
    ...timeline.iconLists.flatMap((c) => c.items.map((item) => ({from: item.at, to: item.at + 1.2}))),
    ...timeline.acts.map((at) => ({from: at, to: at + actSpan})),
    ...timeline.chapters.flatMap((c) => [
      {from: c.start, to: c.start + (c.enter.kind === 'cut' ? 0 : (c.enter.dur ?? DURATION.slide))},
      {from: c.start + c.duration, to: c.start + c.duration + exitTail(c)},
    ]),
    ...timeline.chapters.flatMap((c) => c.focus.map((f) => ({from: c.start + f.from, to: c.start + f.from + 1}))),
    ...timeline.chapters.flatMap((c) =>
      c.zoom
        .filter((k) => !k.drift && (k.ease ?? DURATION.zoomEase) > 0)
        .map((k) => ({
          from: c.start + k.at - (k.ease ?? DURATION.zoomEase),
          to: c.start + k.at,
        }))
    ),
  ];
  for (const gap of gapsIn(0, timeline.duration, alive)) {
    const length = gap.to - gap.from;
    if (length > deadTime) {
      issues.push({
        at: gap.from,
        message:
          `Rien à lire ni à regarder pendant ${seconds(length)} à partir de ${seconds(gap.from)} : un temps mort.` +
          ` Le couper, lui donner un titre, ou déclarer le geste qui s'y joue (\`acts\`).`,
      });
    }
  }

  return issues.sort((a, b) => a.at - b.at);
};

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
