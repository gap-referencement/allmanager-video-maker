/**
 * La voix off d'une vidéo de formation, et ses sous-titres — générés **phrase par
 * phrase**, pour qu'en changer une ne coûte que celle-là.
 *
 *   videos/<slug>/narration.json   ce que dit la voix : laquelle, et une phrase par scène
 *   videos/<slug>/voice.json       ce qui en sort : par phrase, le fichier, sa durée, ses sous-titres
 *   public/<slug>/voice/           les fichiers audio — hors git, comme la vidéo
 *
 * `narration.json` est le seul texte écrit à la main. Le montage (`plan.ts`) lit
 * `voice.json` et cale chaque scène sur la durée **mesurée** de sa phrase : quand un texte
 * change, la phrase est régénérée, sa durée bouge, et la vidéo suit sans qu'on retouche
 * un temps.
 *
 * Le modèle est Eleven v4 (`eleven_v4`), par l'API Text to Dialogue : c'est lui qui joue
 * les intentions écrites entre crochets dans le texte — `[warm]`, `[cheerful]`,
 * `[reassuring]`. L'appel « with-timestamps » rend, avec l'audio, l'instant de chaque
 * caractère : les sous-titres en sont tirés, sans ressaisie et sans décalage.
 *
 * Tant qu'une phrase n'a pas été générée (pas de clé, pas de réseau, ou un premier jet
 * qu'on ne veut pas payer), elle peut être **estimée** : une durée déduite de sa longueur,
 * pas de fichier. Le montage tient debout, le brouillon se rend muet, la finale refuse.
 */
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {publicDir, videoDir} from './lib.mjs';

export const ENDPOINT = 'https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps';
export const MODEL = 'eleven_v4';
export const LANGUAGE = 'fr';

/**
 * Les deux voix du brief. Le formulaire propose « voix féminine » ou « voix masculine » ;
 * c'est ici qu'on dit lesquelles — en changer une ne touche ni au formulaire ni aux plans.
 */
export const VOICES = {
  female: {name: 'Anaïs', id: '5OnMHwgTFgvPVwE8jP6B'},
  male: {name: 'Léo', id: 'AfbuxQ9DVtS4azaxN1W7'},
};
export const VOICE_KEYS = Object.keys(VOICES);

/** Les réglages du modèle : le plus libre, pour qu'il joue vraiment les intentions — à 0,5 la voix restait plate. */
export const SETTINGS = {stability: 0};

/**
 * Ce qu'on écrit, et comment la voix doit le dire quand elle le lit mal : « ARC » se dit
 * lettre par lettre, pas comme l'arc d'un archer. Le texte et les sous-titres gardent
 * l'écriture de gauche ; seul le service reçoit celle de droite. Une vidéo peut en
 * ajouter dans son `narration.json` (`"pronunciations": {"SAV": "èss-a-vé"}`).
 */
export const PRONUNCIATIONS = {ARC: 'a-èr-cé'};

/** Une ligne de sous-titre tient dans la largeur de la fenêtre : la valeur de `SUBTITLES.maxChars` du socle. */
export const SUBTITLE = {maxChars: 46, maxLines: 2};

/** Le service garantit une génération fiable jusqu'à 2 000 caractères par appel. */
export const TEXT_MAX = 2000;

/** Le débit d'une voix posée, pour estimer une phrase qu'on n'a pas encore générée. */
const CHARS_PER_SECOND = 15;

/** Le niveau de la parole : plus haut que le lit musical (−18), sous le plafond de YouTube (−14). */
const LOUDNESS = 'I=-16:TP=-1.5:LRA=11';

export const narrationPath = (kind, slug) => path.join(videoDir(kind, slug), 'narration.json');
export const voicePath = (kind, slug) => path.join(videoDir(kind, slug), 'voice.json');
export const voiceDir = (kind, slug) => path.join(publicDir(kind, slug), 'voice');

// ---------------------------------------------------------------------------
// Le texte — videos/<slug>/narration.json
// ---------------------------------------------------------------------------
const ID_RE = /^[a-z0-9-]+$/;

/** Le texte tel qu'on l'entend et qu'on le lit : sans les intentions entre crochets. */
export const spokenText = (text) =>
  String(text ?? '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const wholeWord = (word) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu');

