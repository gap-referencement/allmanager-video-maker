import type {CameraKey} from './camera';
import type {Focus, Point, Rect, Size} from './framing';
import {centerOf, deviceFraming, toSource, zoomOn} from './framing';

/**
 * Où se pose un appareil dans la composition, et comment viser dedans. Un chapitre
 * écrit `const STAGE = stageIn(SCREEN, WINDOW.center)` et ne convertit plus rien.
 */
export type Stage = {
  screen: Size;
  rect: Rect;
  /** L'échelle de l'écran dans l'appareil. */
  scale: number;
  spot: (rect: Rect) => Rect;
  zoomOn: (x: number, y: number, scale: number) => Focus;
  focusOn: (rect: Rect, scale: number) => Focus;
  onScreen: (point: Point) => Point;
  centerOf: (rect: Rect) => Point;
  /** Un point de l'écran (pixels) en pixels de composition : là où une pilule se pose. */
  anchor: (point: Point) => Point;
  /** Un point au bord droit (ou gauche) d'une zone de l'écran, en pixels de composition. */
  beside: (rect: Rect, side?: 'left' | 'right', gap?: number) => Point;
};

export const stageIn = (screen: Size, rect: Rect): Stage => {
  const scale = rect.width / screen.width;
  const framing = deviceFraming(screen, {width: rect.width, height: rect.height});
  const onScreen = (point: Point): Point => ({x: point.x / screen.width, y: point.y / screen.height});
  const anchor = (point: Point): Point => ({x: rect.x + point.x * scale, y: rect.y + point.y * scale});
  return {
    screen,
    rect,
    scale,
    spot: (zone) => toSource(framing, zone),
    zoomOn: (x, y, s) => zoomOn(framing, x, y, s),
    focusOn: (zone, s) => zoomOn(framing, zone.x + zone.width / 2, zone.y + zone.height / 2, s),
    onScreen,
    centerOf: (zone) => onScreen(centerOf(zone)),
    anchor,
    beside: (zone, side = 'right', gap = 24) =>
      anchor({
        x: side === 'right' ? zone.x + zone.width + gap / scale : zone.x - gap / scale,
        y: zone.y + zone.height / 2,
      }),
  };
};

/** Une dérive : depuis `from`, la caméra pousse de 4 % jusqu'à `until`, sans changer de centre. */
export const drift = (focus: Focus, from: number, until: number): CameraKey => ({
  at: until,
  ease: until - from,
  drift: true,
  ...focus,
  scale: focus.scale * 1.04,
});

/**
 * Les placements d'une fenêtre de navigateur (ratio 16:10) et d'un téléphone dans un
 * cadre 1920×1080, sous la bande du titre. Un chapitre en choisit un et le passe à
 * `stageIn` ; un titre posé sur le côté prend la place laissée libre.
 */
export const windowAt = ({
  width,
  x,
  top,
  ratio = 16 / 10,
}: {
  width: number;
  x: number;
  top: number;
  ratio?: number;
}): Rect => ({
  x,
  y: top,
  width,
  height: Math.round(width / ratio),
});

export const WINDOW = {
  /** Sous un titre centré de deux lignes. */
  center: windowAt({width: 1160, x: 380, top: 250}),
  /** Le titre à gauche, la fenêtre à droite. */
  right: windowAt({width: 1140, x: 700, top: 180}),
  /** La fenêtre à gauche, une liste à droite. */
  left: windowAt({width: 1080, x: 100, top: 250}),
  /** Grande, sous un titre, pour un écran dense. */
  wide: windowAt({width: 1280, x: 320, top: 235}),
} as const;

/** Un téléphone (ratio 9:19,5) : sa hauteur fixe sa largeur. */
export const phoneAt = ({x, top, height}: {x: number; top: number; height: number}): Rect => ({
  x,
  y: top,
  width: Math.round(height * (9 / 19.5)),
  height,
});

export const PHONE = {
  center: phoneAt({x: 796, top: 250, height: 710}),
  /** Les deux voisins d'un carrousel, plus petits et floutés. */
  left: phoneAt({x: 395, top: 330, height: 600}),
  right: phoneAt({x: 1255, top: 330, height: 600}),
  /** Seul, grand, au centre du cadre. */
  hero: phoneAt({x: 770, top: 200, height: 800}),
} as const;
