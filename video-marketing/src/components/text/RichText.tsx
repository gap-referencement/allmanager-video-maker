import React from 'react';
import type {Token} from '../../text/markup';
import {tokensOf} from '../../text/markup';

export {plainText, tokensOf} from '../../text/markup';
export type {Token};

/** `**mots forts**` en 700, le reste à la graisse du conteneur ; `\n` coupe la ligne. */
export const RichText: React.FC<{text: string; boldWeight?: number}> = ({text, boldWeight = 700}) => {
  const tokens = tokensOf(text);
  return (
    <>
      {tokens.map((token, i) =>
        token.lineBreak ? (
          <br key={i} />
        ) : (
          <React.Fragment key={i}>
            {i > 0 && !tokens[i - 1].lineBreak ? ' ' : ''}
            <span style={{fontWeight: token.bold ? boldWeight : undefined}}>{token.text}</span>
          </React.Fragment>
        )
      )}
    </>
  );
};