/** Le texte tel que le service le reçoit : chaque mot de la table remplacé par sa prononciation. */
export const saidText = (text, table = PRONUNCIATIONS) =>
  Object.entries(table).reduce((said, [shown, as]) => said.replace(wholeWord(shown), as), String(text ?? ''));

/**
 * L'alignement du service, ramené à ce qu'on écrit : là où il a dit une prononciation de
 * la table, les caractères redeviennent ceux du mot, répartis sur la même durée.
 */
export const shownAlignment = ({characters, starts, ends}, table = PRONUNCIATIONS) => {
  let out = {characters: [...characters], starts: [...starts], ends: [...ends]};
  for (const [shown, as] of Object.entries(table)) {
    const text = out.characters.join('');
    const next = {characters: [], starts: [], ends: []};
    let from = 0;
    for (const match of text.matchAll(wholeWord(as))) {
      for (const key of ['characters', 'starts', 'ends']) next[key].push(...out[key].slice(from, match.index));
      const last = match.index + as.length - 1;
      const begin = out.starts[match.index];
      const step = (out.ends[last] - begin) / shown.length;
      [...shown].forEach((letter, i) => {
        next.characters.push(letter);
        next.starts.push(begin + i * step);
        next.ends.push(begin + (i + 1) * step);
      });
      from = last + 1;
    }
    for (const key of ['characters', 'starts', 'ends']) next[key].push(...out[key].slice(from));
    out = next;
  }
  return out;
};

/**
 * Le texte d'un plan : `text`, ou ses `lines` — les phrases courtes d'un script de CSM
 * (une idée par phrase), dites à la suite. Le `title` et la `note` (le geste) d'un plan
 * restent dans le fichier pour qui monte la vidéo ; la voix ne les lit pas.
 */
const textOf = (segment) =>
  (Array.isArray(segment?.lines)
    ? segment.lines
        .map((line) => String(line).trim())
        .filter(Boolean)
        .join(' ')
    : String(segment?.text ?? '')
  ).trim();

/**
 * La narration, ou une erreur qui dit quoi corriger. Elle est écrite à la main : un
 * identifiant en double ou une phrase vide passerait sinon pour une panne du service.
 */
export const checkNarration = (raw, fallbackVoice = null) => {
  if (!raw || typeof raw !== 'object') throw new Error('narration.json est illisible : un objet {voice, segments}');
  const voice = raw.voice ?? fallbackVoice;
  if (!Object.hasOwn(VOICES, voice ?? '')) {
    throw new Error(`narration.json : "voice" doit valoir ${VOICE_KEYS.join(' ou ')} (reçu : ${voice ?? 'rien'})`);
  }
  const segments = Array.isArray(raw.segments) ? raw.segments : [];
  if (!segments.length) throw new Error('narration.json : aucune phrase dans "segments"');
  const seen = new Set();
  const problems = [];
  for (const [i, segment] of segments.entries()) {
    const where = `phrase ${i + 1}`;
    if (!ID_RE.test(segment?.id ?? '')) problems.push(`${where} : "id" en minuscules, chiffres et tirets`);
    else if (seen.has(segment.id)) problems.push(`${where} : l'id « ${segment.id} » sert deux fois`);
    else seen.add(segment.id);
    const text = textOf(segment);
    if (!spokenText(text)) problems.push(`${where} (${segment?.id ?? '?'}) : pas de texte à dire`);
    if (text.length > TEXT_MAX) {
      problems.push(
        `${where} (${segment.id}) : ${text.length} caractères, le service en tient ${TEXT_MAX} — la couper`
      );
    }
  }
  if (problems.length) throw new Error(`narration.json refusée :\n${problems.map((p) => `  – ${p}`).join('\n')}`);
  const pronunciations = {...PRONUNCIATIONS, ...(raw.pronunciations ?? {})};
  return {
    voice,
    pronunciations,
    segments: segments.map((s) => ({id: s.id, text: textOf(s), said: saidText(textOf(s), pronunciations)})),
  };
};

export const readNarration = (kind, slug, fallbackVoice = null) => {
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(narrationPath(kind, slug), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`pas de ${path.basename(narrationPath(kind, slug))} dans le dossier de la vidéo`, {cause: error});
    }
    throw new Error(`narration.json n'est pas du JSON : ${error.message}`, {cause: error});
  }
  return checkNarration(raw, fallbackVoice);
};

