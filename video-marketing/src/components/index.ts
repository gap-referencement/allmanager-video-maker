/**
 * Les briques visuelles d'une vidéo marketing, un composant par fichier, et la vidéo
 * qui les assemble. Une vidéo importe depuis `'../../src/components'`.
 *
 *   video/        MarketingVideo — la vidéo entière à partir d'un MarketingPlan et de ses chapitres
 *   sound/        Music — la musique de fond, générée pour la vidéo
 *   surfaces/     Backdrop (le fond et ses tons), BrowserWindow, Phone
 *   text/         Headline (le titre d'un chapitre, mots forts en gras), RichText, ScrambleText (l'écriture lettre à lettre)
 *   identity/     Logo, LogoMark, Opening (le réseau d'ouverture), Closing (la signature), SectionCard (la carte d'une partie)
 *   overlays/     Callout (la pilule), Checklist, IconList, Stars, Underline
 *   focus/        Camera, Cursor, Lift — guider le regard dans un appareil
 *   motion/       Network (des fils), Bubbles (des bulles liquides), Sweep (un balayage)
 *   transitions/  ChapterStage — l'entrée et la sortie de ce qu'un chapitre montre (la sortie déborde sur le chapitre suivant)
 *   assets/       Asset — un média venu d'ailleurs, ou son emplacement tant qu'il manque
 *   icons/        Icon — les pictogrammes en trait
 */
export * from './assets/Asset';
export * from './focus/Camera';
export * from './focus/Cursor';
export * from './focus/Lift';
export * from './icons/Icon';
export * from './identity/Closing';
export * from './identity/Logo';
export * from './identity/Opening';
export * from './identity/SectionCard';
export * from './motion/Bubbles';
export * from './motion/Network';
export * from './motion/Sweep';
export * from './overlays/Callout';
export * from './overlays/Checklist';
export * from './overlays/IconList';
export * from './overlays/Stars';
export * from './overlays/Underline';
export * from './sound/Music';
export * from './surfaces/Backdrop';
export * from './surfaces/BrowserWindow';
export * from './surfaces/Phone';
export * from './text/Headline';
export * from './text/RichText';
export * from './text/ScrambleText';
export * from './transitions/ChapterStage';
export * from './video/MarketingVideo';
