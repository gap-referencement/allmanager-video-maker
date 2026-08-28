import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp01, easeIn, easeOut} from '../../animation';
import {COLORS, GRADIENT} from '../../brand';
import type {ToneCue} from '../../montage';

/**
 * Le fond de toute la vidéo, posé à la racine et jamais dans une `<Sequence>` : le
 * blanc du site, traversé d'une large nappe diagonale — le bleu du site en haut à
 * droite, le cyan vers le bas à gauche — qui dérive lentement : l'image n'est jamais
 * figée. Les chapitres `navy` posent le navy éclairé de bleu.
 *
 * Le passage d'un ton à l'autre est un cercle qui monte du bas du cadre : il est
 * dessiné par `<ToneWipe>`, PAR-DESSUS les chapitres, le temps de la transition ;
 * `<Backdrop>` ne fait que tenir le ton une fois le cercle passé.
 */
const OPEN = {lead: 0.45, dur: 0.75};
const CLOSE = {lead: 0.35, dur: 0.75};
const REVEAL_RADIUS = 1600;

const wipes = (tones: ToneCue[], t: number) =>
  tones
    .filter((cue) => cue.tone === 'navy')
    .map((cue) => {
      const from = Math.max(0, cue.from - OPEN.lead);
      return {
        opening: cue.from <= 0 ? 1 : easeOut(clamp01((t - from) / OPEN.dur)),
        closing: easeIn(clamp01((t - (cue.to - CLOSE.lead)) / CLOSE.dur)),
      };
    });

const Light: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => {
  const driftX = Math.sin(t * 0.23) * 60;
  const driftY = Math.cos(t * 0.19) * 44;
  return (
    <AbsoluteFill style={{background: COLORS.card, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: width * 0.8 + driftX,
          top: height * 0.46 + driftY,
          width: width * 1.25,
          height: height * 0.7,
          transform: 'translate(-50%, -50%) rotate(38deg)',
          background: `radial-gradient(ellipse at 62% 48%, ${COLORS.blue} 0%, ${COLORS.blue} 24%, ${COLORS.blueMid} 44%, ${COLORS.cyan} 66%, transparent 82%)`,
          filter: 'blur(26px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: width * 0.42 - driftX * 0.5,
          top: height * 0.98 + driftY * 0.4,
          width: width * 0.7,
          height: height * 0.55,
          transform: 'translate(-50%, -50%) rotate(28deg)',
          background: `radial-gradient(ellipse at center, ${COLORS.cyan} 0%, ${COLORS.sky} 45%, transparent 72%)`,
          filter: 'blur(24px)',
          opacity: 0.95,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: width * 0.92,
          top: height * 0.96,
          width: width * 0.5,
          height: height * 0.6,
          transform: 'translate(-50%, -50%)',
          background: `radial-gradient(ellipse at center, ${COLORS.card} 0%, ${COLORS.card}CC 35%, transparent 70%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: width * 0.08,
          top: height * 0.08,
          width: width * 0.5,
          height: height * 0.5,
          transform: 'translate(-50%, -50%)',
          background: `radial-gradient(ellipse at center, ${COLORS.lavender} 0%, transparent 70%)`,
          opacity: 0.6,
        }}
      />
    </AbsoluteFill>
  );
};

const Navy: React.FC<{width: number; height: number}> = ({width, height}) => (
  <AbsoluteFill style={{background: GRADIENT.navy}}>
    <div
      style={{
        position: 'absolute',
        left: width * 0.15,
        top: height * 0.1,
        width: width * 0.9,
        height: height * 0.9,
        transform: 'translate(-50%, -50%)',
        background: `radial-gradient(ellipse at center, ${COLORS.blue}66 0%, transparent 70%)`,
      }}
    />
  </AbsoluteFill>
);

export const Backdrop: React.FC<{tones: ToneCue[]}> = ({tones}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const navy = wipes(tones, t).some((w) => w.opening >= 1 && w.closing < 1);
  return (
    <AbsoluteFill>
      <Light t={t} width={width} height={height} />
      {navy ? <Navy width={width} height={height} /> : null}
    </AbsoluteFill>
  );
};

/** Le cercle de transition, par-dessus les chapitres : le navy qui monte, puis le clair qui revient. */
export const ToneWipe: React.FC<{tones: ToneCue[]}> = ({tones}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  return (
    <>
      {wipes(tones, t).map((w, i) => {
        if (w.opening > 0 && w.opening < 1) {
          return (
            <AbsoluteFill key={`open-${i}`} style={{clipPath: `circle(${w.opening * REVEAL_RADIUS}px at 50% 100%)`}}>
              <Navy width={width} height={height} />
            </AbsoluteFill>
          );
        }
        if (w.closing > 0 && w.closing < 1) {
          return (
            <AbsoluteFill key={`close-${i}`} style={{clipPath: `circle(${w.closing * REVEAL_RADIUS}px at 20% 100%)`}}>
              <Light t={t} width={width} height={height} />
            </AbsoluteFill>
          );
        }
        return null;
      })}
    </>
  );
};
