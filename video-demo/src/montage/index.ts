/**
 * La mécanique d'un montage : des scènes nommées dont les temps se ramènent à
 * l'horloge de l'action, la conversion entre les pixels de l'écran montré et ceux de
 * la composition, et le lint qui refuse un montage qu'un spectateur remarquerait.
 * Que des données et des fonctions pures : un `plan.ts` n'importe que d'ici, de
 * `brand` et d'`audio`. Une vidéo importe depuis `'../../src/montage'`.
 *
 *   formats.ts   FRAME (les cadres), BUDGET (la durée de chaque genre), CARDS (les cartes)
 *   framing.ts   Rect, Focus — zoomOn, toSource, BAND, windowFor : poser l'écran, viser dedans
 *   stage.ts     stageFor(SCREEN, OUTPUT) → la scène d'une vidéo et ses conversions ; drift
 *   camera.ts    CameraKey, WIDE, framingAt : la caméra entre deux cadrages
 *   cursor.ts    CursorStep, cursorAt, assertCursor : le chemin du curseur
 *   scenes.ts    Scene → Timeline : cadrages, encarts, spotlights, gestes, puces
 *   lint.ts      assertTimeline : refuse un montage trop long, illisible ou avec des temps morts
 *   feature.ts   FeaturePlan : ce qu'un plan livre à <FeatureVideo> ; durationOf
 */
export * from './camera';
export * from './cursor';
export * from './feature';
export * from './formats';
export * from './framing';
export * from './lint';
export * from './scenes';
export * from './stage';
