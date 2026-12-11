#!/usr/bin/env node
/**
 * Le serveur du suivi — une seule instance pour toutes les vidéos, sans dépendance.
 *
 *   node video-tracker/server.mjs            (ou : node video-tracker/cli.mjs start …)
 *
 *   /                          la liste des vidéos suivies
 *   /<kind>/<slug>             la page de suivi d'une vidéo
 *   /api/<kind>/<slug>/…       l'état, le flux SSE, le brief, les médias, les commentaires
 *   /files/<kind>/<slug>/…     les rendus (out/), les références (raw/), les médias (public/)
 *
 * Ce que fait l'utilisateur et qui réclame Claude (envoyer le brief, traiter les
 * commentaires, demander la finale) s'écrit dans `tracker/events.jsonl` : c'est ce que
 * `cli.mjs events` suit pour le Monitor de Claude Code. Le reste (un commentaire, un
 * média) ne fait que changer l'état — Claude le lit quand il traite.
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import * as L from './lib.mjs';
import {MEDIA_HINTS, QUESTIONS} from './questions.mjs';

const PUBLIC = path.join(L.TRACKER_DIR, 'public');
const BRAND = path.join(L.ROOT, 'video-marketing', 'public', 'brand');
/** Les genres de vidéo, tels qu'ils apparaissent dans une adresse. */
const KIND_PATTERN = L.KIND_KEYS.join('|');
const MAX_JSON = 5 * 1024 * 1024;
const MAX_UPLOAD = Number(process.env.VIDEO_TRACKER_MAX_UPLOAD ?? 2 * 1024 * 1024 * 1024);
const VIDEO_HOSTS = /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|loom\.com|dailymotion\.com)$/i;
const LOCAL_HOSTS = new Set([`localhost:${L.PORT}`, `127.0.0.1:${L.PORT}`, `[::1]:${L.PORT}`]);
const LOCAL_ORIGINS = new Set([`http://localhost:${L.PORT}`, `http://127.0.0.1:${L.PORT}`, `http://[::1]:${L.PORT}`]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const mime = (file) => MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';

const ACTIVE_TYPES = /^(text\/html|image\/svg\+xml|application\/xhtml|text\/xml|application\/xml)/;

const fmtBytes = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} Go` : `${Math.round(n / 1e6)} Mo`);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Réponses
// ---------------------------------------------------------------------------
const json = (res, status, body) => {
  res.writeHead(status, {
    'content-type': MIME['.json'],
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(body));
};
const fail = (res, status, error) => json(res, status, {error});

const readJson = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_JSON) {
        reject(new HttpError(413, 'corps trop grand'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new HttpError(400, 'JSON invalide'));
      }
    });
    req.on('error', reject);
  });

/** Un fichier, avec les requêtes Range : sans elles, une <video> ne peut pas chercher. */
const serveFile = (req, res, file, {untrusted = false} = {}) => {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return fail(res, 404, 'introuvable');
  }
  if (!stat.isFile()) return fail(res, 404, 'introuvable');
  const type = mime(file);
  const headers = {
    'content-type': type,
    'accept-ranges': 'bytes',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'last-modified': stat.mtime.toUTCString(),
  };
  if (untrusted && ACTIVE_TYPES.test(type))
    headers['content-disposition'] = `attachment; filename="${path.basename(file)}"`;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && stat.size > 0) {
    const start = range[1] === '' ? Math.max(0, stat.size - Number(range[2])) : Number(range[1]);
    const end = range[2] === '' || range[1] === '' ? stat.size - 1 : Math.min(Number(range[2]), stat.size - 1);
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
      res.writeHead(416, {'content-range': `bytes */${stat.size}`});
      return res.end();
    }
    res.writeHead(206, {
      ...headers,
      'content-range': `bytes ${start}-${end}/${stat.size}`,
      'content-length': end - start + 1,
    });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file, {start, end}).pipe(res);
  }
  res.writeHead(200, {...headers, 'content-length': stat.size});
  if (req.method === 'HEAD') return res.end();
  return fs.createReadStream(file).pipe(res);
};

/** `file` doit rester sous `dir` — jamais de `..` qui sorte du dossier de la vidéo. */
const inside = (dir, file) => {
  const resolved = path.resolve(dir, file);
  return resolved.startsWith(`${path.resolve(dir)}${path.sep}`) ? resolved : null;
};

// ---------------------------------------------------------------------------
// Le flux : la page reçoit l'état à chaque changement, la progression à part (SSE)
// ---------------------------------------------------------------------------
const streams = new Map();
const streamKey = (kind, slug) => `${kind}/${slug}`;
const sse = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

const viewers = () => [...streams.values()].reduce((n, s) => n + s.clients.size, 0);

const push = (kind, slug, frame) => {
  const stream = streams.get(streamKey(kind, slug));
  if (!stream) return;
  for (const client of stream.clients) client.write(frame);
};

const broadcast = (kind, slug) => {
  const stream = streams.get(streamKey(kind, slug));
  if (!stream || stream.clients.size === 0) return;
  const state = L.readState(kind, slug);
  if (state) push(kind, slug, sse('state', state));
};

const broadcastProgress = (kind, slug) => {
  const stream = streams.get(streamKey(kind, slug));
  if (!stream || stream.clients.size === 0) return;
  push(kind, slug, sse('progress', L.readProgress(kind, slug)));
};

const closeStream = (kind, slug) => {
  const key = streamKey(kind, slug);
  if (!streams.has(key)) return;
  fs.unwatchFile(L.statePath(kind, slug));
  fs.unwatchFile(L.progressPath(kind, slug));
  streams.delete(key);
};

/** La vidéo a changé de dossier : les pages ouvertes sur l'ancien nom la suivent. */
const moved = (kind, slug, to) => {
  push(kind, slug, sse('moved', {slug: to}));
  closeStream(kind, slug);
};

const openStream = (res) => {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-store',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.write(': tracker\n\n');
};

const subscribe = (kind, slug, res) => {
  const key = streamKey(kind, slug);
  let stream = streams.get(key);
  if (!stream) {
    stream = {clients: new Set()};
    streams.set(key, stream);
    // Le CLI écrit ces fichiers sans passer par ici : on les surveille.
    fs.watchFile(L.statePath(kind, slug), {interval: 400}, () => broadcast(kind, slug));
    fs.watchFile(L.progressPath(kind, slug), {interval: 400}, () => broadcastProgress(kind, slug));
  }
  openStream(res);
  const state = L.readState(kind, slug);
  if (state) res.write(sse('state', state));
  res.write(sse('progress', L.readProgress(kind, slug)));
  stream.clients.add(res);
  res.on('close', () => {
    stream.clients.delete(res);
    if (stream.clients.size === 0) closeStream(kind, slug);
  });
};

setInterval(() => {
  for (const stream of streams.values()) for (const client of stream.clients) client.write(': ping\n\n');
}, 20_000).unref();

// ---------------------------------------------------------------------------
// Les liens vidéo : yt-dlp les rapatrie dans raw/ pour que Claude puisse les découper
// ---------------------------------------------------------------------------
const hasYtDlp = (() => {
  const result = spawn('yt-dlp', ['--version'], {stdio: 'ignore'});
  return new Promise((resolve) => {
    result.on('error', () => resolve(false));
    result.on('exit', (code) => resolve(code === 0));
  });
})();

const downloadLink = async (kind, slug, link) => {
  const setDownload = (download) => {
    try {
      const at = L.currentSlug(kind, slug);
      if (!at) return;
      L.updateState(kind, at, (state) => {
        const target = state.links.find((l) => l.id === link.id);
        if (target) target.download = download;
      });
    } catch (error) {
      console.error(`téléchargement ${kind}/${slug} : état non écrit — ${error.message}`);
    }
  };

  let host;
  try {
    host = new URL(link.url).hostname.replace(/^www\./, '');
  } catch {
    return;
  }
  if (!VIDEO_HOSTS.test(host)) return setDownload({status: 'link'});
  if (!(await hasYtDlp)) return setDownload({status: 'link', error: 'yt-dlp absent : Claude ouvrira le lien'});

  const at = L.currentSlug(kind, slug) ?? slug;
  const dir = L.rawDir(kind, at);
  fs.mkdirSync(dir, {recursive: true});
  setDownload({status: 'downloading'});
  const stderr = [];
  const child = spawn(
    'yt-dlp',
    [
      '--no-playlist',
      '--no-warnings',
      '--merge-output-format',
      'mp4',
      '-f',
      'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b',
      '-o',
      path.join(dir, `link-${link.id}.%(ext)s`),
      '--',
      link.url,
    ],
    {stdio: ['ignore', 'ignore', 'pipe']}
  );
  child.stderr.on('data', (chunk) => stderr.push(chunk.toString()));
  child.on('error', (error) => setDownload({status: 'failed', error: error.message}));
  child.on('exit', (code) => {
    try {
      const current = L.currentSlug(kind, slug) ?? slug;
      const target = L.rawDir(kind, current);
      const found = fs.existsSync(target)
        ? fs.readdirSync(target).find((f) => f.startsWith(`link-${link.id}.`) && !f.endsWith('.part'))
        : null;
      if (code === 0 && found) return setDownload({status: 'done', file: L.rel(path.join(target, found))});
      const tail = stderr.join('').trim().split('\n').slice(-3).join(' · ');
      setDownload({status: 'failed', error: tail || `yt-dlp a quitté avec le code ${code}`});
    } catch (error) {
      setDownload({status: 'failed', error: error.message});
    }
  });
};

// ---------------------------------------------------------------------------
// L'API d'une vidéo : une table, une entrée par « MÉTHODE action »
// ---------------------------------------------------------------------------
const body = async ({req}) => readJson(req);

const notWhileWorking = (state, what) => {
  if (state.phase === 'working')
    throw new HttpError(409, `Claude travaille — ${what} quand le prochain brouillon sera là`);
};

const ROUTES = {
  'GET state': ({kind, slug, state}) => ({
    state,
    progress: L.readProgress(kind, slug),
    questions: QUESTIONS[kind],
    mediaHints: MEDIA_HINTS[kind],
    label: L.KINDS[kind].label,
    unit: L.unitName(kind),
  }),

  'POST answers': async (ctx) => {
    const {kind, slug, state} = ctx;
    notWhileWorking(state, 'vous pourrez modifier le brief');
    const data = await body(ctx);
    if (!data.answers || typeof data.answers !== 'object') throw new HttpError(400, 'answers manquant');
    // Une liste n'est gardée que par ses lignes remplies : la page en laisse toujours une vide.
    for (const q of QUESTIONS[kind]) {
      if (q.type === 'items') data.answers[q.key] = L.itemsOf(data.answers[q.key]);
    }
    const missing = QUESTIONS[kind].filter((q) => q.required && L.isBlankAnswer(q, data.answers[q.key]));
    if (missing.length) throw new HttpError(400, `réponse manquante : ${missing.map((q) => q.label).join(', ')}`);

    const again = Boolean(state.answeredAt);
    const title = L.deriveTitle(data.answers);
    L.updateState(kind, slug, (s) => {
      s.answers = data.answers;
      s.title = title || s.title;
      s.answeredAt = L.now();
      s.phase = 'working';
      s.pending.answers = true;
      L.journal(s, again ? 'Brief modifié, renvoyé à Claude' : 'Brief envoyé à Claude');
    });
    L.writeProgress(kind, slug, null);

    // Le brief donne enfin un nom à la vidéo : le dossier tiré au sort prend le sien.
    const wanted = L.isAutoSlug(slug) ? L.slugOfTitle(title) : '';
    if (!wanted) {
      L.appendEvent(kind, slug, {type: 'answers', again});
      return {ok: true};
    }
    const twin = L.videoWithSlug(kind, wanted);
    const target = L.freeSlug(kind, wanted);
    let renamed = null;
    try {
      L.renameVideo(kind, slug, target);
      renamed = target;
    } catch (error) {
      const at = L.currentSlug(kind, slug);
      if (at) L.updateState(kind, at, (s) => L.note(s, `Le dossier n'a pas pu être renommé : ${error.message}`));
      console.error(`renommage ${kind}/${slug} → ${target} : ${error.stack ?? error}`);
    }
    if (!renamed) {
      L.appendEvent(kind, slug, {type: 'answers', again});
      return {ok: true};
    }
    if (twin) {
      L.updateState(kind, renamed, (s) =>
        L.note(
          s,
          `Une autre vidéo porte déjà ce titre (${L.pageUrl(kind, twin)}) — Claude vous dira s'il faut plutôt la reprendre`
        )
      );
    }
    // Prévenir les pages ouvertes AVANT que l'ancien nom ne réponde plus.
    moved(kind, slug, renamed);
    L.appendEvent(kind, renamed, {type: 'answers', again, renamedFrom: slug, duplicateOf: twin ?? undefined});
    return {ok: true, slug: renamed};
  },

  'POST links': async (ctx) => {
    const {kind, slug, state} = ctx;
    const data = await body(ctx);
    let parsed;
    try {
      parsed = new URL(String(data.url ?? '').trim());
    } catch {
      throw new HttpError(400, 'adresse invalide');
    }
    if (!/^https?:$/.test(parsed.protocol)) throw new HttpError(400, 'adresse invalide');
    const link = {
      id: L.id(),
      url: parsed.href,
      note: String(data.note ?? '').trim(),
      addedAt: L.now(),
      download: {status: 'pending'},
    };
    L.updateState(kind, slug, (s) => {
      s.links.push(link);
      L.note(s, `Lien ajouté : ${link.url}`);
    });
    if (state.phase !== 'brief')
      L.appendEvent(kind, slug, {type: 'media', what: 'lien', name: link.url, note: link.note});
    downloadLink(kind, slug, link).catch((error) =>
      console.error(`téléchargement ${link.url} : ${error.stack ?? error}`)
    );
    return {ok: true, link};
  },

  'DELETE links': ({kind, slug, state, extra}) => {
    const link = state.links.find((l) => l.id === extra);
    if (!link) throw new HttpError(404, 'lien inconnu');
    if (link.download?.file) {
      const file = inside(L.rawDir(kind, slug), path.basename(link.download.file));
      if (file) fs.rmSync(file, {force: true});
    }
    L.updateState(kind, slug, (s) => {
      s.links = s.links.filter((l) => l.id !== extra);
    });
    return {ok: true};
  },

  'PUT media': async ({req, kind, slug, state, url}) => {
    const name = L.safeName(url.searchParams.get('name'));
    const target = url.searchParams.get('target') === 'asset' ? 'asset' : 'reference';
    const note = String(url.searchParams.get('note') ?? '').trim();
    const area = target === 'asset' ? 'public' : 'raw';
    const dir = L.areaDir(kind, slug, area);
    fs.mkdirSync(dir, {recursive: true});
    const file = L.uniquePath(dir, name);

    let size = 0;
    const capped = new Transform({
      transform(chunk, _encoding, next) {
        size += chunk.length;
        if (size > MAX_UPLOAD) return next(new HttpError(413, `fichier trop grand (maximum ${fmtBytes(MAX_UPLOAD)})`));
        next(null, chunk);
      },
    });
    try {
      await pipeline(req, capped, fs.createWriteStream(file));
    } catch (error) {
      fs.rmSync(file, {force: true});
      throw error;
    }

    const item = {
      id: L.id(),
      name: path.basename(file),
      file: L.rel(file),
      area,
      url: `/files/${kind}/${slug}/${area}/${encodeURIComponent(path.basename(file))}`,
      target,
      note,
      size,
      type: mime(file),
      addedAt: L.now(),
    };
    L.updateState(kind, slug, (s) => {
      s.media.push(item);
      L.note(s, `${target === 'asset' ? 'Média à intégrer' : 'Référence'} déposé : ${item.name}`);
    });
    if (state.phase !== 'brief') {
      L.appendEvent(kind, slug, {
        type: 'media',
        what: target === 'asset' ? 'média à intégrer' : 'référence',
        name: item.file,
        note,
      });
    }
    return {ok: true, media: item};
  },

  'DELETE media': ({kind, slug, state, extra}) => {
    const item = state.media.find((m) => m.id === extra);
    if (!item) throw new HttpError(404, 'média inconnu');
    const dir = L.areaDir(kind, slug, item.area ?? (item.target === 'asset' ? 'public' : 'raw'));
    const file = inside(dir, path.basename(item.name ?? ''));
    if (file) fs.rmSync(file, {force: true});
    L.updateState(kind, slug, (s) => {
      s.media = s.media.filter((m) => m.id !== extra);
    });
    return {ok: true};
  },

  'POST comments': async (ctx) => {
    const {kind, slug, state} = ctx;
    const data = await body(ctx);
    const text = String(data.text ?? '').trim();
    if (!text) throw new HttpError(400, 'commentaire vide');
    const comment = {
      id: L.id(),
      on: data.on === 'final' ? 'final' : Number(data.on) || L.latestDraft(state)?.n || 0,
      t: Math.max(0, Number(data.t) || 0),
      x: data.x == null ? null : Math.min(1, Math.max(0, Number(data.x))),
      y: data.y == null ? null : Math.min(1, Math.max(0, Number(data.y))),
      text,
      at: L.now(),
      status: 'open',
      reply: null,
    };
    L.updateState(kind, slug, (s) => {
      s.comments.push(comment);
    });
    return {ok: true, comment};
  },

  'PATCH comments': async (ctx) => {
    const {kind, slug, state, extra} = ctx;
    const comment = state.comments.find((c) => c.id === extra);
    if (!comment) throw new HttpError(404, 'commentaire inconnu');
    if (comment.status !== 'open') throw new HttpError(409, 'déjà traité');
    if (state.phase === 'working') throw new HttpError(409, 'Claude le traite en ce moment');
    const text = String((await body(ctx)).text ?? '').trim();
    if (!text) throw new HttpError(400, 'commentaire vide');
    L.updateState(kind, slug, (s) => {
      const c = s.comments.find((x) => x.id === extra);
      if (!c) throw new HttpError(404, 'commentaire inconnu');
      c.text = text;
      c.editedAt = L.now();
    });
    return {ok: true};
  },

  'DELETE comments': ({kind, slug, state, extra}) => {
    const comment = state.comments.find((c) => c.id === extra);
    if (!comment) throw new HttpError(404, 'commentaire inconnu');
    if (comment.status !== 'open') throw new HttpError(409, 'déjà traité');
    if (state.phase === 'working') throw new HttpError(409, 'Claude le traite en ce moment');
    L.updateState(kind, slug, (s) => {
      s.comments = s.comments.filter((c) => c.id !== extra);
    });
    return {ok: true};
  },

  'POST process': ({kind, slug, state}) => {
    const open = L.openComments(state);
    if (!open.length) throw new HttpError(400, 'aucun commentaire à traiter');
    notWhileWorking(state, 'vos commentaires partiront');
    L.updateState(kind, slug, (s) => {
      s.phase = 'working';
      s.pending.comments = true;
      L.journal(s, `${L.plural(open.length, 'commentaire')} envoyé${open.length > 1 ? 's' : ''} à Claude`);
    });
    L.writeProgress(kind, slug, null);
    L.appendEvent(kind, slug, {type: 'comments', count: open.length});
    return {ok: true};
  },

  /**
   * Une autre musique : l'utilisateur dit ce qui ne va pas, Claude reprend l'intention
   * (`videos/<slug>/music.json`), régénère et refait un brouillon — la musique se juge
   * dans la vidéo, pas à côté.
   */
  'POST music': async (ctx) => {
    const {kind, slug, state} = ctx;
    if (!state.drafts.length) throw new HttpError(400, 'aucun brouillon : la musique se juge sur un brouillon');
    notWhileWorking(state, 'vous pourrez redemander une musique');
    const text = String((await body(ctx)).text ?? '').trim();
    L.updateState(kind, slug, (s) => {
      s.music.request = {text, at: L.now()};
      s.phase = 'working';
      s.pending.music = true;
      L.journal(s, text ? `Autre musique demandée — « ${text} »` : 'Autre musique demandée');
    });
    L.writeProgress(kind, slug, null);
    L.appendEvent(kind, slug, {type: 'music', note: text});
    return {ok: true};
  },

  /**
   * D'autres images de contexte : l'utilisateur dit ce qui ne va pas, Claude reprend
   * `videos/<slug>/social.tsx` et refait les neuf fichiers. La page passe en fabrication
   * le temps du rendu, comme pour la musique.
   */
  'POST images': async (ctx) => {
    const {kind, slug, state} = ctx;
    if (!state.images.sets.length) throw new HttpError(400, 'aucune image pour le moment');
    notWhileWorking(state, 'vous pourrez redemander des images');
    const text = String((await body(ctx)).text ?? '').trim();
    L.updateState(kind, slug, (s) => {
      s.images.request = {text, at: L.now()};
      s.phase = 'working';
      s.pending.images = true;
      L.journal(s, text ? `Autres images demandées — « ${text} »` : "D'autres images demandées");
    });
    L.writeProgress(kind, slug, null);
    L.appendEvent(kind, slug, {type: 'images', note: text});
    return {ok: true};
  },

  /** D'autres publications : le texte se réécrit sans toucher ni à la vidéo ni aux images. */
  'POST publications': async (ctx) => {
    const {kind, slug, state} = ctx;
    if (!state.publications.sets.length) throw new HttpError(400, 'aucune publication pour le moment');
    notWhileWorking(state, 'vous pourrez redemander des publications');
    const text = String((await body(ctx)).text ?? '').trim();
    L.updateState(kind, slug, (s) => {
      s.publications.request = {text, at: L.now()};
      s.phase = 'working';
      s.pending.publications = true;
      L.journal(s, text ? `Autres publications demandées — « ${text} »` : "D'autres publications demandées");
    });
    L.writeProgress(kind, slug, null);
    L.appendEvent(kind, slug, {type: 'publications', note: text});
    return {ok: true};
  },

  'POST final': ({kind, slug, state}) => {
    if (!state.drafts.length) throw new HttpError(400, 'aucun brouillon à valider');
    notWhileWorking(state, 'vous pourrez demander la finale');
    L.updateState(kind, slug, (s) => {
      s.phase = 'working';
      s.pending.final = true;
      L.journal(s, 'Vidéo validée — rendu final 4K et publications demandés à Claude');
    });
    L.writeProgress(kind, slug, null);
    L.appendEvent(kind, slug, {type: 'final'});
    return {ok: true};
  },

  'POST reopen': ({kind, slug}) => {
    L.updateState(kind, slug, (s) => {
      s.phase = 'review';
      L.journal(s, 'Relecture rouverte');
    });
    return {ok: true};
  },

  'DELETE tracking': ({kind, slug, state}) => {
    const row = {answered: Boolean(state.answeredAt), drafts: state.drafts.length, final: Boolean(state.final)};
    if (!L.isDisposable(row)) {
      throw new HttpError(409, "cette vidéo a du travail — c'est à Claude de la retirer (cli.mjs delete)");
    }
    closeStream(kind, slug);
    L.deleteVideo(kind, slug, {all: true});
    return {ok: true};
  },
};

