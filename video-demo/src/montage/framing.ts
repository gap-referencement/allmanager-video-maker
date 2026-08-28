import {SAFE, SPACE, TYPE} from '../brand';

/**
 * L'écran montré (un écran reconstitué) est posé dans une fenêtre au milieu de la
 * composition. Tout ce qui le vise — cadrages, curseur, spotlights — se décrit dans
 * **ses** pixels ; ce fichier convertit vers la composition.
 *
 * Un seul rectangle pour tout le projet : `Rect`, `{x, y, width, height}`. En pixels
 * de l'écran dans un `layout.ts`, en fraction (0..1) de leur conteneur pour les
 * spotlights, les halos et le curseur.
 */

export type Point = {x: number; y: number};
export type Size = {width: number; height: number};
export type Rect = Point & Size;

/** Un cadrage : l'échelle, et le centre visé en fraction (0..1) de la fenêtre de la caméra. */
export type Focus = {scale: number; cx: number; cy: number};

export type Framing = {
  /** Taille de l'écran source, dans ses propres pixels. */
  source: Size;
  /** Où il est posé, en pixels de composition. */
  card: Rect;
  /** Taille de la composition. */
  frame: Size;
  /** Hauteur réservée en haut (bandeau de marque) : l'écran ne passe jamais dessous. */
  headerHeight: number;
  /** Hauteur réservée en bas (bande de sous-titre) : l'écran ne passe jamais dessous non plus. */
  footerHeight: number;
};

/**
 * Borne le centre d'un cadrage pour que l'écran couvre toujours la zone entre le
 * bandeau et la bande de sous-titre. Sans cette borne, viser une zone haute ou basse
 * de l'écran fait entrer du fond vide dans l'image.
 */
const clampAxis = (
  point: number,
  start: number,
  size: number,
  bounds: {from: number; to: number},
  frameSize: number,
  scale: number
) => {
  const middle = frameSize / 2;
  const center = (start + point * size) / frameSize;
  const maxOffset = bounds.from - middle - (start - middle) * scale;
  const minOffset = bounds.to - middle - (start + size - middle) * scale;
  const lowest = 0.5 - maxOffset / (frameSize * scale);
  const highest = 0.5 - minOffset / (frameSize * scale);
  if (lowest > highest) {
    return (start + size / 2) / frameSize;
  }
  return Math.min(Math.max(center, lowest), highest);
};

/** Un cadrage sur un point de l'écran (en pixels source), à une échelle donnée. */
export const zoomOn = (framing: Framing, x: number, y: number, scale: number): Focus => ({
  scale,
  cx: clampAxis(
    x / framing.source.width,
    framing.card.x,
    framing.card.width,
    {from: 0, to: framing.frame.width},
    framing.frame.width,
    scale
  ),
  cy: clampAxis(
    y / framing.source.height,
    framing.card.y,
    framing.card.height,
    {from: framing.headerHeight, to: framing.frame.height - framing.footerHeight},
    framing.frame.height,
    scale
  ),
});

/** Un rectangle de l'écran (pixels) en fraction de l'écran — ce que `<Spotlight>` et `<Pulse>` posés dans la fenêtre attendent. */
export const toSource = (framing: Framing, rect: Rect): Rect => ({
  x: rect.x / framing.source.width,
  y: rect.y / framing.source.height,
  width: rect.width / framing.source.width,
  height: rect.height / framing.source.height,
});

/**
 * La bande des encarts, au-dessus de la fenêtre flottante : l'encart centré sur la
 * première ligne, la puce d'étape sur la seconde, à gauche. La fenêtre commence sous
 * elle — `windowFor(…, {top: BAND.height})` — et rien ne se pose jamais sur l'écran.
 */
export const BAND = (() => {
  const captionTop = SAFE.y + SPACE.s32;
  const captionLine = Math.round(TYPE.caption.fontSize * TYPE.caption.lineHeight);
  const chipTop = captionTop + captionLine + SPACE.s12;
  const chipLine = Math.round(TYPE.label.fontSize * TYPE.label.lineHeight) + SPACE.s8 * 2 + 2;
  return {captionTop, chipTop, height: chipTop + chipLine + SPACE.s16} as const;
})();

/**
 * La fenêtre flottante qui porte l'écran : la plus grande qui tienne dans le cadre, au
 * ratio de l'écran, entre la bande des encarts et la zone sûre du bas, centrée. Si le
 * ratio de l'écran laisse le cadre à moitié vide — un écran 16:9 pour un cadre
 * vertical — elle refuse : on recompose l'écran (une autre `SCREEN`), jamais en
 * l'étirant ni en zoomant en permanence.
 */
export const windowFor = (
  screen: Size,
  frame: Size,
  {top, bottom = SAFE.y, minCoverage = 0.5}: {top: number; bottom?: number; minCoverage?: number}
): Rect => {
  const maxWidth = frame.width - SAFE.x * 2;
  const maxHeight = frame.height - top - bottom;
  const ratio = screen.width / screen.height;
  const width = Math.min(maxWidth, Math.round(maxHeight * ratio));
  const height = Math.round(width / ratio);
  const coverage = (width * height) / (frame.width * frame.height);
  if (coverage < minCoverage) {
    throw new Error(
      `L'écran ${screen.width}×${screen.height} (ratio ${ratio.toFixed(2)}) ne couvrirait que` +
        ` ${Math.round(coverage * 100)} % du cadre ${frame.width}×${frame.height} (minimum ${Math.round(minCoverage * 100)} %).` +
        ` Recomposer l'écran au ratio du cadre (${frame.width}×${frame.height}).`
    );
  }
  return {
    x: Math.round((frame.width - width) / 2),
    y: top + Math.round((maxHeight - height) / 2),
    width,
    height,
  };
};

/** Le `Framing` d'un écran posé dans sa fenêtre : la caméra cadre DANS la fenêtre, qui ne bouge pas. */
export const windowFraming = (screen: Size, win: Rect): Framing => ({
  source: screen,
  card: {x: 0, y: 0, width: win.width, height: win.height},
  frame: {width: win.width, height: win.height},
  headerHeight: 0,
  footerHeight: 0,
});
