/**
 * La musique d'une vidéo, **générée pour elle** — au lieu de chercher une piste qui
 * tomberait juste, on en fabrique une qui tombe juste par construction.
 *
 * Le montage est déjà écrit quand on arrive ici : `plan.ts` dit la durée de la vidéo et
 * ses chapitres (ses scènes, pour une démo). Chacun devient une **tranche** du morceau,
 * à la milliseconde ; ElevenLabs (`music_v2`, plan de composition) tient les durées, si
 * bien que la musique change quand la vidéo change et finit quand elle finit.
 *
 *   videos/<slug>/music.json   l'intention : l'ambiance d'ensemble, et une ligne par chapitre
 *   public/<slug>/music/       les pistes générées, numérotées — hors git, comme la vidéo
 *
 * L'intention est le seul texte écrit à la main ; les durées, elles, sont relues du plan
 * à CHAQUE génération : un montage qui bouge donne une musique qui suit, sans rien
 * réécrire. Les styles s'écrivent en anglais — c'est la langue des modèles de musique —
 * et le reste du fichier en français.
 *
 * Les pistes sortent au même niveau que le catalogue des socles (−18 LUFS, MP3 192 kbps)
 * et à la durée exacte de la vidéo : un seul réglage de volume vaut pour toutes, et
 * `<Music>` n'a jamais à boucler.
 */
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, publicDir, videoDir} from './lib.mjs';

export const ENDPOINT = 'https://api.elevenlabs.io/v1/music';
export const MODEL = 'music_v2';

/** Le service tient chaque tranche entre 3 s et 2 min, et le morceau sous 10 min. */
export const SECTION = {min: 3, max: 120};
export const TOTAL_MAX = 600;

/** La même cible que `music-add.mjs` des socles : un seul réglage de volume pour toutes les pistes. */
const LOUDNESS = 'I=-18:TP=-1.5:LRA=11';

/** Le morceau est un lit sonore, pas une chanson : chaque tranche le redit au modèle. */
const INSTRUMENTAL = '[instrumental]';

/** Ce qu'on ne veut jamais, quand `music.json` ne dit rien : une voix par-dessus une démo. */
const AVOID = ['vocals', 'singing', 'lyrics', 'spoken word'];

/** Une ambiance de départ, honnête pour une démo comme pour une promo. */
const STYLES = ['corporate', 'uplifting', 'instrumental', 'soft piano', 'warm pads', 'gentle pulse'];

/** Ce qui encadre la vidéo sans être un chapitre : la carte-titre et la carte de fin d'une démo. */
const OPENING = 'carte-titre';
const CLOSING = 'carte-de-fin';

export const intentPath = (kind, slug) => path.join(videoDir(kind, slug), 'music.json');
export const musicDir = (kind, slug) => path.join(publicDir(kind, slug), 'music');
/** Le chemin que `staticFile` attend dans `plan.ts` : relatif au `public/` du socle. */
export const staticPath = (slug, name) => `${slug}/music/${name}`;

// ---------------------------------------------------------------------------
// La clé
// ---------------------------------------------------------------------------
const parseEnvFile = (file) => {
  const out = {};
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return out;
  }
  for (const line of text.split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
};

/** La clé ElevenLabs : l'environnement d'abord, puis le `.env` que l'équipe distribue. */
export const apiKey = () =>
  process.env.ELEVENLABS_API_KEY || parseEnvFile(path.join(ROOT, '.env')).ELEVENLABS_API_KEY || '';

// ---------------------------------------------------------------------------
// L'intention — videos/<slug>/music.json
// ---------------------------------------------------------------------------
const asList = (value) =>
  (Array.isArray(value) ? value : String(value ?? '').split(',')).map((item) => String(item).trim()).filter(Boolean);

/**
 * L'intention de départ : l'ambiance par défaut, et une ligne vide par tranche du
 * montage courant. Une intention déjà écrite garde ses lignes ; seules les tranches
 * qui ont bougé apparaissent, vides, à remplir.
 */
export const blankIntent = (plan, previous = null) => {
  const sections = {};
  for (const {name} of spansOf(plan)) sections[name] = previous?.sections?.[name] ?? '';
  return {
    styles: previous?.styles ?? [...STYLES],
    avoid: previous?.avoid ?? [...AVOID],
    sections,
    history: previous?.history ?? [],
  };
};

