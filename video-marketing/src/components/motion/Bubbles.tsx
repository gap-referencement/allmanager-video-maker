import type {CSSProperties} from 'react';
import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {Bubble, Drop} from '../../animation';
import {axisOf, clamp01, dropletAt, smoothstep, sourceShift, sourceStretch, targetSwell, wobble} from '../../animation';
import {COLORS} from '../../brand';

/**
 * Des bulles liquides : de grands ronds bleus, et une goutte qui se détache de l'un
 * pour rejoindre l'autre — comme dans la vidéo de référence, la bulle s'étire d'abord
 * vers sa cible (une poire), un lobe se forme au bout, le goulot s'amincit et casse,
 * la goutte vole, et la bulle d'arrivée se gonfle pour l'absorber. L'effet « goo »
 * (un flou puis un seuil sur l'alpha, en filtre SVG) fait les fusions ; l'étirement
 * et l'ondulation sont des transformations sur les ronds. Les étiquettes se dessinent
 * au-dessus, hors du filtre, pour rester nettes. Les temps sont locaux au chapitre.
 *
 * Une goutte : `at` → `at + dur`, en quatre temps — étirement, rupture, vol,
 * absorption (`src/animation/droplet.ts`, pur : `dropletAt` donne sa position à tout
 * instant, c'est là qu'un curseur qui la tire se pose).
 */
export type {Bubble, Drop};
const bubbleStyle = (
  bubble: Bubble,
  scale: number,
  stretch: number,
  angle: number,
  shift: {x: number; y: number},
  background: string
): CSSProperties => ({
  position: 'absolute',
  left: bubble.x - bubble.r,
  top: bubble.y - bubble.r,
  width: bubble.r * 2,
  height: bubble.r * 2,
  borderRadius: '50%',
  background,
  transform: `translate(${shift.x}px, ${shift.y}px) scale(${scale}) rotate(${angle}deg) scale(${1 + stretch}, ${1 - stretch * 0.45}) rotate(${-angle}deg)`,
});

export const Bubbles: React.FC<{
  bubbles: Bubble[];
  drops: Drop[];
  labels: React.ReactNode[];
  dropLabel?: React.ReactNode;
  at?: number;
  id?: string;
  background?: string;
}> = ({
  bubbles,
  drops,
  labels,
  dropLabel,
  at = 0,
  id = 'goo',
  background = `linear-gradient(150deg, ${COLORS.action} 0%, ${COLORS.navy} 170%)`,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const appear = (i: number) => {
    const p = clamp01((t - at - i * 0.1) / 0.4);
    return 1 + 0.1 * wobble(p, 1.5) - (1 - smoothstep(p));
  };
  const deformation = (i: number) => {
    let stretch = 0;
    let angle = 0;
    const shift = {x: 0, y: 0};
    for (const drop of drops) {
      if (drop.from === i) {
        const axis = axisOf(bubbles[drop.from], bubbles[drop.to]);
        const s = sourceStretch(drop, t);
        const move = sourceShift(drop, t) * bubbles[i].r;
        shift.x += axis.ux * move;
        shift.y += axis.uy * move;
        if (Math.abs(s) > Math.abs(stretch)) {
          stretch = s;
          angle = axis.angle;
        }
      }
      if (drop.to === i) {
        const axis = axisOf(bubbles[drop.to], bubbles[drop.from]);
        const s = targetSwell(drop, t);
        shift.x += axis.ux * s * 0.5 * bubbles[i].r;
        shift.y += axis.uy * s * 0.5 * bubbles[i].r;
        if (Math.abs(s) * 0.5 > Math.abs(stretch)) {
          stretch = s * 0.5;
          angle = axis.angle;
        }
      }
    }
    return {stretch, angle, shift};
  };
  const droplets = drops.map((drop) => dropletAt(bubbles, drop, t)).filter((d) => d.visible && d.r > 0.5);

  return (
    <>
      <svg style={{position: 'absolute', width: 0, height: 0}}>
        <defs>
          <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={27} result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 34 -14"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div style={{position: 'absolute', inset: 0, filter: `url(#${id})`}}>
        {bubbles.map((bubble, i) => {
          const {stretch, angle, shift} = deformation(i);
          return <div key={i} style={bubbleStyle(bubble, appear(i), stretch, angle, shift, background)} />;
        })}
        {droplets.map((d, i) => (
          <div
            key={`d${i}`}
            style={{
              position: 'absolute',
              left: d.x - d.r,
              top: d.y - d.r,
              width: d.r * 2,
              height: d.r * 2,
              borderRadius: '50%',
              background,
            }}
          />
        ))}
      </div>
      {bubbles.map((bubble, i) => (
        <div
          key={`l${i}`}
          style={{
            position: 'absolute',
            left: bubble.x - bubble.r,
            top: bubble.y - bubble.r,
            width: bubble.r * 2,
            height: bubble.r * 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: clamp01((t - at - i * 0.1) / 0.35),
          }}
        >
          {labels[i]}
        </div>
      ))}
      {dropLabel
        ? droplets.map((d, i) => (
            <div
              key={`dl${i}`}
              style={{
                position: 'absolute',
                left: d.x,
                top: d.y,
                transform: `translate(-50%, -50%) scale(${Math.min(1, d.r / 40)})`,
                opacity: clamp01(d.r / 30),
              }}
            >
              {dropLabel}
            </div>
          ))
        : null}
    </>
  );
};
