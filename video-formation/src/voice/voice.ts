/**
 * La voix off d'une vidéo, telle que `node video-tracker/cli.mjs voice formation <slug>`
 * l'écrit dans `videos/<slug>/voice.json` : un segment par phrase de `narration.json`,
 * avec le fichier audio, sa durée mesurée et ses sous-titres déjà découpés et datés.
 *
 * Un `plan.ts` ne connaît la voix que par là. Les durées des scènes en découlent
 * (`VOICE.spoken('ouvrir') + 0.8`) : quand une phrase change, la voix est régénérée, sa
 * durée bouge, et tout le montage suit sans qu'on retouche un seul temps.
 */

/** Un sous-titre : une ou deux lignes, datées depuis le début du segment. */
export type SubtitleCue = {from: number; to: number; lines: string[]};

export type VoiceSegment = {
  /** Le texte dit, tel qu'il est écrit dans `narration.json`, balises d'intention comprises. */
  text: string;
  /** La durée de l'audio, en secondes. */
  duration: number;
  /** Le nom du fichier dans `public/<slug>/voice/` ; `null` tant que la voix n'est qu'estimée. */
  file: string | null;
  cues: SubtitleCue[];
};

export type VoiceFile = {
  model: string;
  voice: {key: string; name: string; id: string};
  segments: Record<string, VoiceSegment>;
};

/** Un segment prêt à être joué : son fichier est un chemin que `staticFile()` sait servir. */
export type VoiceLine = Omit<VoiceSegment, 'file'> & {id: string; file: string | null};

export type Voice = {
  name: string;
  model: string;
  ids: string[];
  /** La durée d'une phrase, en secondes — ce sur quoi une scène cale la sienne. */
  spoken: (id: string) => number;
  line: (id: string) => VoiceLine;
};

/**
 * La voix d'une vidéo, à partir de son `voice.json` et du dossier qui porte ses fichiers
 * (`'<slug>/voice'`, relatif à `public/`).
 *
 * Une phrase que le plan réclame et que `voice.json` n'a pas lève une erreur qui dit quoi
 * taper : c'est toujours une phrase ajoutée à `narration.json` sans avoir relancé la voix.
 */
export const voiceOf = (file: VoiceFile, dir: string): Voice => {
  const line = (id: string): VoiceLine => {
    const segment = file.segments[id];
    if (!segment) {
      const known = Object.keys(file.segments).join(', ') || 'aucune';
      throw new Error(
        `La phrase « ${id} » n'est pas dans voice.json (phrases connues : ${known}). ` +
          `L'ajouter à narration.json, puis : node video-tracker/cli.mjs voice formation <dossier>`
      );
    }
    return {...segment, id, file: segment.file ? `${dir}/${segment.file}` : null};
  };
  return {
    name: file.voice.name,
    model: file.model,
    ids: Object.keys(file.segments),
    spoken: (id) => line(id).duration,
    line,
  };
};
