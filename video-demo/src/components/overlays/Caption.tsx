import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {fadeWindow} from '../../animation';
import {COLORS, SAFE, SANS, SPACE, TYPE} from '../../brand';

/**
 * L'encart : la phrase qui nomme l'action en cours, posée **en haut**, sur le fond,
 * jamais sur l'écran — en navy, comme un titre du site. Il apparaît et disparaît dans
 * un fondu flouté, court — plusieurs encarts se succèdent sur une même scène, c'est
 * ce qui donne le rythme.
 *
 * `dot` ajoute une pastille de la couleur dont on parle : l'encre rouge d'une note
 * fournisseur, le bleu d'une note interne. La phrase dit la couleur, la pastille la
 * montre — jamais la couleur seule.
 */
export const Caption: React.FC<{
  text: React.ReactNode;
  from: number;
  to: number;
  dot?: string;
  top?: number;
}> = ({text, from, to, dot, top = SAFE.y + SPACE.s32}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const opacity = fadeWindow(t, from, to, 0.35, 0.3);
  if (opacity <= 0.001) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.x,
        right: SAFE.x,
        top,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: SPACE.s16,
        opacity,
        filter: `blur(${(1 - opacity) * 10}px)`,
        transform: `translateY(${(1 - opacity) * 10}px)`,
      }}
    >
      {dot ? (
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: dot,
            boxShadow: `0 0 0 6px ${dot}26`,
            flex: 'none',
          }}
        />
      ) : null}
      <span
        style={{
          fontFamily: SANS,
          ...TYPE.caption,
          color: COLORS.navy,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </span>
    </div>
  );
};
