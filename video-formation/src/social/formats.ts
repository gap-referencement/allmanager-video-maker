/**
 * Le format d'une image de contexte. Les vidéos de formation ne sortent que sur YouTube :
 * il n'y en a qu'un, la miniature — lue à 210 px de large dans un fil, elle porte peu de
 * mots, et gros. `format` reste passé à chaque proposition, comme dans les autres socles.
 *
 * La taille est celle de `video-tracker/shared.mjs`, qui l'affiche dans la page.
 */
export const SOCIAL_FORMATS = {
  /** La miniature d'une vidéo YouTube. */
  youtube: {label: 'YouTube', width: 1280, height: 720},
} as const;

export type SocialFormat = keyof typeof SOCIAL_FORMATS;

export const SOCIAL_FORMAT_KEYS = Object.keys(SOCIAL_FORMATS) as SocialFormat[];

export const isSocialFormat = (value: string): value is SocialFormat => Object.hasOwn(SOCIAL_FORMATS, value);