export const readVoice = (kind, slug) => {
  try {
    const raw = JSON.parse(fs.readFileSync(voicePath(kind, slug), 'utf8'));
    return raw && typeof raw === 'object' && raw.segments ? raw : null;
  } catch {
    return null;
  }
};

export const writeVoice = (kind, slug, voice) => {
  const file = voicePath(kind, slug);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, `${JSON.stringify(voice, null, 2)}\n`);
  return file;
};

/**
 * L'empreinte d'une phrase : ce qui, s'il change, oblige à la régénérer — son texte, la
 * voix, le modèle et ses réglages. Elle nomme le fichier, si bien qu'une phrase modifiée
 * n'écrase jamais l'ancienne et qu'un rendu en cours garde la sienne.
 */
export const hashOf = (text, voiceId, model = MODEL, settings = SETTINGS) =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify([text, voiceId, model, settings]))
    .digest('hex')
    .slice(0, 8);

export const fileNameOf = (id, hash) => `${id}-${hash}.mp3`;

// ---------------------------------------------------------------------------
// Les sous-titres — tirés de l'instant de chaque caractère
// ---------------------------------------------------------------------------
/** La ponctuation française qui s'écrit détachée du mot : elle ne commence jamais une ligne. */
const CLOSING = /^[?!:;»)…]+[.,]?$/;
const OPENING = /^[«(]+$/;
/** L'espace insécable qui tient une ponctuation à son mot. */
const NBSP = '\u00a0';
const SENTENCE_END = /[.!?…]["»)]?$/;
const CLAUSE_END = /[,;:.!?…]["»)]?$/;

/**
 * Les mots d'une phrase, datés. Les intentions entre crochets ne sont ni lues ni
 * affichées : leurs caractères sont sautés, quel que soit l'instant que le service leur
 * donne. Une ponctuation détachée (« ? », « : », « » ») rejoint le mot qu'elle suit.
 */
export const wordsOf = (characters, starts, ends) => {
  const words = [];
  let current = null;
  let depth = 0;
  const flush = () => {
    if (current) words.push(current);
    current = null;
  };
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i];
    if (char === '[') {
      depth++;
      flush();
      continue;
    }
    if (depth > 0) {
      if (char === ']') depth--;
      continue;
    }
    if (/\s/.test(char)) {
      flush();
      continue;
    }
    const from = Number(starts[i]) || 0;
    const to = Number(ends[i]) || from;
    if (!current) current = {text: '', from, to};
    current.text += char;
    current.to = Math.max(current.to, to);
  }
  flush();

  const joined = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const previous = joined[joined.length - 1];
    if (previous && CLOSING.test(word.text)) {
      previous.text += `${NBSP}${word.text}`;
      previous.to = Math.max(previous.to, word.to);
    } else if (OPENING.test(word.text) && words[i + 1]) {
      words[i + 1] = {...words[i + 1], text: `${word.text}${NBSP}${words[i + 1].text}`, from: word.from};
    } else {
      joined.push({...word});
    }
  }
  return joined;
};

const lengthOf = (words) => words.reduce((sum, w) => sum + w.text.length, 0) + Math.max(0, words.length - 1);

/** Deux lignes de longueurs voisines, plutôt qu'une ligne pleine et un mot orphelin. */
const balance = (words, maxChars) => {
  if (lengthOf(words) <= maxChars) return [words];
  let best = null;
  for (let cut = 1; cut < words.length; cut++) {
    const first = lengthOf(words.slice(0, cut));
    const second = lengthOf(words.slice(cut));
    if (first > maxChars || second > maxChars) continue;
    const gap = Math.abs(first - second);
    if (!best || gap < best.gap) best = {cut, gap};
  }
  const cut = best?.cut ?? Math.ceil(words.length / 2);
  return [words.slice(0, cut), words.slice(cut)];
};

/**
 * Les sous-titres d'une phrase : des blocs d'une ou deux lignes, coupés de préférence en
 * fin de phrase, sinon à une virgule quand les deux lignes sont pleines. Chacun apparaît avec son
 * premier mot et tient jusqu'au suivant — le dernier, jusqu'à la fin de la voix.
 */
