import type React from 'react';
import type {SocialFormat} from './formats';

/**
 * Ce qu'un `videos/<slug>/social.tsx` doit exporter : les propositions d'images de
 * contexte de cette vidéo. Trois, dans les trois formats, font les neuf fichiers que la
 * page de suivi propose.
 */
export type SocialProposition = {
  /** `a`, `b`, `c` — il nomme les fichiers : `a-linkedin.png`. */
  key: string;
  /** Ce qu'elle est, dans la page : « La promesse ». */
  title: string;
  /** À quoi elle sert — la phrase qui aide à choisir entre les trois. */
  note: string;
  Image: React.FC<SocialImageProps>;
};

/**
 * Le titre et la note voyagent avec le format dans les `defaultProps` de la composition :
 * c'est par là que `scripts/render-social.mjs` les relit **hors du bundle**, sans avoir à
 * exécuter un fichier qui importe React. L'image, elle, n'a besoin que du format.
 */
export type SocialImageProps = {
  format: SocialFormat;
  title?: string;
  note?: string;
};

export type SocialModule = {SOCIAL: SocialProposition[]};
