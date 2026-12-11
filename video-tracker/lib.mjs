/**
 * Ce que le serveur et le CLI partagent côté disque : où vit le suivi d'une vidéo, son
 * état, sa progression, son journal d'événements.
 *
 * Le suivi d'une vidéo vit AVEC la vidéo, hors git : `videos/<slug>/tracker/` dans le
 * socle concerné (`video-demo/`, `video-marketing/` ou `video-formation/`).
 *   state.json     l'état de la page — brief, médias, brouillons, commentaires, phase
 *   events.jsonl   une ligne par action de l'utilisateur qui réclame Claude — ce que
 *                  `cli.mjs events` suit et que le Monitor de Claude Code reçoit
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {KINDS, PHASES, asciiFileName, isSlug, slugify} from './shared.mjs';

export * from './shared.mjs';

export const TRACKER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(TRACKER_DIR, '..');
export const RUN_DIR = path.join(TRACKER_DIR, '.run');
export const PORT = Number(process.env.VIDEO_TRACKER_PORT ?? 4800);
export const BASE_URL = `http://localhost:${PORT}`;

export const socleDir = (kind) => path.join(ROOT, KINDS[kind].dir);
export const videosDir = (kind) => path.join(socleDir(kind), 'videos');
export const videoDir = (kind, slug) => path.join(videosDir(kind), slug);
export const publicDir = (kind, slug) => path.join(socleDir(kind), 'public', slug);
export const outDir = (kind, slug) => path.join(videoDir(kind, slug), 'out');
export const rawDir = (kind, slug) => path.join(videoDir(kind, slug), 'raw');
export const socialDir = (kind, slug) => path.join(publicDir(kind, slug), 'social');
export const publicationsPath = (kind, slug) => path.join(videoDir(kind, slug), 'publications.json');
export const trackerDir = (kind, slug) => path.join(videoDir(kind, slug), 'tracker');
export const statePath = (kind, slug) => path.join(trackerDir(kind, slug), 'state.json');
export const progressPath = (kind, slug) => path.join(trackerDir(kind, slug), 'progress.json');
export const eventsPath = (kind, slug) => path.join(trackerDir(kind, slug), 'events.jsonl');
export const pageUrl = (kind, slug) => `${BASE_URL}/${kind}/${slug}`;
/** Un chemin lisible dans la conversation : relatif à la racine du dépôt. */
export const rel = (file) => path.relative(ROOT, file);
export const areaDir = (kind, slug, area) => (area === 'public' ? publicDir(kind, slug) : rawDir(kind, slug));

export const now = () => new Date().toISOString();
export const id = () => crypto.randomBytes(4).toString('hex');

/**
 * Le nom de dossier d'une vidéo, tiré au sort — daté pour rester triable, suffixé pour
 * ne jamais tomber sur un dossier existant. Personne n'a à le lire : la page affiche le
 * titre que le brief donne (`titleOf`), et l'utilisateur ne reçoit qu'un lien.
 */
export const newSlug = (kind) => {
  const day = new Date().toISOString().slice(0, 10);
  for (;;) {
    const slug = `${day}-${crypto.randomBytes(2).toString('hex')}`;
    if (!fs.existsSync(videoDir(kind, slug))) return slug;
  }
};

/** Un dossier encore anonyme : celui que `newSlug` a tiré au sort, jamais un nom choisi. */
export const isAutoSlug = (slug) => /^\d{4}-\d{2}-\d{2}-[0-9a-f]{4}$/.test(slug);

const SLUG_MAX = 48;

/** Le titre de la vidéo en nom de dossier, coupé sur un tiret : « Contrôle des ARC » → `controle-des-arc`. */
export const slugOfTitle = (title) => {
  const base = slugify(title);
  if (base.length <= SLUG_MAX) return base;
  const cut = base.slice(0, SLUG_MAX);
  const lastDash = cut.lastIndexOf('-');
  return cut.slice(0, lastDash > 12 ? lastDash : SLUG_MAX);
};

/** Le même nom, suffixé tant qu'un dossier le porte déjà. */
export const freeSlug = (kind, base) => {
  let slug = base;
  for (let i = 2; fs.existsSync(videoDir(kind, slug)); i++) slug = `${base}-${i}`;
  return slug;
};