export const cuesOf = (words, duration, {maxChars = SUBTITLE.maxChars, maxLines = SUBTITLE.maxLines} = {}) => {
  const fits = (candidate) => {
    const lines = balance(candidate, maxChars);
    return lines.length <= maxLines && lines.every((line) => lengthOf(line) <= maxChars);
  };
  const blocks = [];
  let block = [];
  for (const word of words) {
    if (block.length && !fits([...block, word])) {
      // Plein : on coupe à la dernière virgule plutôt qu'au milieu d'une idée, si elle n'est pas trop tôt.
      let cut = block.length;
      for (let i = block.length - 1; i > 0; i--) {
        if (CLAUSE_END.test(block[i - 1].text) && lengthOf(block.slice(0, i)) >= maxChars * 0.6) {
          cut = i;
          break;
        }
      }
      blocks.push(block.slice(0, cut));
      block = block.slice(cut);
    }
    block.push(word);
    // Une fin de phrase ferme le bloc dès qu'il porte de quoi lire.
    if (SENTENCE_END.test(word.text) && lengthOf(block) >= maxChars / 2) {
      blocks.push(block);
      block = [];
    }
  }
  if (block.length) blocks.push(block);

  const round = (value) => Number(value.toFixed(3));
  return blocks.map((words_, i) => {
    const next = blocks[i + 1];
    const last = words_[words_.length - 1];
    const to = next ? next[0].from : Math.min(duration, last.to + 0.35);
    return {
      from: round(words_[0].from),
      to: round(Math.max(to, words_[0].from + 0.2)),
      lines: balance(words_, maxChars).map((line) => line.map((w) => w.text).join(' ')),
    };
  });
};

/**
 * Une phrase qu'on n'a pas encore générée : une durée déduite de sa longueur, des
 * caractères répartis régulièrement. Elle sert à écrire le montage avant de payer la voix.
 */
export const estimate = (text) => {
  const spoken = spokenText(text);
  const duration = Number((spoken.length / CHARS_PER_SECOND + 0.3).toFixed(2));
  const characters = [...spoken];
  const step = (duration - 0.3) / Math.max(1, characters.length);
  const starts = characters.map((_, i) => i * step);
  const ends = characters.map((_, i) => (i + 1) * step);
  return {duration, cues: cuesOf(wordsOf(characters, starts, ends), duration)};
};

// ---------------------------------------------------------------------------
// L'appel — Eleven v4, avec l'instant de chaque caractère
// ---------------------------------------------------------------------------
export const bodyOf = (text, voiceId) => ({
  model_id: MODEL,
  language_code: LANGUAGE,
  inputs: [{text, voice_id: voiceId}],
  settings: SETTINGS,
});

const refusal = (text) => {
  try {
    const detail = JSON.parse(text).detail;
    if (typeof detail === 'string') return detail;
    if (detail?.status === 'missing_permissions') {
      return `${detail.message} — dans ElevenLabs, ouvrir la clé (Developers › API Keys) et lui donner l'accès « Text to Speech »`;
    }
    if (detail?.message) return detail.message;
    if (Array.isArray(detail)) return detail.map((d) => d.msg).join(' ; ');
  } catch {
    /* pas du JSON */
  }
  return text.slice(0, 400);
};

