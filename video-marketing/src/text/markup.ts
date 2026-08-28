/**
 * Le balisage minimal des textes de la vidéo : `**mots forts**` en gras, `\n` coupe la
 * ligne. Sans React ni Remotion — le lint d'un plan, le temps de lecture et les
 * composants s'en servent tous.
 */
export type Token = {text: string; bold: boolean; lineBreak?: boolean};

export const plainText = (text: string) => text.replace(/\*\*/g, '');

export const tokensOf = (text: string): Token[] => {
  const tokens: Token[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  for (const part of parts) {
    const bold = part.startsWith('**');
    const clean = bold ? part.slice(2, -2) : part;
    const lines = clean.split('\n');
    lines.forEach((line, l) => {
      if (l > 0) {
        tokens.push({text: '', bold: false, lineBreak: true});
      }
      for (const word of line.split(' ').filter((w) => w.length > 0)) {
        tokens.push({text: word, bold});
      }
    });
  }
  return tokens;
};