export const videoWithSlug = (kind, slug) => (isSlug(slug) && readState(kind, slug) ? slug : null);

const TITLE_MAX = 70;

/** Le nom que la page affiche : ce que le brief a dit du sujet, sinon le dossier. */
export const titleOf = (state) => state.title || state.slug;

/** Le sujet du brief fait le titre de la vidéo. */
export const deriveTitle = (answers) => {
  const line = String(answers.subject ?? '')
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean);
  if (!line) return '';
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1).trimEnd()}…` : line;
};

const LOCK_WAIT_MS = 3000;
const LOCK_STALE_MS = 10_000;

const sleepSync = (ms) => {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {
    return;
  }
};

export const withLock = (file, fn) => {
  const lock = `${file}.lock`;
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      fs.writeFileSync(lock, `${process.pid} ${now()}`, {flag: 'wx'});
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      let age;
      try {
        age = Date.now() - fs.statSync(lock).mtimeMs;
      } catch {
        continue;
      }
      if (age > LOCK_STALE_MS) {
        fs.rmSync(lock, {force: true});
        continue;
      }
      if (Date.now() > deadline) {
        throw new Error(`verrou occupé depuis ${Math.round(age / 1000)} s : ${rel(lock)}`, {cause: error});
      }
      sleepSync(25);
    }
  }
  try {
    return fn();
  } finally {
    fs.rmSync(lock, {force: true});
  }
};

export const STATE_VERSION = 1;

/**
 * La musique de la vidéo, vue de la page : les pistes générées pour elle (la dernière
 * est celle qui joue) et la demande en cours quand l'utilisateur en veut une autre.
 * L'intention qui les a produites, elle, vit dans `videos/<slug>/music.json`.
 */
export const newMusic = () => ({tracks: [], request: null});

/**
 * Les images de contexte et les publications marchent comme la musique : des **séries**
 * numérotées (la dernière est celle qui compte, les précédentes restent pour comparer)
 * et la demande en cours quand l'utilisateur en veut d'autres.
 *
 * Une série d'images porte ses propositions et, pour chacune, un fichier par format ;
 * une série de publications porte ses posts, par réseau. Les images vivent dans
 * `public/<slug>/social/`, le texte des publications dans `videos/<slug>/publications.json`.
 */
export const newImages = () => ({sets: [], request: null});
export const newPublications = () => ({sets: [], request: null});

/** La série qui compte : la dernière rendue. */
export const latestSet = (bag) => bag?.sets?.[bag.sets.length - 1] ?? null;

export const nextSetNumber = (bag) => (bag?.sets ?? []).reduce((max, s) => Math.max(max, Number(s.n) || 0), 0) + 1;

export const newState = (kind, slug) => ({
  version: STATE_VERSION,
  kind,
  slug,
  createdAt: now(),
  updatedAt: now(),
  title: '',
  previousSlugs: [],
  phase: 'brief',
  status: 'En attente du brief',
  journal: [],
  answers: null,
  answeredAt: null,
  links: [],
  media: [],
  drafts: [],
  final: null,
  comments: [],
  music: newMusic(),
  voice: null,
  images: newImages(),
  publications: newPublications(),
  pending: {answers: false, comments: false, final: false, music: false, images: false, publications: false},
});

const asArray = (value) => (Array.isArray(value) ? value : []);
const asText = (value, fallback = '') => (typeof value === 'string' ? value : fallback);

export const normalizeState = (raw, kind, slug) => {
  if (!raw || typeof raw !== 'object') return null;
  const base = newState(kind, slug);
  const state = {
    ...base,
    ...raw,
    version: STATE_VERSION,
    kind,
    slug,
    createdAt: asText(raw.createdAt, base.createdAt),
    updatedAt: asText(raw.updatedAt, asText(raw.createdAt, base.updatedAt)),
    title: asText(raw.title),
    status: asText(raw.status, base.status),
    phase: PHASES.includes(raw.phase) ? raw.phase : 'brief',
    previousSlugs: asArray(raw.previousSlugs).filter(isSlug),
    journal: asArray(raw.journal),
    links: asArray(raw.links),
    media: asArray(raw.media),
    drafts: asArray(raw.drafts),
    comments: asArray(raw.comments),
    final: raw.final && typeof raw.final === 'object' ? raw.final : null,
    music: {...newMusic(), ...(raw.music ?? {}), tracks: asArray(raw.music?.tracks)},
    voice: raw.voice && typeof raw.voice === 'object' ? raw.voice : null,
    images: {...newImages(), ...(raw.images ?? {}), sets: asArray(raw.images?.sets)},
    publications: {...newPublications(), ...(raw.publications ?? {}), sets: asArray(raw.publications?.sets)},
    pending: {
      answers: false,
      comments: false,
      final: false,
      music: false,
      images: false,
      publications: false,
      ...(raw.pending ?? {}),
    },
  };
  delete state.progress;
  return state;
};

export const readState = (kind, slug) => {
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(statePath(kind, slug), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  return normalizeState(raw, kind, slug);
};

/**
 * Remplacer un fichier, sur Windows aussi. `rename` y échoue en `EPERM` tant qu'un
 * lecteur — la page, qui relit l'état et la progression sans arrêt — tient encore la
 * cible ouverte. L'erreur est passagère : on réessaie quelques dizaines de millisecondes
 * plutôt que d'abandonner un rendu de plusieurs minutes.
 */
const replaceFile = (tmp, file) => {
  const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  for (let attempt = 0; ; attempt++) {
    try {
      fs.renameSync(tmp, file);
      return;
    } catch (error) {
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt >= 10) {
        fs.rmSync(tmp, {force: true});
        throw error;
      }
      pause(20 * (attempt + 1));
    }
  }
};

/** Écriture atomique : la page et le CLI lisent le fichier à tout moment. */
const writeStateFile = (kind, slug, state) => {
  state.updatedAt = now();
  const file = statePath(kind, slug);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  replaceFile(tmp, file);
  return state;
};

export const writeState = (kind, slug, state) =>
  withLock(statePath(kind, slug), () => writeStateFile(kind, slug, state));

export const updateState = (kind, slug, mutate) =>
  withLock(statePath(kind, slug), () => {
    const state = readState(kind, slug);
    if (!state) {
      throw new Error(`pas de suivi pour ${kind}/${slug} — node video-tracker/cli.mjs start ${kind} ${slug}`);
    }
    mutate(state);
    return writeStateFile(kind, slug, state);
  });

export const readProgress = (kind, slug) => {
  try {
    return JSON.parse(fs.readFileSync(progressPath(kind, slug), 'utf8'));
  } catch {
    return null;
  }
};

export const writeProgress = (kind, slug, progress) => {
  const file = progressPath(kind, slug);
  if (!progress) {
    fs.rmSync(file, {force: true});
    return null;
  }
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const tmp = `${file}.${process.pid}.tmp`;
  // La progression n'est que le loader de la page : elle ne fait jamais tomber un rendu.
  try {
    fs.writeFileSync(tmp, JSON.stringify({...progress, at: now()}));
    replaceFile(tmp, file);
  } catch {
    return progress;
  }
  return progress;
};

const JOURNAL_MAX = 80;

/** Une étape : devient le statut affiché, et entre au journal. */
export const journal = (state, text) => {
  state.status = text;
  note(state, text);
};

/** Une trace au journal, sans changer le statut. */
export const note = (state, text) => {
  state.journal.push({at: now(), text});
  if (state.journal.length > JOURNAL_MAX) state.journal.splice(0, state.journal.length - JOURNAL_MAX);
};

export const appendEvent = (kind, slug, event) => {
  const file = eventsPath(kind, slug);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.appendFileSync(file, `${JSON.stringify({at: now(), kind, slug, ...event})}\n`);
};

export const openComments = (state) => state.comments.filter((c) => c.status === 'open');
export const latestDraft = (state) => state.drafts[state.drafts.length - 1] ?? null;

export const nextDraftNumber = (state) => state.drafts.reduce((max, d) => Math.max(max, Number(d.n) || 0), 0) + 1;

/** Un nom de fichier sûr, sans accent ni espace, sans chemin. */
export const safeName = (name) => asciiFileName(path.basename(String(name ?? ''))) || 'fichier';

export const uniquePath = (dir, name) => {
  const {name: stem, ext} = path.parse(name);
  let candidate = path.join(dir, name);
  let i = 2;
  while (fs.existsSync(candidate)) candidate = path.join(dir, `${stem}-${i++}${ext}`);
  return candidate;
};

/**
 * Le genre et le dossier d'une vidéo désignée par un chemin — ce que l'utilisateur
 * copie depuis son explorateur quand il dit « je veux retravailler celle-ci ».
 */
export const fromPath = (input) => {
  const abs = path.resolve(String(input ?? ''));
  for (const kind of Object.keys(KINDS)) {
    const base = videosDir(kind);
    if (abs === base || !abs.startsWith(`${base}${path.sep}`)) continue;
    const slug = abs.slice(base.length + 1).split(path.sep)[0];
    if (isSlug(slug)) return {kind, slug};
  }
  return null;
};

/**
 * Renomme le dossier d'une vidéo — et son jumeau dans `public/`, que Remotion est seul
 * à servir. Le nom du dossier est aussi l'id de la composition (`video.tsx`) et le
 * préfixe des médias (`assets.ts`) : il est réécrit partout dans le dossier.
 *
 * L'ancien nom reste dans `previousSlugs` : c'est ce qui permet à une page déjà ouverte
 * et à un suivi d'événements en cours de retrouver la vidéo sous son nouveau nom.
 */
export const renameVideo = (kind, from, to) => {
  if (fs.existsSync(videoDir(kind, to))) throw new Error(`videos/${to} existe déjà`);
  if (fs.existsSync(publicDir(kind, from)) && fs.existsSync(publicDir(kind, to))) {
    throw new Error(`public/${to} existe déjà`);
  }
  fs.renameSync(videoDir(kind, from), videoDir(kind, to));
  if (fs.existsSync(publicDir(kind, from))) {
    try {
      fs.renameSync(publicDir(kind, from), publicDir(kind, to));
    } catch (error) {
      fs.renameSync(videoDir(kind, to), videoDir(kind, from));
      throw error;
    }
  }
  const dir = videoDir(kind, to);
  for (const entry of fs.readdirSync(dir, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile() || !/\.(ts|tsx)$/.test(entry.name)) continue;
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    const before = fs.readFileSync(file, 'utf8');
    const after = before.replaceAll(from, to);
    if (after !== before) fs.writeFileSync(file, after);
  }
  return updateState(kind, to, (state) => {
    state.slug = to;
    state.previousSlugs = [...state.previousSlugs, from];
  });
};

/** Le dossier actuel d'une vidéo, même si l'appelant en connaît un nom périmé. */
export const currentSlug = (kind, slug) => {
  if (readState(kind, slug)) return slug;
  for (const entry of videoEntries(kind)) {
    if (readState(kind, entry)?.previousSlugs?.includes(slug)) return entry;
  }
  return null;
};

const readSafely = (kind, slug) => {
  try {
    return readState(kind, slug);
  } catch {
    return null;
  }
};

const videoEntries = (kind) => {
  try {
    return fs
      .readdirSync(videosDir(kind), {withFileTypes: true})
      .filter((entry) => entry.isDirectory() && isSlug(entry.name))
      .map((entry) => entry.name);
  } catch {
    return [];
  }
};

/** Toutes les vidéos suivies, les plus récentes d'abord. */
export const listVideos = () => {
  const rows = [];
  for (const kind of Object.keys(KINDS)) {
    for (const slug of videoEntries(kind)) {
      const state = readSafely(kind, slug);
      if (!state) continue;
      rows.push({
        kind,
        label: KINDS[kind].label,
        slug,
        // Brut : la page met « Nouvelle vidéo … » à la place, le CLI met le dossier.
        title: state.title,
        phase: state.phase,
        status: state.status,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
        answered: Boolean(state.answeredAt),
        drafts: state.drafts.length,
        final: Boolean(state.final),
        open: openComments(state).length,
      });
    }
  }
  return rows.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
};

export const isDisposable = (row) => !row.answered && row.drafts === 0 && !row.final;

export const deleteVideo = (kind, slug, {all = false} = {}) => {
  fs.rmSync(trackerDir(kind, slug), {recursive: true, force: true});
  if (!all) return {removed: [rel(trackerDir(kind, slug))]};
  const removed = [];
  for (const dir of [videoDir(kind, slug), publicDir(kind, slug)]) {
    if (!fs.existsSync(dir)) continue;
    fs.rmSync(dir, {recursive: true, force: true});
    removed.push(rel(dir));
  }
  return {removed};
};
