/**
 * Un seul rectangle pour tout le projet : `Rect`, `{x, y, width, height}`. En pixels
 * d'un écran reconstitué dans un `layout.ts`, en pixels de composition pour placer un
 * appareil, en fraction (0..1) de leur conteneur pour les spotlights et le curseur.
 */
export type Point = {x: number; y: number};
export type Size = {width: number; height: number};
export type Rect = Point & Size;

/** Un cadrage : l'échelle, et le centre visé en fraction (0..1) de la fenêtre de la caméra. */
export type Focus = {scale: number; cx: number; cy: number};

export type Framing = {
  source: Size;
  card: Rect;
  frame: Size;
  headerHeight: number;
  footerHeight: number;
};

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

/** Un cadrage sur un point de l'écran (pixels source), borné pour que l'écran couvre toujours la fenêtre. */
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

/** Un rectangle de l'écran (pixels) en fraction de l'écran. */
export const toSource = (framing: Framing, rect: Rect): Rect => ({
  x: rect.x / framing.source.width,
  y: rect.y / framing.source.height,
  width: rect.width / framing.source.width,
  height: rect.height / framing.source.height,
});

/** Le `Framing` d'un écran posé dans un appareil : la caméra cadre DANS l'appareil, qui ne bouge pas. */
export const deviceFraming = (screen: Size, viewport: Size): Framing => ({
  source: screen,
  card: {x: 0, y: 0, width: viewport.width, height: viewport.height},
  frame: {width: viewport.width, height: viewport.height},
  headerHeight: 0,
  footerHeight: 0,
});

/** Le centre d'un rectangle. */
export const centerOf = (rect: Rect): Point => ({x: rect.x + rect.width / 2, y: rect.y + rect.height / 2});
