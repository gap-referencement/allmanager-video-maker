import React from 'react';
import {COLORS, SANS} from '../../src/brand';
import {SOCIAL_FORMATS, SocialFrame, type SocialImageProps, type SocialProposition} from '../../src/social';

/**
 * Les miniatures YouTube de cette vidéo : trois propositions. `npm run social -- <slug>`
 * en sort les trois PNG, et la page de suivi les propose avec la vidéo.
 *
 * À réécrire pour chaque vidéo, comme le reste du dossier — ce qui est là montre
 * seulement la mécanique. Une miniature est lue à 210 px de large dans un fil : peu de
 * mots, très gros, et le nom de la fonctionnalité avant tout.
 */

const PAD = 64;
const TITLE = 92;

const Sujet: React.FC<SocialImageProps> = ({format}) => {
  const {width, height} = SOCIAL_FORMATS[format];
  return (
    <SocialFrame format={format}>
      <div
        style={{
          position: 'absolute',
          right: -width * 0.14,
          top: -height * 0.3,
          width: width * 0.62,
          height: width * 0.62,
          borderRadius: '50%',
          background: COLORS.lavender,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: PAD,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          gap: 28,
        }}
      >
        <div style={{fontSize: 32, fontWeight: 600, color: COLORS.action}}>Formation All Manager</div>
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: TITLE,
            lineHeight: 1.04,
            letterSpacing: '-0.02em',
            color: COLORS.navy,
            maxWidth: '70%',
          }}
        >
          Le sujet de la vidéo
        </div>
      </div>
    </SocialFrame>
  );
};

const Etapes: React.FC<SocialImageProps> = ({format}) => {
  /** À 210 px de large, plus de trois pilules ne se lisent pas. */
  const steps = ['Une étape', 'Une deuxième', 'Une troisième'];
  /** Deux surfaces secondaires seulement : ce sont les seules que les socles partagent. */
  const surfaces = [COLORS.lavender, COLORS.cyan];
  return (
    <SocialFrame format={format}>
      <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 12, background: COLORS.action}} />
      <div
        style={{
          position: 'absolute',
          inset: PAD,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 36,
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: TITLE,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: COLORS.navy,
          }}
        >
          Le sujet, en trois étapes
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 16}}>
          {steps.map((step, index) => (
            <span
              key={step}
              style={{
                background: surfaces[index % surfaces.length],
                color: COLORS.navy,
                borderRadius: 999,
                padding: '14px 30px',
                fontSize: 34,
                fontWeight: 600,
              }}
            >
              {step}
            </span>
          ))}
        </div>
      </div>
    </SocialFrame>
  );
};

const Ecran: React.FC<SocialImageProps> = ({format}) => (
  <SocialFrame format={format}>
    <div style={{position: 'absolute', inset: PAD, display: 'flex', flexDirection: 'column', gap: 32}}>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: TITLE * 0.72,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: COLORS.navy,
          maxWidth: '70%',
        }}
      >
        L’écran dont parle la vidéo
      </div>
      {/* L'écran se reconstitue ici, avec les briques de `src/erp` — jamais une capture. */}
      <div
        style={{
          flex: 1,
          background: COLORS.card,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 24,
          boxShadow: '0 24px 70px rgba(17, 35, 89, 0.14)',
        }}
      />
    </div>
  </SocialFrame>
);

export const SOCIAL: SocialProposition[] = [
  {key: 'a', title: 'Le sujet', note: 'Le nom de la fonctionnalité, en grand.', Image: Sujet},
  {key: 'b', title: 'Les étapes', note: 'Ce que la vidéo parcourt, en trois mots.', Image: Etapes},
  {key: 'c', title: 'L’écran', note: 'L’écran expliqué, en gros plan.', Image: Ecran},
];
