/**
 * La voix off et ses sous-titres, vus du montage. Les composants qui les jouent sont
 * `<Voice>` (`components/sound/`) et `<Subtitles>` (`components/overlays/`). Une vidéo
 * importe depuis `'../../src/voice'`.
 *
 *   voice.ts   VoiceFile (ce que contient voice.json), voiceOf → spoken(id), line(id)
 */
export * from './voice';
