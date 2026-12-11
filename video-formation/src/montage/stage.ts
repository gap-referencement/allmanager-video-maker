import type {Focus, Framing, Point, Rect, Size} from './framing';
import {BAND, SUBTITLES, toSource, windowFor, windowFraming, zoomOn} from './framing';

/**
 * La scène d'une vidéo : l'écran reconstitué posé dans sa fenêtre flottante, entre la
 * puce d'étape et la bande des sous-titres — et tout ce qu'il faut pour viser dedans. Un `plan.ts` l'obtient
 * en une ligne, `stageFor(SCREEN, OUTPUT)`, et n'écrit plus jamais une conversion.
 */
export type Stage = {
  /** L'écran reconstitué, dans ses pixels. */
  screen: Size;
  /** Le cadre de sortie. */
  output: Size;
  /** La fenêtre flottante, en pixels de composition. */
  win: Rect;
  framing: Framing;
  /** Où la puce d'étape se pose : au-dessus de la fenêtre, alignée sur son bord gauche. */
  chipPosition: Point;
  /** Un rectangle de l'écran (pixels) en fraction de l'écran — pour un spotlight ou un halo. */
  spot: (rect: Rect) => Rect;
  /** Un cadrage sur un point de l'écran (pixels), à une échelle donnée. */
  zoomOn: (x: number, y: number, scale: number) => Focus;
  /** Un cadrage centré sur une zone de l'écran. */
  focusOn: (rect: Rect, scale: number) => Focus;
  /** Un point de l'écran (pixels) en fraction de l'écran — ce que `<Cursor>` posé dans l'écran attend. */
  onScreen: (point: Point) => Point;
  /** Le centre d'une zone, en fraction de l'écran — là où le curseur clique. */
  centerOf: (rect: Rect) => Point;
};

export const stageFor = (screen: Size, output: Size): Stage => {
  const win = windowFor(screen, output, {top: BAND.height, bottom: SUBTITLES.height});
  const framing = windowFraming(screen, win);
  const onScreen = (point: Point): Point => ({x: point.x / screen.width, y: point.y / screen.height});
  return {
    screen,
    output,
    win,
    framing,
    chipPosition: {x: win.x, y: BAND.chipTop},
    spot: (rect) => toSource(framing, rect),
    zoomOn: (x, y, scale) => zoomOn(framing, x, y, scale),
    focusOn: (rect, scale) => zoomOn(framing, rect.x + rect.width / 2, rect.y + rect.height / 2, scale),
    onScreen,
    centerOf: (rect) => onScreen({x: rect.x + rect.width / 2, y: rect.y + rect.height / 2}),
  };
};
