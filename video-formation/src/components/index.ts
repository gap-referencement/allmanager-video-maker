/**
 * Les briques visuelles d'une vidéo, un composant par fichier, et la vidéo de formation
 * qui les assemble. Une vidéo importe depuis `'../../src/components'`.
 *
 *   video/      TrainingVideo — la vidéo entière à partir d'un TrainingPlan et d'un écran
 *   identity/   Logo, TitleCard, EndCard — l'identité All Manager à l'écran
 *   surfaces/   Wallpaper, Window — le fond blanc à halos, la fenêtre flottante
 *   overlays/   Chip, Subtitles — la puce d'étape au-dessus de la fenêtre, les sous-titres dessous
 *   text/       Title
 *   buttons/    Badge — le cartouche du site
 *   focus/      Camera, Spotlight, Pulse, Cursor — ce qui guide le regard, dans la fenêtre
 *   sound/      Voice — la voix off, phrase par phrase ; Music — un lit éventuel sous la voix
 *
 * Un seul habillage, sur le blanc du site : la fenêtre flottante (Wallpaper + Window),
 * la puce en haut à gauche, les sous-titres en bas, une carte-titre et une carte de fin
 * (TitleCard + EndCard). Les formes sont celles du style guide du site — cartouches,
 * boutons, cartes, ombres.
 */
export * from './buttons/Badge';
export * from './focus/Camera';
export * from './focus/Cursor';
export * from './focus/Pulse';
export * from './focus/Spotlight';
export * from './identity/EndCard';
export * from './identity/Logo';
export * from './identity/TitleCard';
export * from './overlays/Chip';
export * from './overlays/Subtitles';
export * from './sound/Music';
export * from './sound/Voice';
export * from './surfaces/Wallpaper';
export * from './surfaces/Window';
export * from './text/Title';
export * from './video/TrainingVideo';
