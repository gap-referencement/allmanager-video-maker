/** Les deux socles, et ce qui les distingue pour le suivi. */
export const KINDS = {
  demo: {dir: 'video-demo', label: 'Vidéo démo', command: '/video-demo', unit: 'scène'},
  marketing: {dir: 'video-marketing', label: 'Vidéo marketing', command: '/video-marketing', unit: 'chapitre'},
};

/**
 * brief    l'utilisateur répond aux questions et dépose ses médias
 * working  Claude fabrique (ou rend) — la page montre un loader et le journal
 * review   un brouillon est là : on relit, on commente, on valide
 * done     la vidéo finale est rendue et contrôlée
 */
export const PHASES = ['brief', 'working', 'review', 'done'];
export const PHASE_LABEL = {brief: 'Brief', working: 'Fabrication', review: 'Relecture', done: 'Finale'};

/**
 * Les images de contexte d'une vidéo : trois propositions, chacune composée dans les
 * trois formats. Ce n'est jamais un recadrage — une miniature YouTube est lue à 210 px
 * de large dans un fil, elle porte moins de mots et plus gros que l'image LinkedIn.
 */
export const IMAGE_FORMATS = {
  linkedin: {label: 'LinkedIn', width: 1200, height: 630},
  mobile: {label: 'Mobile', width: 1080, height: 1920},
  youtube: {label: 'YouTube', width: 1280, height: 720},
};
export const IMAGE_FORMAT_KEYS = Object.keys(IMAGE_FORMATS);
export const isImageFormat = (format) => Object.hasOwn(IMAGE_FORMATS, format);

/** Le fichier d'une image dans `public/<slug>/social/`. */
export const imageFileName = (key, format) => `${key}-${format}.png`;

/** Les deux réseaux pour lesquels Claude écrit des publications à la finale. */
export const CHANNELS = {
  linkedin: {label: 'LinkedIn', unit: 'post'},
  youtube: {label: 'YouTube', unit: 'contenu'},
};
export const CHANNEL_KEYS = Object.keys(CHANNELS);

export const SLUG_RE = /^[a-z0-9-]+$/;
export const isKind = (kind) => Object.hasOwn(KINDS, kind);
export const isSlug = (slug) => typeof slug === 'string' && SLUG_RE.test(slug);

export const unitName = (kind) => KINDS[kind]?.unit ?? 'chapitre';

const DIACRITICS = /[̀-ͯ]/g;

export const slugify = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const asciiFileName = (name) =>
  String(name ?? '')
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[-.]+|-+$/g, '');

/** « 1:02,4 » — un temps en secondes, lisible. */
export const fmtTime = (t) => {
  const s = Math.max(0, Number(t) || 0);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
};

export const fmtSeconds = (t) => `${(Number(t) || 0).toFixed(1).replace('.', ',')} s`;

export const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Le chapitre (démo : la scène) sous un instant du rendu, et le temps local dedans. */
export const chapterAt = (render, t) => {
  let found = null;
  for (const c of render?.chapters ?? []) if (t >= c.start - 0.001) found = c;
  return found ? {name: found.name, local: t - found.start} : null;
};