const api = async (req, res, kind, slug, action, extra, url) => {
  if (action === 'stream' && req.method === 'GET') {
    const at = L.readState(kind, slug) ? slug : L.currentSlug(kind, slug);
    if (!at) return fail(res, 404, `pas de suivi pour ${kind}/${slug}`);
    if (at !== slug) {
      openStream(res);
      return res.write(sse('moved', {slug: at}));
    }
    return subscribe(kind, slug, res);
  }

  const state = L.readState(kind, slug);
  if (!state) {
    const to = L.currentSlug(kind, slug);
    if (to) return json(res, 200, {moved: to});
    return fail(res, 404, `pas de suivi pour ${kind}/${slug}`);
  }

  const route = ROUTES[`${req.method} ${action}`];
  if (!route) return fail(res, 404, 'action inconnue');
  const result = await route({req, res, kind, slug, state, extra, url});
  if (result !== undefined) json(res, 200, result);
  if (req.method !== 'GET') broadcast(kind, L.currentSlug(kind, slug) ?? slug);
};

// ---------------------------------------------------------------------------
// Le routeur
// ---------------------------------------------------------------------------
const STATIC = {
  '/app.js': path.join(PUBLIC, 'app.js'),
  '/app.css': path.join(PUBLIC, 'app.css'),
  '/shared.mjs': path.join(L.TRACKER_DIR, 'shared.mjs'),
};

