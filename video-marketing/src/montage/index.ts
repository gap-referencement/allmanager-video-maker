/**
 * La mécanique d'un montage marketing : des chapitres bout à bout, ce qui s'y lit et
 * s'y regarde, les placements des appareils, et le lint qui refuse un montage qu'un
 * spectateur remarquerait. Que des données et des fonctions pures : un `plan.ts`
 * n'importe que d'ici et de `brand`. Une vidéo importe depuis `'../../src/montage'`.
 *
 *   formats.ts   FRAME (les cadres), BUDGET (la durée de chaque genre)
 *   chapters.ts  Chapter → Timeline : ce qui est rendu à la racine passe à l'horloge de la vidéo, ce qui vit dans un chapitre reste local
 *   focus.ts     FocusCue, focusStates : mettre en avant seulement des composants choisis
 *   lint.ts      assertTimeline : refuse un montage trop long, illisible ou avec des temps morts
 *   stage.ts     stageIn(SCREEN, rect), WINDOW, PHONE, drift : poser un appareil, viser dedans
 *   framing.ts   Rect, Point, Size, Focus, zoomOn, toSource, centerOf
 *   camera.ts    CameraKey, WIDE, framingAt : la caméra part du plan large
 *   cursor.ts    CursorStep, cursorAt, assertCursor
 *   plan.ts      MarketingPlan, durationOf
 */
export * from './camera';
export * from './chapters';
export * from './cursor';
export * from './focus';
export * from './formats';
export * from './framing';
export * from './lint';
export * from './plan';
export * from './stage';
