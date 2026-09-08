/**
 * Les trois formats d'une image de contexte.
 *
 * Ce ne sont pas trois exports d'une même composition : une miniature YouTube est lue à
 * 210 px de large dans un fil, elle porte donc moins de mots et plus gros que l'image
 * LinkedIn, et le format vertical redit le propos de haut en bas. Chaque proposition les
 * compose séparément — `format` lui dit lequel elle est en train de dessiner.
 *
 * Les tailles sont celles de `video-tracker/shared.mjs`, qui les affiche dans la page.
 */
export const SOCIAL_FORMATS = {
  /** Le fil LinkedIn et les aperçus de lien (Open Graph). */
  linkedin: {label: 'LinkedIn', width: 1200, height: 630},
  /** Le plein écran d'un téléphone : stories, fil mobile. */
  mobile: {label: 'Mobile', width: 1080, height: 1920},
  /** La miniature d'une vidéo YouTube. */
  youtube: {label: 'YouTube', width: 1280, height: 720},
} as const;

export type SocialFormat = keyof typeof SOCIAL_FORMATS;

export const SOCIAL_FORMAT_KEYS = Object.keys(SOCIAL_FORMATS) as SocialFormat[];

export const isSocialFormat = (value: string): value is SocialFormat => Object.hasOwn(SOCIAL_FORMATS, value);

/** Le seul format où le propos se lit de haut en bas. */
export const isPortrait = (format: SocialFormat) => SOCIAL_FORMATS[format].height > SOCIAL_FORMATS[format].width;