export const readIntent = (kind, slug) => {
  try {
    const raw = JSON.parse(fs.readFileSync(intentPath(kind, slug), 'utf8'));
    return raw && typeof raw === 'object' ? raw : null;
  } catch {
    return null;
  }
};

export const writeIntent = (kind, slug, intent) => {
  const file = intentPath(kind, slug);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, `${JSON.stringify(intent, null, 2)}\n`);
  return file;
};

// ---------------------------------------------------------------------------
// Le découpage : une tranche par chapitre, bout à bout, sans trou
// ---------------------------------------------------------------------------
/**
 * Les tranches brutes, avant les contraintes du service : les chapitres du plan, plus
 * ce qui les encadre. Une démo commence par sa carte-titre et finit par sa carte de fin,
 * qui ne sont pas des scènes — elles deviennent la première et la dernière tranche.
 */
export const spansOf = (plan) => {
  const total = Number(plan?.duration) || 0;
  const spans = [];
  let cursor = 0;
  for (const chapter of plan?.chapters ?? []) {
    const from = Math.max(cursor, Number(chapter.start) || 0);
    const to = Math.min(total, from + (Number(chapter.duration) || 0));
    if (to <= from) continue;
    if (from > cursor) spans.push({name: OPENING, from: cursor, to: from});
    spans.push({name: chapter.name, from, to});
    cursor = to;
  }
  if (cursor < total) spans.push({name: spans.length ? CLOSING : 'tout', from: cursor, to: total});
  return spans;
};

/** Fusionne les tranches trop courtes dans leur voisine : le service en refuse sous 3 s. */
const merged = (spans) => {
  const out = [];
  for (const span of spans) {
    const previous = out[out.length - 1];
    if (previous && previous.to - previous.from < SECTION.min) {
      previous.to = span.to;
      previous.names.push(span.name);
    } else out.push({names: [span.name], from: span.from, to: span.to});
  }
  // La dernière peut rester trop courte : elle rentre dans celle d'avant.
  while (out.length > 1 && out[out.length - 1].to - out[out.length - 1].from < SECTION.min) {
    const last = out.pop();
    out[out.length - 1].to = last.to;
    out[out.length - 1].names.push(...last.names);
  }
  return out;
};

/** Coupe une tranche trop longue en parts égales : le service en refuse au-dessus de 2 min. */
const split = (spans) =>
  spans.flatMap((span) => {
    const length = span.to - span.from;
    if (length <= SECTION.max) return [span];
    const parts = Math.ceil(length / SECTION.max);
    return Array.from({length: parts}, (_, i) => ({
      names: span.names,
      from: span.from + (length * i) / parts,
      to: span.from + (length * (i + 1)) / parts,
    }));
  });

/**
 * Les tranches envoyées au service : nommées, en millisecondes, dont la somme est
 * **exactement** la durée de la vidéo — l'arrondi de la dernière absorbe les autres.
 * `styles` est ce que l'intention dit de chaque chapitre repris dans la tranche.
 */
export const sectionsOf = (plan, intent = {}) => {
  const total = Number(plan?.duration) || 0;
  if (!(total > 0)) throw new Error('le plan ne dit pas la durée de la vidéo (npm run plan -- <slug> --json)');
  if (total > TOTAL_MAX)
    throw new Error(`la vidéo fait ${total.toFixed(1)} s : la génération s'arrête à ${TOTAL_MAX} s`);
  const spans = split(merged(spansOf(plan)));
  if (!spans.length) throw new Error('le plan ne donne aucun chapitre : rien à caler');

  const sections = spans.map((span) => ({
    name: span.names.join(' + '),
    ms: Math.round((span.to - span.from) * 1000),
    styles: span.names.map((name) => String(intent.sections?.[name] ?? '').trim()).filter(Boolean),
  }));
  const target = Math.round(total * 1000);
  const last = sections[sections.length - 1];
  last.ms += target - sections.reduce((sum, section) => sum + section.ms, 0);
  if (last.ms < SECTION.min * 1000) throw new Error('la dernière tranche tombe sous 3 s : le montage est trop découpé');
  return sections;
};