const route = async (req, res) => {
  const host = req.headers.host ?? '';
  if (!LOCAL_HOSTS.has(host)) return fail(res, 403, 'hôte refusé');
  const origin = req.headers.origin;
  if (origin && !LOCAL_ORIGINS.has(origin)) return fail(res, 403, 'origine refusée');

  const url = new URL(req.url, L.BASE_URL);
  const p = url.pathname;

  if (p === '/api/ping') return json(res, 200, {ok: true, pid: process.pid, port: L.PORT, viewers: viewers()});
  if (p === '/api/videos') {
    const videos = L.listVideos().map((v) => ({...v, disposable: L.isDisposable(v)}));
    return json(res, 200, {videos, kinds: L.KINDS});
  }

  if (Object.hasOwn(STATIC, p)) return serveFile(req, res, STATIC[p]);
  if (p.startsWith('/brand/')) {
    const file = inside(BRAND, decodeURIComponent(p.slice('/brand/'.length)));
    return file ? serveFile(req, res, file) : fail(res, 404, 'introuvable');
  }

  const files = new RegExp(`^/files/(${KIND_PATTERN})/([a-z0-9-]+)/(out|raw|public)/(.+)$`).exec(p);
  if (files) {
    const [, kind, slug, area, name] = files;
    const dir = area === 'out' ? L.outDir(kind, slug) : L.areaDir(kind, slug, area);
    const file = inside(dir, decodeURIComponent(name));
    return file ? serveFile(req, res, file, {untrusted: true}) : fail(res, 404, 'introuvable');
  }

  const apiMatch = new RegExp(`^/api/(${KIND_PATTERN})/([a-z0-9-]+)/([a-z]+)(?:/([a-z0-9]+))?$`).exec(p);
  if (apiMatch) {
    const [, kind, slug, action, extra] = apiMatch;
    return api(req, res, kind, slug, action, extra, url);
  }

  if (p === '/' || new RegExp(`^/(${KIND_PATTERN})(/[a-z0-9-]+)?/?$`).test(p)) {
    return serveFile(req, res, path.join(PUBLIC, 'index.html'));
  }
  return fail(res, 404, 'introuvable');
};