export const speak = async (text, voiceId, {key, timeout = 180_000, fetchImpl = fetch} = {}) => {
  if (!key) {
    throw new Error(
      'pas de clé ElevenLabs : poser ELEVENLABS_API_KEY dans le .env à la racine du studio (voir .env.example)'
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response;
  try {
    response = await fetchImpl(`${ENDPOINT}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {'xi-api-key': key, 'content-type': 'application/json'},
      body: JSON.stringify(bodyOf(text, voiceId)),
      signal: controller.signal,
    });
  } catch (error) {
    throw new Error(
      error.name === 'AbortError'
        ? `ElevenLabs n'a pas répondu en ${timeout / 1000} s`
        : `ElevenLabs injoignable : ${error.message}`,
      {cause: error}
    );
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new Error(`ElevenLabs a refusé (${response.status}) : ${refusal(await response.text())}`);
  const data = await response.json();
  if (!data.audio_base64) throw new Error("ElevenLabs n'a renvoyé aucun audio");
  return {
    audio: Buffer.from(data.audio_base64, 'base64'),
    alignment: data.alignment ?? data.normalized_alignment ?? null,
  };
};

// ---------------------------------------------------------------------------
// La mise au niveau
// ---------------------------------------------------------------------------
const run = (bin, args, {check = false} = {}) => {
  const result = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (result.error?.code === 'ENOENT') {
    throw new Error(
      `${bin} introuvable (macOS « brew install ffmpeg », Windows « winget install Gyan.FFmpeg ») : il met la voix au niveau`
    );
  }
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (check && result.status !== 0) throw new Error(`${bin} a échoué :\n${text.trim()}`);
  return text;
};

/**
 * −16 LUFS en deux passes, MP3 192 kbps 44,1 kHz mono, sans métadonnées. Rien n'est coupé
 * ni allongé : les instants des caractères restent ceux du service. Rend la durée mesurée.
 */
export const normalize = (source, destination) => {
  const text = run('ffmpeg', [
    '-hide_banner',
    '-nostats',
    '-i',
    source,
    '-vn',
    '-af',
    `loudnorm=${LOUDNESS}:print_format=json`,
    '-f',
    'null',
    '-',
  ]);
  const measured = (() => {
    try {
      return JSON.parse(/\{[\s\S]*\}/.exec(text)?.[0] ?? 'null');
    } catch {
      return null;
    }
  })();
  if (!measured?.input_i) throw new Error("loudnorm n'a rien mesuré : le service a-t-il bien renvoyé de l'audio ?");
  fs.mkdirSync(path.dirname(destination), {recursive: true});
  run(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      source,
      '-vn',
      '-af',
      `loudnorm=${LOUDNESS}:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true`,
      '-ar',
      '44100',
      '-ac',
      '1',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '192k',
      '-map_metadata',
      '-1',
      destination,
    ],
    {check: true}
  );
  const seconds = Number(
    run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', destination]).trim()
  );
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`durée illisible : ${destination}`);
  return Number(seconds.toFixed(3));
};

// ---------------------------------------------------------------------------
// L'assemblage — ce qu'il faut refaire, et rien d'autre
// ---------------------------------------------------------------------------
/**
 * Ce qu'il y a à faire pour chaque phrase, au vu de ce qui existe déjà :
 *
 *   keep      son empreinte n'a pas bougé et son fichier est là — on n'y touche pas
 *   generate  à générer : nouvelle, modifiée, encore estimée, ou réclamée par `only`/`force`
 *   estimate  à estimer : on ne veut pas (ou pas encore) appeler le service
 *
 * `hasFile(name)` dit si un fichier audio existe ; c'est ce qui rend la fonction pure.
 */
export const planOf = (narration, previous, {estimateOnly = false, force = false, only = null, hasFile}) => {
  const voice = VOICES[narration.voice];
  return narration.segments.map((segment) => {
    const hash = hashOf(segment.said ?? segment.text, voice.id);
    const before = previous?.segments?.[segment.id];
    const picked = !only || only.includes(segment.id);
    const fresh = before?.hash === hash && before.file && hasFile(before.file);
    if (fresh && !(force && picked && !estimateOnly)) return {...segment, hash, action: 'keep', before};
    if (estimateOnly || !picked) {
      // Une phrase laissée de côté garde son estimation si son texte n'a pas bougé.
      return {...segment, hash, action: 'estimate', before: before?.hash === hash ? before : null};
    }
    return {...segment, hash, action: 'generate', before};
  });
};

/** Le texte d'un fichier `.srt` : les sous-titres de toute la vidéo, à l'horloge du rendu. */
export const srtOf = (track) => {
  const stamp = (t) => {
    const ms = Math.max(0, Math.round(t * 1000));
    const pad = (n, width = 2) => String(n).padStart(width, '0');
    return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
  };
  const cues = track.flatMap((line) =>
    (line.cues ?? []).map((cue) => ({from: line.at + cue.from, to: line.at + cue.to, lines: cue.lines}))
  );
  return cues
    .map(
      (cue, i) => `${i + 1}\n${stamp(cue.from)} --> ${stamp(cue.to)}\n${cue.lines.join('\n').replaceAll(NBSP, ' ')}\n`
    )
    .join('\n');
};