/** Le corps de la requête : l'ambiance d'ensemble est redite à chaque tranche, le service n'a pas de global. */
export const bodyOf = (sections, intent = {}) => {
  const styles = asList(intent.styles).length ? asList(intent.styles) : [...STYLES];
  const avoid = asList(intent.avoid).length ? asList(intent.avoid) : [...AVOID];
  return {
    model_id: MODEL,
    composition_plan: {
      chunks: sections.map((section) => ({
        text: INSTRUMENTAL,
        duration_ms: section.ms,
        positive_styles: [...styles, ...section.styles],
        negative_styles: avoid,
      })),
    },
  };
};

// ---------------------------------------------------------------------------
// Le service
// ---------------------------------------------------------------------------
/** Le message d'ElevenLabs, quand il en donne un — pas la page d'erreur entière. */
const refusal = (text) => {
  try {
    const data = JSON.parse(text);
    const detail = data.detail;
    if (typeof detail === 'string') return detail;
    if (detail?.message) return detail.message;
    if (Array.isArray(detail)) return detail.map((d) => `${d.loc?.join('.')} : ${d.msg}`).join(' · ');
  } catch {
    /* pas du JSON */
  }
  return text.slice(0, 400);
};

export const compose = async (body, {key, timeout = 300_000} = {}) => {
  if (!key) {
    throw new Error(
      'pas de clé ElevenLabs : poser ELEVENLABS_API_KEY dans le .env à la racine du studio (voir .env.example)'
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {'xi-api-key': key, 'content-type': 'application/json'},
      body: JSON.stringify(body),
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
  return {
    audio: Buffer.from(await response.arrayBuffer()),
    songId: response.headers.get('song-id') ?? null,
  };
};

// ---------------------------------------------------------------------------
// La mise au niveau — la même que le catalogue des socles, plus la durée exacte
// ---------------------------------------------------------------------------
const ffmpeg = (args, {check = false} = {}) => {
  const result = spawnSync('ffmpeg', args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (result.error?.code === 'ENOENT') {
    throw new Error(
      'ffmpeg introuvable (macOS « brew install ffmpeg », Windows « winget install Gyan.FFmpeg ») : il met la piste au niveau'
    );
  }
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (check && result.status !== 0) throw new Error(`ffmpeg a échoué :\n${text.trim()}`);
  return text;
};

/**
 * −18 LUFS en deux passes, MP3 192 kbps 44,1 kHz, sans métadonnées — et **taillée à la
 * durée de la vidéo** : le service rend quelques centièmes de trop, et `apad` comble
 * l'inverse. La piste ne boucle donc jamais, et son fondu de sortie tombe sur le dernier
 * frame.
 */
export const normalize = (source, destination, {seconds}) => {
  const measured = (() => {
    const text = ffmpeg([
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
    const block = /\{[\s\S]*\}/.exec(text);
    try {
      return block ? JSON.parse(block[0]) : null;
    } catch {
      return null;
    }
  })();
  if (!measured?.input_i) throw new Error("loudnorm n'a rien mesuré : le service a-t-il bien renvoyé de l'audio ?");

  fs.mkdirSync(path.dirname(destination), {recursive: true});
  ffmpeg(
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      source,
      '-vn',
      '-af',
      `loudnorm=${LOUDNESS}:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true,apad`,
      '-t',
      seconds.toFixed(3),
      '-ar',
      '44100',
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
  return {source: measured.input_i, seconds};
};

/** Le niveau intégré d'un fichier — le contrôle qu'on imprime après la mise au niveau. */
export const loudnessOf = (file) => {
  let seen = false;
  for (const line of ffmpeg(['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128', '-f', 'null', '-']).split(
    '\n'
  )) {
    if (/Integrated loudness/.test(line)) seen = true;
    else if (seen) {
      const m = /^\s*I:\s+(-?[0-9.]+)/.exec(line);
      if (m) return m[1];
    }
  }
  return '?';
};

/** Le numéro de la prochaine piste : les précédentes restent, on ne les écrase jamais. */
export const nextTrackNumber = (kind, slug) => {
  let max = 0;
  try {
    for (const name of fs.readdirSync(musicDir(kind, slug))) {
      const n = Number(/^piste-(\d+)\.mp3$/.exec(name)?.[1]);
      if (Number.isInteger(n)) max = Math.max(max, n);
    }
  } catch {
    /* pas encore de dossier */
  }
  return max + 1;
};
