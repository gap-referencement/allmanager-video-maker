/**
 * La mécanique d'un montage : des scènes nommées dont les temps se ramènent à
 * l'horloge de l'action, la conversion entre les pixels de l'écran montré et ceux de
 * la composition, et le lint qui refuse un montage qu'un spectateur remarquerait.
 * Que des données et des fonctions pures : un `plan.ts` n'importe que d'ici, de
 * `brand`, de `voice` et d'`audio`. Une vidéo importe depuis `'../../src/montage'`.
 *
 *   formats.ts   FRAME (le cadre), BUDGET (trois minutes), CARDS, cardFor (la carte d'une phrase)
 *   framing.ts   Rect, Focus — zoomOn, toSource, BAND, SUBTITLES, windowFor : poser l'écran, viser dedans
 *   stage.ts     stageFor(SCREEN, OUTPUT) → la scène d'une vidéo et ses conversions
 *   camera.ts    CameraKey, WIDE, framingAt : la caméra entre deux cadrages
 *   cursor.ts    CursorStep, cursorAt, assertCursor : le chemin du curseur
 *   scenes.ts    Scene → Timeline : la phrase de chaque scène, ses cadrages, spotlights, gestes, puces
 *   lint.ts      lintPlan : refuse un montage trop long, une voix qui déborde, un temps mort
 *   training.ts  TrainingPlan : ce qu'un plan livre à <TrainingVideo> ; assertPlan, durationOf
 */
export * from './camera';
export * from './cursor';
export * from './formats';
export * from './framing';
export * from './lint';
export * from './scenes';
export * from './stage';
export * from './training';