const server = http.createServer((req, res) => {
  route(req, res).catch((error) => {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) console.error(`${req.method} ${req.url} → ${error.stack ?? error}`);
    if (!res.headersSent) fail(res, status, error.message);
    else res.end();
  });
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `le port ${L.PORT} est déjà pris — un tracker tourne sans doute déjà (node video-tracker/cli.mjs stop)`
    );
    process.exit(1);
  }
  throw error;
});

server.listen(L.PORT, '127.0.0.1', () => {
  fs.mkdirSync(L.RUN_DIR, {recursive: true});
  fs.writeFileSync(path.join(L.RUN_DIR, 'server.pid'), String(process.pid));
  console.log(`tracker → ${L.BASE_URL}  (pid ${process.pid})`);
});

process.on('uncaughtException', (error) => console.error(`⚠ exception non rattrapée : ${error.stack ?? error}`));
process.on('unhandledRejection', (reason) => console.error(`⚠ promesse rejetée : ${reason?.stack ?? reason}`));

const bye = () => {
  try {
    const pidFile = path.join(L.RUN_DIR, 'server.pid');
    if (fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8').trim() === String(process.pid)) fs.rmSync(pidFile);
  } catch {
    /* rien à faire */
  }
  process.exit(0);
};
process.on('SIGINT', bye);
process.on('SIGTERM', bye);
