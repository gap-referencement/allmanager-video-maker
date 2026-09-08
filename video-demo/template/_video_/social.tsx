import React from 'react';
import {COLORS, SANS} from '../../src/brand';
import {SOCIAL_FORMATS, SocialFrame, isPortrait, type SocialImageProps, type SocialProposition} from '../../src/social';

/**
 * Les images de contexte de cette vidéo : trois propositions, chacune composée dans les
 * trois formats. `npm run social -- <slug>` en sort les neuf PNG, et la page de suivi
 * les propose avec la vidéo.
 *
 * À réécrire pour chaque vidéo, comme le reste du dossier — ce qui est là montre
 * seulement la mécanique : `format` dit lequel des trois on dessine, et on recompose
 * au lieu de recadrer. Une miniature YouTube est lue à 210 px de large dans un fil ;
 * elle porte moins de mots et plus gros que l'image LinkedIn.
 */

/** Le titre, à la taille du format. Le portrait respire, la miniature crie. */
const titleSize = (format: SocialImageProps['format']) => (format === 'mobile' ? 116 : format === 'youtube' ? 80 : 72);

/** La marge : un fil rogne les bords, on ne colle rien au bord. */
const pad = (format: SocialImageProps['format']) => (format === 'mobile' ? 72 : 64);

const Promesse: React.FC<SocialImageProps> = ({format}) => {
  const {width, height} = SOCIAL_FORMATS[format];
  const margin = pad(format);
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
          inset: margin,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: isPortrait(format) ? 'center' : 'flex-end',
          gap: 28,
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: titleSize(format),
            lineHeight: 1.04,
            letterSpacing: '-0.02em',
            color: COLORS.navy,
            maxWidth: isPortrait(format) ? '100%' : '58%',
          }}
        >
          Le titre de la vidéo, en une phrase
        </div>
        <div style={{fontSize: format === 'mobile' ? 42 : 26, fontWeight: 500, color: COLORS.text}}>
          Ce qu'elle promet, en une ligne.
        </div>
      </div>
    </SocialFrame>
  );
};

const Points: React.FC<SocialImageProps> = ({format}) => {
  const margin = pad(format);
  /** À 210 px de large, huit pilules ne se lisent pas : la miniature en garde quatre. */
  const points =
    format === 'youtube'
      ? ['Un point', 'Un deuxième', 'Un troisième', '+ 3 autres']
      : ['Un point', 'Un deuxième', 'Un troisième', 'Un quatrième', 'Un cinquième', 'Un sixième'];
  /** Deux surfaces secondaires seulement : ce sont les seules que les deux socles partagent. */
  const surfaces = [COLORS.lavender, COLORS.cyan];
  return (
    <SocialFrame format={format}>
      <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 12, background: COLORS.action}} />
      <div
        style={{
          position: 'absolute',
          inset: margin,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: format === 'mobile' ? 48 : 32,
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: titleSize(format) * 1.05,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: COLORS.navy,
          }}
        >
          Le chiffre qui résume
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: format === 'mobile' ? 20 : 14}}>
          {points.map((point, index) => (
            <span
              key={point}
              style={{
                background: surfaces[index % surfaces.length],
                color: COLORS.navy,
                borderRadius: 999,
                padding: format === 'mobile' ? '18px 38px' : '12px 26px',
                fontSize: format === 'mobile' ? 36 : format === 'youtube' ? 32 : 22,
                fontWeight: 600,
              }}
            >
              {point}
            </span>
          ))}
        </div>
      </div>
    </SocialFrame>
  );
};

const Ecran: React.FC<SocialImageProps> = ({format}) => {
  const margin = pad(format);
  return (
    <SocialFrame format={format}>
      <div
        style={{
          position: 'absolute',
          inset: margin,
          display: 'flex',
          flexDirection: 'column',
          gap: format === 'mobile' ? 56 : 32,
          justifyContent: isPortrait(format) ? 'center' : 'flex-start',
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: titleSize(format) * 0.72,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: COLORS.navy,
            maxWidth: isPortrait(format) ? '100%' : '62%',
          }}
        >
          L'écran dont parle la vidéo
        </div>
        {/* L'écran se reconstitue ici, avec les briques de `src/erp` — jamais une capture. */}
        <div
          style={{
            flex: isPortrait(format) ? 0 : 1,
            height: isPortrait(format) ? '46%' : undefined,
            background: COLORS.card,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 24,
            boxShadow: '0 24px 70px rgba(17, 35, 89, 0.14)',
          }}
        />
      </div>
    </SocialFrame>
  );
};

export const SOCIAL: SocialProposition[] = [
  {key: 'a', title: 'La promesse', note: 'Le titre en grand — celle qui ouvre un post.', Image: Promesse},
  {key: 'b', title: 'Les points', note: "L'étendue d'un coup d'œil, sans son.", Image: Points},
  {key: 'c', title: "L'écran", note: 'Un seul écran, en gros plan.', Image: Ecran},
];
