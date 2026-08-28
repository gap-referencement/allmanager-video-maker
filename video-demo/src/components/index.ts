/**
 * Les briques visuelles d'une vidéo, un composant par fichier, et la vidéo
 * « fonctionnalité » qui les assemble. Une vidéo importe depuis `'../../src/components'`.
 *
 *   video/      FeatureVideo — la vidéo entière à partir d'un FeaturePlan et d'un écran
 *   identity/   Logo, TitleCard, EndCard — l'identité All Manager à l'écran
 *   surfaces/   Wallpaper, Window — le fond blanc à halos, la fenêtre flottante
 *   overlays/   Caption, Chip — l'encart et la puce d'étape, dans la bande au-dessus de la fenêtre
 *   text/       Title
 *   buttons/    Badge — le cartouche du site
 *   focus/      Camera, Spotlight, Pulse, Cursor — ce qui guide le regard, dans la fenêtre
 *   sound/      Music — la musique de fond, du catalogue `src/audio/`
 *
 * Un seul habillage, sur le blanc du site : la fenêtre flottante (Wallpaper + Window),
 * l'encart en haut et la puce à gauche (Caption + Chip), une carte-titre et une carte
 * de fin (TitleCard + EndCard). Les formes sont celles du style guide du site —
 * cartouches, boutons, cartes, ombres.
 */
export * from './buttons/Badge';
export * from './focus/Camera';
export * from './focus/Cursor';
export * from './focus/Pulse';
export * from './focus/Spotlight';
export * from './identity/EndCard';
export * from './identity/Logo';
export * from './identity/TitleCard';
export * from './overlays/Caption';
export * from './overlays/Chip';
export * from './sound/Music';
export * from './surfaces/Wallpaper';
export * from './surfaces/Window';
export * from './text/Title';
export * from './video/FeatureVideo';
