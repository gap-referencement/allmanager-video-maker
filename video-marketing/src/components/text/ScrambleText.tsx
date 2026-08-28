import React from 'react';
import {phase} from '../../animation';
import {plainText, tokensOf} from '../../text/markup';

/**
 * Un texte qui **s'écrit** : les caractères apparaissent de gauche à droite, avec une
 * frange de quelques lettres qui s'opacifient devant la frappe — de vraies lettres,
 * jamais des glyphes brouillés (essayé, refusé : « les lettres se transforment »). La
 * sortie est le mouvement inverse, de la fin vers le début. La mise en page est celle
 * du texte complet dès le premier frame (les caractères à venir sont invisibles mais
 * occupent leur place) : rien ne se réorganise pendant la frappe.
 *
 * `pIn` et `pOut` sont des progressions 0..1 ; `scrambleIn`/`scrambleOut` les
 * calculent depuis les secondes.
 */
const FRONTIER = 4;

/** Le temps que met un texte à se décoder : 0,3 s + 8 ms par caractère, au plus 1 s. */
export const scrambleDuration = (text: string) => Math.min(1, 0.3 + plainText(text).length * 0.008);

export const scrambleIn = (t: number, from: number, text: string) => phase(t, from, scrambleDuration(text));

export const scrambleOut = (t: number, to: number, dur = 0.4) => phase(t, to - dur, dur);

type CharState = 'shown' | 'scrambled' | 'hidden';

const stateOf = (i: number, n: number, pIn: number, pOut: number): CharState => {
  const resolved = Math.floor(pIn * (n + FRONTIER)) - FRONTIER;
  const kept = n - Math.floor(pOut * (n + FRONTIER)) + FRONTIER;
  if (i >= kept || i >= resolved + FRONTIER) {
    return 'hidden';
  }
  if (i >= resolved || i >= kept - FRONTIER) {
    return 'scrambled';
  }
  return 'shown';
};

export const ScrambleText: React.FC<{
  text: string;
  pIn: number;
  pOut?: number;
  boldWeight?: number;
}> = ({text, pIn, pOut = 0, boldWeight = 700}) => {
  const tokens = tokensOf(text);
  const starts: number[] = [];
  const total = tokens.reduce((sum, token) => {
    starts.push(sum);
    return sum + (token.lineBreak ? 0 : token.text.length + 1);
  }, 0);
  return (
    <>
      {tokens.map((token, k) => {
        if (token.lineBreak) {
          return <br key={k} />;
        }
        const chars = [...token.text, ' '];
        const start = starts[k];
        return (
          <span key={k} style={{fontWeight: token.bold ? boldWeight : undefined, whiteSpace: 'pre-wrap'}}>
            {chars.map((char, j) => {
              const i = start + j;
              const state = stateOf(i, total, pIn, pOut);
              if (state === 'hidden') {
                return (
                  <span key={j} style={{visibility: 'hidden'}}>
                    {char}
                  </span>
                );
              }
              if (state === 'scrambled') {
                return (
                  <span key={j} style={{opacity: 0.35}}>
                    {char}
                  </span>
                );
              }
              return <span key={j}>{char}</span>;
            })}
          </span>
        );
      })}
    </>
  );
};
