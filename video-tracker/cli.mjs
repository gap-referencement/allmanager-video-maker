#!/usr/bin/env node
/**
 * Le CLI du suivi — ce que Claude Code tape pour piloter la page d'une vidéo.
 *
 *   node video-tracker/cli.mjs start   <kind> [<slug>] [--no-open]  ouvre le suivi → IMPRIME LE LIEN
 *   node video-tracker/cli.mjs start   <chemin/de/la/video>          reprend une vidéo existante, page en relecture
 *   node video-tracker/cli.mjs list                                 les vidéos suivies : titre, phase et lien
 *   node video-tracker/cli.mjs events  <kind> <slug>                suit les demandes de l'utilisateur — à donner au Monitor (persistent)
 *   node video-tracker/cli.mjs read    <kind> <slug> [--all]        le brief, les médias, les commentaires ouverts (et acquitte la demande)
 *   node video-tracker/cli.mjs status  <kind> <slug> "<texte>"      ce que Claude est en train de faire — affiché dans le loader
 *   node video-tracker/cli.mjs music   <kind> <slug> [--init] [--dry] [--note="…"]  compose la musique sur le montage
 *   node video-tracker/cli.mjs voice   <kind> <slug> [--estimate] [--only=a,b] [--force]  génère la voix off et ses sous-titres
 *   node video-tracker/cli.mjs images  <kind> <slug> [--note="…"]   rend les images de contexte (3 propositions × 3 formats)
 *   node video-tracker/cli.mjs publications <kind> <slug> [--init]  publie les 5 posts LinkedIn et 5 contenus YouTube
 *   node video-tracker/cli.mjs render  <kind> <slug> draft|final [--scale=2] [--no-qa]
 *   node video-tracker/cli.mjs resolve <kind> <slug> <id…|all> [--reply="…"]
 *   node video-tracker/cli.mjs phase   <kind> <slug> brief|working|review|done ["<texte>"]
 *   node video-tracker/cli.mjs open    <kind> <slug>                rouvre la page dans le navigateur
 *   node video-tracker/cli.mjs state   <kind> <slug>                l'état brut (JSON)
 *   node video-tracker/cli.mjs delete  <kind> <slug> [--all] [--force]  retire une vidéo du suivi
 *   node video-tracker/cli.mjs stop                                 arrête le serveur
 *
 * <kind> = demo | marketing | formation. Toutes les commandes acceptent aussi le chemin d'une vidéo
 * à la place de `<kind> <slug>`, et retrouvent une vidéo renommée sous son ancien nom.
 */
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import * as L from './lib.mjs';
import * as M from './music.mjs';
import {QUESTIONS} from './questions.mjs';
import * as V from './voice.mjs';

const NODE_BIN = path.dirname(process.execPath);

/** Le `npm` posé à côté de node est, presque partout, un lien vers son script (Homebrew, nvm). */
const npmLink = () => {
  try {
    const target = fs.realpathSync(path.join(NODE_BIN, 'npm'));
    return target.endsWith('.js') ? target : null;
  } catch {
    return null;
  }
};

/**
 * Lancer npm depuis Node. Sous Windows, npm est un `.cmd` que Node refuse d'exécuter sans
 * shell depuis la correction de CVE-2024-27980 : l'échec arrive en `EINVAL`, hors de
 * `stdout` et de `stderr`, donc muet. On vise son script Node plutôt que son raccourci —
 * pas de shell, donc rien à échapper dans un chemin qui contient une espace, et
 * `C:\Users\Prénom Nom\…` en contient une. Les deux systèmes suivent alors le même chemin
 * de code ; à défaut du script, npm répond à son nom, avec le shell sous Windows.
 */
const NPM_CLI = [
  path.join(NODE_BIN, 'node_modules/npm/bin/npm-cli.js'),
  path.join(NODE_BIN, '../lib/node_modules/npm/bin/npm-cli.js'),
  npmLink(),
].find((candidate) => candidate && fs.existsSync(candidate));

const npmRun = (args) => {
  if (NPM_CLI) return {file: process.execPath, args: [NPM_CLI, ...args]};
  if (process.platform === 'win32') return {file: 'npm.cmd', args, shell: true};
  return {file: 'npm', args};
};

/**
 * Un port libre pour le serveur que Remotion dresse le temps d'un rendu. Sans consigne il
 * prend le premier port qu'il croit libre à partir de 3000 — et quand le front de l'ERP
 * tourne déjà là, ce test ne suffit pas toujours : le navigateur de rendu atterrit sur la
 * page du front et Remotion s'arrête sur « not a valid Remotion project ». On sort donc du
 * voisinage plutôt que de couper le serveur de la personne : l'OS nous en réserve un.
 */
const freePort = () =>
  new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, '127.0.0.1', () => {
      const {port} = probe.address();
      probe.close(() => resolve(port));
    });
  });

const argv = process.argv.slice(2);
const flags = {};
const positional = [];
for (const arg of argv) {
  const m = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
  if (m) flags[m[1]] = m[2] ?? true;
  else positional.push(arg);
}
const [command, kindArg, slugArg, ...rest] = positional;

const die = (message, code = 2) => {
  console.error(message);
  process.exit(code);
};

const usage = () =>
  die(
    [
      `usage : node video-tracker/cli.mjs <commande> <${L.KIND_KEYS.join('|')}> [<dossier>] …`,
      '  start <kind> [<dossier>] [--no-open]   ouvrir le suivi (sans dossier : il est tiré au sort) → imprime LE LIEN',
      '  list                                   les vidéos suivies, avec leur titre et leur lien',
      '  events <kind> <slug>                   suivre les demandes (Monitor, persistent)',
      '  read <kind> <slug> [--all]             lire le brief / les commentaires ouverts',
      '  status <kind> <slug> "<texte>"         dire ce qui se passe',
      '  music <kind> <slug> [--init] [--dry] [--note="…"]   composer la musique sur le montage',
      '  voice <kind> <slug> [--estimate] [--only=a,b] [--force]   générer la voix off (formation) et ses sous-titres',
      '  images <kind> <slug> [--note="…"]      rendre les images de contexte depuis social.tsx',
      '  publications <kind> <slug> [--init]    publier publications.json dans la page',
      '  render <kind> <slug> draft|final [--scale=2] [--no-qa] [--no-music-check]',
      '  resolve <kind> <slug> <id…|all> [--reply="…"]',
      '  phase <kind> <slug> <phase> ["<texte>"]',
      '  delete <kind> <slug> [--all] [--force]   retirer une vidéo du suivi (--all : effacer aussi ses dossiers)',
      '  open <kind> <dossier> · state <kind> <dossier> · stop [--force]',
    ].join('\n')
  );

const target = () => {
  const viaPath = L.fromPath(kindArg) ?? L.fromPath(slugArg);
  const {kind, slug} = viaPath ?? {kind: kindArg, slug: slugArg};
  if (!L.isKind(kind)) die(`genre inconnu : ${kind ?? '(vide)'} — ${L.KIND_KEYS.join(', ')}`);
  if (!L.isSlug(slug)) die(`nom de dossier invalide : ${slug ?? '(vide)'} — minuscules, chiffres et tirets`);
  // Le dossier a pu être renommé quand le brief a donné son nom à la vidéo.
  return {kind, slug: L.currentSlug(kind, slug) ?? slug};
};

// Absolu : Claude tape ces commandes depuis n'importe quel cwd (un socle, le dépôt…).
const cliPath = `node ${path.join(L.TRACKER_DIR, 'cli.mjs')}`;
const {plural} = L;

// ---------------------------------------------------------------------------
// Le serveur
// ---------------------------------------------------------------------------
const ping = async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    const response = await fetch(`${L.BASE_URL}/api/ping`, {signal: controller.signal});
    clearTimeout(timer);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};

const ensureServer = async () => {
  if (await ping()) return false;
  fs.mkdirSync(L.RUN_DIR, {recursive: true});
  const log = fs.openSync(path.join(L.RUN_DIR, 'server.log'), 'a');
  const child = spawn(process.execPath, [path.join(L.TRACKER_DIR, 'server.mjs')], {
    cwd: L.ROOT,
    detached: true,
    stdio: ['ignore', log, log],
  });
  child.unref();
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 200));
    if (await ping()) return true;
  }
  die(`le serveur ne répond pas sur ${L.BASE_URL} — voir video-tracker/.run/server.log`);
};

/**
 * Windows n'a pas d'exécutable `start` : c'est une commande interne de cmd, et le
 * premier argument entre guillemets y est lu comme le TITRE de la fenêtre — d'où le
 * `''` avant l'URL.
 */
const openBrowser = (url) => {
  const [opener, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', url]]
        : ['xdg-open', [url]];
  const child = spawn(opener, args, {stdio: 'ignore', detached: true});
  child.on('error', () => console.error(`(ouvrez ${url} dans le navigateur)`));
  child.unref();
};

// ---------------------------------------------------------------------------
// start / open / stop / state
// ---------------------------------------------------------------------------
/**
 * `start` accepte trois formes : un genre seul (dossier tiré au sort), un genre et un
 * dossier, ou le chemin d'une vidéo existante — celui que l'utilisateur copie quand il
 * dit « je veux retravailler celle-ci ».
 */
const startTarget = () => {
  const viaPath = L.fromPath(kindArg) ?? L.fromPath(slugArg);
  if (viaPath) return viaPath;
  if (!L.isKind(kindArg)) {
    die(
      `je ne sais pas de quelle vidéo il s'agit : ${kindArg ?? '(vide)'} — un genre (${L.KIND_KEYS.join('|')}) ou le chemin d'une vidéo`
    );
  }
  const slug = slugArg === undefined ? L.newSlug(kindArg) : slugArg;
  if (!L.isSlug(slug)) die(`nom de dossier invalide : ${slug} — minuscules, chiffres et tirets`);
  return {kind: kindArg, slug};
};

/**
 * Les rendus déjà sur le disque deviennent les brouillons de la page : une vidéo
 * commencée avant le suivi (ou dans une autre session) se reprend en relecture, avec
 * ce qu'on a déjà fabriqué, au lieu de repartir d'un brief vide.
 *
 * `draft.mp4` seul est un rendu d'avant la numérotation : on le copie en `draft-01.mp4`
 * pour que le prochain rendu ne l'écrase pas.
 */
const adoptRenders = (kind, slug, state, plan) => {
  const out = L.outDir(kind, slug);
  let files;
  try {
    files = fs.readdirSync(out).filter((f) => f.endsWith('.mp4'));
  } catch {
    return 0;
  }
  const meta = (file) => ({fps: plan?.fps, chapters: plan?.chapters ?? [], ...probe(path.join(out, file))});
  const at = (file) => fs.statSync(path.join(out, file)).mtime.toISOString();

  const numbered = files
    .map((f) => ({f, n: Number(/^draft-(\d+)\.mp4$/.exec(f)?.[1])}))
    .filter((d) => Number.isInteger(d.n))
    .sort((a, b) => a.n - b.n);
  if (!numbered.length && files.includes('draft.mp4')) {
    fs.copyFileSync(path.join(out, 'draft.mp4'), path.join(out, 'draft-01.mp4'));
    numbered.push({f: 'draft-01.mp4', n: 1});
  }
  state.drafts = numbered.map(({f, n}) => ({n, file: f, log: f.replace(/\.mp4$/, '.log'), at: at(f), ...meta(f)}));

  if (files.includes('final.mp4')) {
    state.final = {
      file: 'final.mp4',
      web: files.includes('final_web.mp4') ? 'final_web.mp4' : 'final.mp4',
      log: 'final.log',
      at: at('final.mp4'),
      qa: null,
      ...meta('final.mp4'),
    };
  }
  return state.drafts.length + (state.final ? 1 : 0);
};

const start = async () => {
  const {kind, slug} = startTarget();
  const socle = L.socleDir(kind);
  if (!fs.existsSync(path.join(socle, 'package.json'))) die(`socle absent : ${L.rel(socle)}`);
  if (!fs.existsSync(path.join(socle, 'node_modules'))) die(`npm install manquant dans ${L.rel(socle)}`);

  let created = false;
  if (!fs.existsSync(L.videoDir(kind, slug))) {
    // Le mode d'emploi qu'imprime le template est du bruit ici : on ne le montre qu'en cas d'échec.
    const npm = npmRun(['run', '-s', 'new', '--', slug]);
    const result = spawnSync(npm.file, npm.args, {cwd: socle, encoding: 'utf8', shell: npm.shell});
    if (result.status !== 0) {
      // npm qui n'a pas démarré ne dit rien sur ses sorties : c'est `error` qui porte la panne.
      const said = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() || result.error?.message || '';
      die(`npm run new -- ${slug} a échoué :\n${said}`);
    }
    created = true;
  }
  for (const dir of [L.trackerDir(kind, slug), L.rawDir(kind, slug), L.outDir(kind, slug), L.publicDir(kind, slug)]) {
    fs.mkdirSync(dir, {recursive: true});
  }
  let state = L.readState(kind, slug);
  let adopted = 0;
  if (!state) {
    state = L.newState(kind, slug);
    if (!created) {
      // La vidéo existait avant son suivi : on reprend ce qu'elle a déjà.
      let plan;
      try {
        plan = planInfo(socle, slug);
      } catch {
        plan = null;
      }
      state.title = slug;
      adopted = adoptRenders(kind, slug, state, plan);
      if (adopted) {
        state.phase = 'review';
        L.journal(
          state,
          `Vidéo reprise : ${plural(state.drafts.length, 'brouillon')}${state.final ? ' et la version finale' : ''} déjà rendus — à vous de dire ce qui doit changer`
        );
      } else {
        L.journal(state, 'Vidéo reprise : aucun rendu sur le disque, on repart du brief');
      }
    }
    L.writeState(kind, slug, state);
  }
  if (!fs.existsSync(L.eventsPath(kind, slug))) fs.writeFileSync(L.eventsPath(kind, slug), '');

  const launched = await ensureServer();
  const url = L.pageUrl(kind, slug);
  if (!flags['no-open']) openBrowser(url);

  const pending = Object.entries(state.pending)
    .filter(([, v]) => v)
    .map(([k]) => k);
  console.log(`== LE LIEN À DONNER À L'UTILISATEUR, tel quel : ${url}`);
  console.log('');
  const how = created
    ? 'vidéo créée'
    : adopted
      ? `vidéo reprise en relecture, ${plural(adopted, 'rendu')} déjà là`
      : 'vidéo reprise';
  console.log(`   ${how} · ${L.KINDS[kind].label} · ${state.title || 'sans titre — le brief le donnera'}`);
  console.log(
    `   dossier  ${L.rel(L.videoDir(kind, slug))} — c'est un identifiant technique : ne jamais le montrer ni demander de le choisir`
  );
  console.log(
    `   état     phase « ${state.phase} », ${plural(state.drafts.length, 'brouillon')}, ${plural(L.openComments(state).length, 'commentaire ouvert')}`
  );
  console.log(`   serveur  ${launched ? 'lancé' : 'déjà en route'} (${L.BASE_URL})`);
  console.log('');
  console.log('   maintenant : armer le Monitor (persistent: true) sur');
  console.log(`     ${cliPath} events ${kind} ${slug}`);
  console.log(`   puis donner le lien et attendre les événements ⚡ — l'utilisateur travaille dans la page.`);
  if (pending.length) {
    console.log(`   en attente : ${pending.join(', ')} → ${cliPath} read ${kind} ${slug}`);
  }
};

/** Retrouver une vidéo déjà suivie quand l'utilisateur la nomme par son titre. */
const list = () => {
  const rows = L.listVideos();
  if (!rows.length) return console.log('aucune vidéo suivie');
  for (const v of rows) {
    console.log(
      `${v.kind}/${v.slug}  ${L.pageUrl(v.kind, v.slug)}\n   « ${v.title || 'sans titre'} » · ${v.label} · phase « ${v.phase} » · ${plural(v.drafts, 'brouillon')}${v.open ? ` · ${plural(v.open, 'commentaire ouvert')}` : ''} · ${v.updatedAt.slice(0, 16).replace('T', ' ')}`
    );
  }
};

const open = () => {
  const {kind, slug} = target();
  openBrowser(L.pageUrl(kind, slug));
  console.log(L.pageUrl(kind, slug));
};

/**
 * Le serveur sert toutes les vidéos à la fois, y compris celles d'une autre session de
 * Claude Code : l'arrêter coupe leur page sous les yeux de qui la regarde. D'où le
 * contrôle du PID avant de tuer quoi que ce soit — un fichier `.pid` périmé peut
 * désigner un processus recyclé. Windows n'a pas de `ps` : `tasklist` n'y donne que le
 * nom de l'image, ce qui suffit à ne pas tuer un programme qui n'est pas un node.
 */
const isTrackerPid = (pid) => {
  if (process.platform === 'win32') {
    const result = spawnSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], {encoding: 'utf8'});
    return result.status === 0 && /^"node\.exe"/i.test((result.stdout ?? '').trim());
  }
  const result = spawnSync('ps', ['-p', String(pid), '-o', 'command='], {encoding: 'utf8'});
  return result.status === 0 && /video-tracker[/\\]server\.mjs/.test(result.stdout ?? '');
};

const stop = async () => {
  const alive = await ping();
  const working = L.listVideos().filter((v) => v.phase === 'working');
  const holds = [];
  if (working.length) holds.push(`${plural(working.length, 'vidéo')} en cours de fabrication`);
  if (alive?.viewers) holds.push(`${plural(alive.viewers, 'page')} ouverte${alive.viewers > 1 ? 's' : ''}`);
  if (holds.length && !flags.force) {
    console.error(`le serveur sert ${holds.join(' et ')} — l'arrêter coupe la page de qui la regarde :`);
    for (const v of working) console.error(`   « ${v.title || v.slug} » · ${v.status} · ${L.pageUrl(v.kind, v.slug)}`);
    die('laisser tourner, ou forcer avec --force', 1);
  }
  const pidFile = path.join(L.RUN_DIR, 'server.pid');
  const stale = fs.existsSync(pidFile) ? Number(fs.readFileSync(pidFile, 'utf8')) : null;
  const pid = alive?.pid ?? (stale && isTrackerPid(stale) ? stale : null);
  if (!pid) {
    fs.rmSync(pidFile, {force: true});
    return console.log(stale ? `aucun serveur en route (pid ${stale} périmé, oublié)` : 'aucun serveur en route');
  }
  try {
    process.kill(pid, 'SIGTERM');
    console.log(`serveur arrêté (pid ${pid})`);
  } catch (error) {
    console.log(`impossible d'arrêter le pid ${pid} : ${error.message}`);
  }
  fs.rmSync(pidFile, {force: true});
};

const remove = () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  const row = {answered: Boolean(state.answeredAt), drafts: state.drafts.length, final: Boolean(state.final)};
  if (!L.isDisposable(row) && !flags.force) {
    const what = [
      row.answered ? 'un brief' : null,
      row.drafts ? plural(row.drafts, 'brouillon') : null,
      row.final ? 'une version finale' : null,
    ]
      .filter(Boolean)
      .join(', ');
    die(`« ${L.titleOf(state)} » a ${what} — confirmer avec --force`, 1);
  }
  const {removed} = L.deleteVideo(kind, slug, {all: Boolean(flags.all)});
  console.log(`✓ « ${L.titleOf(state)} » retirée du suivi`);
  for (const dir of removed) console.log(`   effacé  ${dir}`);
  if (!flags.all) console.log(`   gardé   ${L.rel(L.videoDir(kind, slug))} — --all pour l'effacer aussi`);
};

const dumpState = () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  console.log(JSON.stringify(state, null, 2));
};

// ---------------------------------------------------------------------------
// events : ce que le Monitor de Claude Code écoute
// ---------------------------------------------------------------------------
const describeEvent = (event) => {
  const {kind, slug, type} = event;
  const read = `${cliPath} read ${kind} ${slug}`;
  switch (type) {
    case 'answers': {
      const twin = event.duplicateOf
        ? ` — ⚠ une autre vidéo porte déjà ce titre (${L.pageUrl(kind, event.duplicateOf)}) : demander s'il faut plutôt la reprendre`
        : '';
      return `⚡ ${kind}/${slug} — le brief est ${event.again ? 'modifié et renvoyé' : 'envoyé'} → ${read}${twin}`;
    }
    case 'comments':
      return `⚡ ${kind}/${slug} — ${plural(event.count ?? 0, 'commentaire')} à traiter → ${read}`;
    case 'final':
      return `⚡ ${kind}/${slug} — vidéo validée, rendu final 4K demandé → ${read} puis ${cliPath} render ${kind} ${slug} final`;
    case 'music':
      return `⚡ ${kind}/${slug} — une autre musique est demandée${event.note ? ` : « ${event.note} »` : ''} → ${read}`;
    case 'images':
      return `⚡ ${kind}/${slug} — d'autres images de contexte sont demandées${event.note ? ` : « ${event.note} »` : ''} → ${read}`;
    case 'publications':
      return `⚡ ${kind}/${slug} — d'autres publications sont demandées${event.note ? ` : « ${event.note} »` : ''} → ${read}`;
    case 'media':
      return `⚡ ${kind}/${slug} — ${event.what} ajouté en cours de route : ${event.name}${event.note ? ` — « ${event.note} »` : ''}`;
    default:
      return `⚡ ${kind}/${slug} — ${type}`;
  }
};

const events = () => {
  const start0 = target();
  const kind = start0.kind;
  let slug = start0.slug;
  let file = L.eventsPath(kind, slug);
  if (!L.readState(kind, slug)) die(`pas de suivi pour ${kind}/${slug} — ${cliPath} start ${kind} ${slug}`);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  if (!fs.existsSync(file)) fs.writeFileSync(file, '');
  let position = fs.statSync(file).size;
  let carry = '';
  /**
   * Le dossier est renommé dès que le brief donne son nom à la vidéo : le fichier
   * suivi disparaît sous nos pieds, et on reprend l'écoute sur le nouveau.
   */
  const followRename = () => {
    const to = L.currentSlug(kind, slug);
    if (!to || to === slug) return false;
    console.log(
      `⚡ ${kind}/${slug} — la vidéo s'appelle maintenant ${kind}/${to} : utiliser ce nom dans les commandes`
    );
    fs.unwatchFile(file);
    slug = to;
    file = L.eventsPath(kind, slug);
    position = 0;
    carry = '';
    fs.watchFile(file, {interval: 500, persistent: true}, drain);
    return true;
  };
  const drain = () => {
    let size;
    try {
      size = fs.statSync(file).size;
    } catch {
      if (followRename()) drain();
      return;
    }
    if (size < position) position = 0;
    if (size === position) return;
    const fd = fs.openSync(file, 'r');
    const buffer = Buffer.alloc(size - position);
    fs.readSync(fd, buffer, 0, buffer.length, position);
    fs.closeSync(fd);
    position = size;
    const text = carry + buffer.toString('utf8');
    const lines = text.split('\n');
    carry = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        console.log(describeEvent(JSON.parse(line)));
      } catch {
        console.log(`⚡ ${kind}/${slug} — ${line}`);
      }
    }
  };
  process.stderr.write(`▶ à l'écoute de ${L.rel(file)}\n`);
  fs.watchFile(file, {interval: 500, persistent: true}, drain);
};

// ---------------------------------------------------------------------------
// read : le brief et les commentaires, pour Claude — et l'acquittement
// ---------------------------------------------------------------------------
const describeComment = (state, c) => {
  const render = c.on === 'final' ? state.final : state.drafts.find((d) => d.n === c.on);
  const chapter = L.chapterAt(render, c.t);
  const where = c.on === 'final' ? 'finale' : `brouillon ${c.on}`;
  const parts = [`[${c.id}] ${L.fmtTime(c.t)} (${where}`];
  if (chapter) parts.push(`, ${L.unitName(state.kind)} ${chapter.name} +${L.fmtSeconds(chapter.local)}`);
  parts.push(')');
  if (c.x != null && c.y != null) parts.push(` repère ${Math.round(c.x * 100)} % / ${Math.round(c.y * 100)} %`);
  parts.push(` — « ${c.text} »`);
  if (c.status === 'done') parts.push(`  ✓ traité${c.reply ? ` : ${c.reply}` : ''}`);
  return `- ${parts.join('')}`;
};

const read = () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  const out = [];
  const pending = state.pending;

  out.push(`# ${L.KINDS[kind].label} — ${L.titleOf(state)}`);
  out.push(
    `phase « ${state.phase} » · ${plural(state.drafts.length, 'brouillon')}${state.final ? ' · finale rendue' : ''} · page ${L.pageUrl(kind, slug)}`
  );
  out.push('');

  if (state.answers) {
    out.push(`## Brief (${state.answeredAt?.slice(0, 16).replace('T', ' ')})`);
    for (const q of QUESTIONS[kind]) {
      const value = state.answers[q.key];
      if (value == null || L.isBlankAnswer(q, value)) continue;
      if (q.type === 'items') {
        out.push(`**${q.label}**`);
        L.itemsOf(value).forEach((item, i) => {
          out.push(
            `> ${i + 1}. **${item.name}**${item.description ? ` — ${item.description.replaceAll('\n', ' ')}` : ''}`
          );
        });
        continue;
      }
      const label =
        q.type === 'radio'
          ? (q.options.find((o) => o.value === value)?.label ?? value)
          : q.type === 'checkbox'
            ? value === false
              ? 'non'
              : 'oui'
            : String(value).trim();
      out.push(`**${q.label}**`);
      out.push(
        label.includes('\n')
          ? label
              .split('\n')
              .map((l) => `> ${l}`)
              .join('\n')
          : `> ${label}`
      );
    }
    out.push('');
  } else {
    out.push('## Brief\n_pas encore envoyé_\n');
  }

  if (state.links.length) {
    out.push('## Liens');
    for (const l of state.links) {
      const d = l.download ?? {};
      const status =
        d.status === 'done'
          ? `téléchargé : ${d.file}`
          : d.status === 'downloading'
            ? 'téléchargement en cours (yt-dlp)'
            : d.status === 'failed'
              ? `téléchargement raté : ${d.error}`
              : d.error
                ? d.error
                : 'à ouvrir';
      out.push(`- ${l.url}${l.note ? ` — « ${l.note} »` : ''} — ${status}`);
    }
    out.push('');
  }
  if (state.media.length) {
    out.push('## Médias');
    for (const m of state.media) {
      out.push(
        `- ${m.file} (${m.target === 'asset' ? 'à intégrer dans la vidéo' : 'référence'}, ${Math.round(m.size / 1024)} Ko)${m.note ? ` — « ${m.note} »` : ''}`
      );
    }
    out.push('');
  }

  const open = L.openComments(state);
  const shown = flags.all ? state.comments : open;
  if (shown.length) {
    out.push(`## Commentaires ${flags.all ? '' : 'ouverts '}(${shown.length})`);
    for (const c of shown) out.push(describeComment(state, c));
    out.push('');
    out.push(
      `_les temps sont ceux du rendu ; le temps local est compté depuis le début ${L.unitName(kind) === 'scène' ? 'de la scène' : 'du chapitre'} (plan.ts)_`
    );
    out.push('');
  } else {
    out.push('## Commentaires ouverts\n_aucun_\n');
  }

  const track = state.music.tracks[state.music.tracks.length - 1] ?? null;
  const wantsMusic = L.hasMusic(kind) && (state.answers ? state.answers.music !== false : true);
  if (L.hasVoice(kind)) {
    out.push('## Voix off');
    const voice = state.voice;
    const wanted = V.VOICES[state.answers?.voice]?.name;
    if (!voice) {
      out.push(
        `_pas encore générée${wanted ? ` — le brief demande ${wanted} (\`"voice": "${state.answers.voice}"\` dans narration.json)` : ''} : écrire \`${L.rel(V.narrationPath(kind, slug))}\`, puis \`${cliPath} voice ${kind} ${slug}\`_`
      );
    } else {
      out.push(
        `- ${voice.name} (${voice.model}) — ${plural(voice.segments, 'phrase')}, ${voice.seconds.toFixed(1)} s de parole${voice.estimated ? ` — **${voice.estimated} encore estimée(s)** : la finale les refusera` : ''}`
      );
      out.push(
        `_le texte : ${L.rel(V.narrationPath(kind, slug))} ; changer une phrase puis relancer \`voice\` ne régénère que celle-là_`
      );
    }
    out.push('');
  }
  if (L.hasMusic(kind) && (state.answers || track || state.music.request)) {
    out.push('## Musique');
    if (!wantsMusic) {
      out.push('_le brief n’en veut pas : pas de `MUSIC` dans le plan, et le rendu doit rester muet_');
    } else if (!track) {
      out.push(
        `_aucune piste composée — \`${cliPath} music ${kind} ${slug} --init\` écrit l'intention, puis la même commande sans \`--init\` compose_`
      );
    } else {
      for (const t of state.music.tracks) {
        out.push(
          `- piste ${t.n} (${t.name})${t.n === track.n ? ' ← celle du plan' : ''} — ${String(t.at).slice(0, 16).replace('T', ' ')}${t.note ? ` — « ${t.note} »` : ''}`
        );
      }
      out.push(`_l'intention qui les compose : ${L.rel(M.intentPath(kind, slug))}_`);
    }
    if (state.music.request) {
      out.push(`**Une autre musique est demandée** : « ${state.music.request.text || 'sans précision'} »`);
    }
    out.push('');
  }

  const imageSet = L.latestSet(state.images);
  if (imageSet || state.images.request) {
    out.push('## Images de contexte');
    if (imageSet) {
      for (const item of imageSet.items) {
        const files = Object.entries(item.files)
          .map(([format, file]) => `${format} → ${file}`)
          .join(', ');
        out.push(`- ${item.key} · ${item.title} — « ${item.note} » (${files})`);
      }
      out.push(
        `_série ${imageSet.n}, composée dans ${L.rel(path.join(L.videoDir(kind, slug), 'social.tsx'))}, rendue dans ${L.rel(L.socialDir(kind, slug))}_`
      );
    }
    if (state.images.request) {
      out.push(`**D'autres images sont demandées** : « ${state.images.request.text || 'sans précision'} »`);
    }
    out.push('');
  }

  const pubSet = L.latestSet(state.publications);
  if (pubSet || state.publications.request) {
    out.push('## Publications');
    if (pubSet) {
      for (const channel of L.channelsOf(kind)) {
        out.push(
          `- ${L.CHANNELS[channel].label} : ${plural((pubSet[channel] ?? []).length, L.CHANNELS[channel].unit)}`
        );
      }
      out.push(`_série ${pubSet.n}, écrite dans ${L.rel(L.publicationsPath(kind, slug))}_`);
    }
    if (state.publications.request) {
      out.push(`**D'autres publications sont demandées** : « ${state.publications.request.text || 'sans précision'} »`);
    }
    out.push('');
  }

  out.push('## À faire');
  if (pending.final) {
    out.push(
      `- rendu final demandé → \`${cliPath} render ${kind} ${slug} final\` (4K, contrôle qualité, copie web), puis copier le fichier hors du dépôt et donner son chemin`
    );
    out.push(
      `- puis les publications : écrire \`${L.rel(L.publicationsPath(kind, slug))}\` (\`${cliPath} publications ${kind} ${slug} --init\` en donne la forme) et \`${cliPath} publications ${kind} ${slug}\``
    );
  }
  if (pending.comments || (open.length && !pending.final)) {
    out.push(
      `- traiter chaque commentaire, puis \`${cliPath} resolve ${kind} ${slug} <id> --reply="ce qui a été fait"\`, et \`${cliPath} render ${kind} ${slug} draft\``
    );
  }
  if (pending.music) {
    out.push(
      `- refaire la musique${state.music.request?.text ? ` (« ${state.music.request.text} »)` : ''} → reprendre \`${L.rel(M.intentPath(kind, slug))}\`, \`${cliPath} music ${kind} ${slug}\`, remettre la ligne MUSIC dans plan.ts, puis \`${cliPath} render ${kind} ${slug} draft\``
    );
  }
  if (pending.images) {
    out.push(
      `- refaire les images${state.images.request?.text ? ` (« ${state.images.request.text} »)` : ''} → reprendre \`${L.rel(path.join(L.videoDir(kind, slug), 'social.tsx'))}\`, puis \`${cliPath} images ${kind} ${slug}\``
    );
  }
  if (pending.publications) {
    out.push(
      `- réécrire les publications${state.publications.request?.text ? ` (« ${state.publications.request.text} »)` : ''} → reprendre \`${L.rel(L.publicationsPath(kind, slug))}\`, puis \`${cliPath} publications ${kind} ${slug}\``
    );
  }
  if (pending.answers) {
    out.push(
      L.hasVoice(kind)
        ? `- fabriquer la vidéo d'après le brief, en narrant : \`${cliPath} status ${kind} ${slug} "…"\` ; écrire le texte de la voix (\`narration.json\`), \`${cliPath} voice ${kind} ${slug}\`, caler le montage dessus ; puis les images (\`social.tsx\` puis \`${cliPath} images ${kind} ${slug}\`) et \`${cliPath} render ${kind} ${slug} draft\``
        : `- fabriquer la vidéo d'après le brief, en narrant : \`${cliPath} status ${kind} ${slug} "…"\` ; puis les images (\`social.tsx\` puis \`${cliPath} images ${kind} ${slug}\`) et \`${cliPath} render ${kind} ${slug} draft\``
    );
  }
  if (!Object.values(pending).some(Boolean) && !open.length) {
    out.push('- rien en attente');
  }
  console.log(out.join('\n'));

  if (Object.values(pending).some(Boolean)) {
    L.updateState(kind, slug, (s) => {
      if (s.pending.final) L.journal(s, 'Claude prépare le rendu final et les publications');
      else if (s.pending.comments) L.journal(s, `Claude traite ${plural(open.length, 'commentaire')}`);
      else if (s.pending.music) L.journal(s, 'Claude reprend la musique');
      else if (s.pending.images) L.journal(s, 'Claude reprend les images de contexte');
      else if (s.pending.publications) L.journal(s, 'Claude réécrit les publications');
      else if (s.pending.answers) L.journal(s, 'Claude a lu le brief et se met au travail');
      for (const key of Object.keys(s.pending)) s.pending[key] = false;
      if (s.phase !== 'working') s.phase = 'working';
    });
  }
};

// ---------------------------------------------------------------------------
// status / phase / resolve
// ---------------------------------------------------------------------------
const status = () => {
  const {kind, slug} = target();
  const text = rest.join(' ').trim();
  if (!text) die('status : il faut un texte');
  L.updateState(kind, slug, (s) => L.journal(s, text));
  console.log(`✓ ${text}`);
};

const phase = () => {
  const {kind, slug} = target();
  const [next, ...words] = rest;
  if (!L.PHASES.includes(next)) die(`phase inconnue : ${next} — ${L.PHASES.join(' | ')}`);
  L.updateState(kind, slug, (s) => {
    s.phase = next;
    const text = words.join(' ').trim();
    if (text) L.journal(s, text);
  });
  if (next !== 'working') L.writeProgress(kind, slug, null);
  console.log(`✓ phase « ${next} »`);
};

const resolve = () => {
  const {kind, slug} = target();
  if (!rest.length) die('resolve : il faut des ids, ou all');
  const reply = typeof flags.reply === 'string' ? flags.reply.trim() : '';
  let count = 0;
  L.updateState(kind, slug, (s) => {
    for (const c of s.comments) {
      if (c.status !== 'open') continue;
      if (!rest.includes('all') && !rest.includes(c.id)) continue;
      c.status = 'done';
      c.resolvedAt = L.now();
      if (reply) c.reply = reply;
      count++;
    }
    if (count) L.note(s, `${plural(count, 'commentaire')} traité${count > 1 ? 's' : ''}${reply ? ` — ${reply}` : ''}`);
  });
  if (!count) die('aucun commentaire ouvert ne correspond', 1);
  console.log(`✓ ${plural(count, 'commentaire')} traité${count > 1 ? 's' : ''}`);
};

// ---------------------------------------------------------------------------
// render : draft ou final, avec la progression dans la page
// ---------------------------------------------------------------------------
const planInfo = (socle, slug) => {
  const result = spawnSync(process.execPath, ['scripts/plan-info.mjs', slug, '--json'], {cwd: socle, encoding: 'utf8'});
  const line = (result.stdout ?? '').trim().split('\n').pop() ?? '';
  let info = null;
  try {
    info = JSON.parse(line);
  } catch {
    /* pas de JSON */
  }
  if (!info || info.refused || result.status !== 0) {
    throw new Error(`le plan est refusé :\n${info?.refused ?? result.stderr ?? result.stdout}`);
  }
  const chapters = (info.chapters ?? info.scenes ?? []).map((c) => ({
    name: c.name,
    start: c.start,
    duration: c.duration,
  }));
  // Une démo commence par sa carte-titre : l'action, donc chaque scène, est décalée d'autant dans le rendu.
  const offset = Number(info.actionStart) || 0;
  if (offset) for (const c of chapters) c.start += offset;
  return {...info, chapters};
};

const probe = (file) => {
  const result = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height:format=duration',
      '-of',
      'json',
      file,
    ],
    {encoding: 'utf8'}
  );
  try {
    const data = JSON.parse(result.stdout);
    return {
      width: data.streams?.[0]?.width,
      height: data.streams?.[0]?.height,
      duration: Number(data.format?.duration) || null,
    };
  } catch {
    return {};
  }
};

const runRender = (socle, args, logFile, onProgress) =>
  new Promise((resolve) => {
    const log = fs.createWriteStream(logFile);
    const npm = npmRun(args);
    const child = spawn(npm.file, npm.args, {
      cwd: socle,
      shell: npm.shell,
      env: {...process.env, FORCE_COLOR: '0', CI: '1'},
    });
    let last = 0;
    const parse = (text) => {
      let m;
      let progress = null;
      const rendered = /Rendered (\d+)\/(\d+)(?:, time remaining: ([^\n\r]+))?/g;
      const encoded = /Encoded (\d+)\/(\d+)/g;
      while ((m = rendered.exec(text)))
        progress = {stage: 'render', done: Number(m[1]), total: Number(m[2]), remaining: m[3]?.trim() ?? null};
      while ((m = encoded.exec(text)))
        progress = {stage: 'encode', done: Number(m[1]), total: Number(m[2]), remaining: null};
      if (progress && Date.now() - last > 700) {
        last = Date.now();
        onProgress(progress);
      }
    };
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk) => {
        log.write(chunk);
        parse(chunk.toString());
      });
    }
    child.on('error', (error) => {
      log.end(`\n${error.stack}\n`);
      resolve(1);
    });
    child.on('exit', (code) => {
      log.end();
      resolve(code ?? 1);
    });
  });

const tail = (file, lines = 25) => {
  try {
    return fs.readFileSync(file, 'utf8').replace(/\r/g, '\n').trim().split('\n').slice(-lines).join('\n');
  } catch {
    return '';
  }
};

const isAlive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
};

const takeRenderLock = (kind, slug, label) => {
  const file = path.join(L.trackerDir(kind, slug), 'render.lock');
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const claim = () => fs.writeFileSync(file, JSON.stringify({pid: process.pid, label, at: L.now()}), {flag: 'wx'});
  try {
    claim();
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    let held;
    try {
      held = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      held = {};
    }
    if (held.pid && held.pid !== process.pid && isAlive(held.pid)) {
      die(
        `un rendu tourne déjà sur cette vidéo (${held.label ?? 'rendu'}, pid ${held.pid}, depuis ${held.at}) — attendre qu'il finisse`,
        1
      );
    }
    fs.rmSync(file, {force: true});
    claim();
  }
  process.on('exit', () => fs.rmSync(file, {force: true}));
};

const render = async () => {
  const {kind, slug} = target();
  const which = rest[0];
  if (!['draft', 'final'].includes(which)) die('render : draft ou final');
  const socle = L.socleDir(kind);
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  if (!state.final && fs.existsSync(path.join(L.outDir(kind, slug), 'final.mp4')) && which === 'final') {
    die(
      "une version finale existe déjà sur le disque et n'est pas dans le suivi — relancer `cli start` pour la reprendre avant de la remplacer"
    );
  }
  takeRenderLock(kind, slug, which);
  const out = L.outDir(kind, slug);
  fs.mkdirSync(out, {recursive: true});

  let plan;
  try {
    plan = planInfo(socle, slug);
  } catch (error) {
    L.updateState(kind, slug, (s) => {
      s.phase = 'working';
      L.journal(s, 'Le plan est refusé par le lint — Claude corrige avant de rendre');
    });
    L.writeProgress(kind, slug, null);
    die(error.message, 1);
  }
  const mismatch = flags['no-music-check'] ? null : musicMismatch(plan, state);
  if (mismatch) {
    const fix = `poser la piste dans MUSIC (plan.ts), ou --no-music-check si c'est voulu`;
    if (which === 'final') die(`✗ ${mismatch} — ${fix}`, 1);
    console.error(`⚠ ${mismatch} — ${fix}`);
  }
  const estimated = plan.voice?.estimated ?? 0;
  if (estimated) {
    const fix = `générer la voix : ${cliPath} voice ${kind} ${slug}`;
    if (which === 'final')
      die(`✗ ${plural(estimated, 'phrase')} de la voix off encore estimée${estimated > 1 ? 's' : ''} — ${fix}`, 1);
    console.error(
      `⚠ ${plural(estimated, 'phrase')} sans voix (estimée${estimated > 1 ? 's' : ''}) : ce brouillon sera en partie muet — ${fix}`
    );
  }
  const totalFrames = Math.round((plan.duration ?? 0) * (plan.fps ?? 30));

  const n = L.nextDraftNumber(state);
  const name = which === 'draft' ? `draft-${String(n).padStart(2, '0')}` : 'final';
  const scale = which === 'final' ? Number(flags.scale ?? 2) : null;
  const file = path.join(out, `${name}.mp4`);
  const logFile = path.join(out, `${name}.log`);
  const args = ['run', '-s', which, '--', slug, `videos/${slug}/out/${name}.mp4`];
  args.push(`--port=${await freePort()}`);
  if (scale && scale !== 1) args.push(`--scale=${scale}`);
  // Sans musique ni voix, Remotion pose quand même une piste silencieuse : on ne livre pas ça.
  const voiced = (plan.voice?.segments ?? 0) - estimated > 0;
  if (!plan.music && !voiced) args.push('--muted');

  const label =
    which === 'draft'
      ? `Rendu du brouillon ${n}`
      : `Rendu final${scale === 2 ? ' 4K' : scale && scale !== 1 ? ` ×${scale}` : ''}`;
  L.updateState(kind, slug, (s) => {
    s.phase = 'working';
    L.journal(s, `${label} lancé`);
  });
  L.writeProgress(kind, slug, {stage: 'render', done: 0, total: totalFrames, remaining: null});
  console.log(`${label} → ${L.rel(file)} (journal : ${L.rel(logFile)})`);

  const code = await runRender(socle, args, logFile, (progress) => L.writeProgress(kind, slug, progress));

  if (code !== 0 || !fs.existsSync(file)) {
    L.writeProgress(kind, slug, null);
    L.updateState(kind, slug, (s) => {
      s.phase = 'working';
      L.journal(s, `${label} a échoué — Claude regarde le journal`);
    });
    console.error(`✗ le rendu a échoué (code ${code}) — ${L.rel(logFile)} :\n${tail(logFile)}`);
    process.exit(1);
  }

  const meta = probe(file);
  // Les sous-titres de CE rendu, à déposer sur YouTube avec lui : ils viennent de la voix, à l'horloge du rendu.
  const subtitles = plan.voice?.track?.length ? `${name}.srt` : null;
  if (subtitles) fs.writeFileSync(path.join(out, subtitles), V.srtOf(plan.voice.track));
  // La piste que CE rendu joue : sans elle, la page ne peut pas dire laquelle on entend.
  const played = plan.music?.source === 'generated' ? path.basename(String(plan.music.file)) : null;
  L.writeProgress(kind, slug, null);
  if (which === 'draft') {
    fs.copyFileSync(file, path.join(out, 'draft.mp4'));
    L.updateState(kind, slug, (s) => {
      s.drafts.push({
        n,
        file: `${name}.mp4`,
        log: `${name}.log`,
        at: L.now(),
        fps: plan.fps,
        chapters: plan.chapters,
        music: played,
        subtitles,
        ...meta,
      });
      s.phase = 'review';
      L.journal(s, `Brouillon ${n} prêt — à vous de le relire`);
    });
    console.log(
      `✓ brouillon ${n} : ${L.rel(file)} (${meta.width}×${meta.height}, ${meta.duration?.toFixed(1)} s) — la page est en relecture`
    );
    return;
  }

  // La finale : contrôle qualité, puis la copie web (BT.709 étiqueté, +faststart).
  let qa = {ok: true, output: 'contrôle qualité sauté (--no-qa)'};
  if (!flags['no-qa']) {
    L.updateState(kind, slug, (s) => L.journal(s, 'Contrôle qualité du rendu final'));
    const npm = npmRun(['run', '-s', 'qa', '--', slug, 'final']);
    const result = spawnSync(npm.file, npm.args, {
      cwd: socle,
      encoding: 'utf8',
      shell: npm.shell,
      env: {...process.env, FORCE_COLOR: '0'},
    });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
    qa = {ok: result.status === 0, output: output.split('\n').slice(-40).join('\n')};
  }

  let web = `${name}.mp4`;
  const webFile = path.join(out, 'final_web.mp4');
  const ff = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      file,
      '-c',
      'copy',
      '-bsf:v',
      'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
      '-movflags',
      '+faststart',
      webFile,
    ],
    {encoding: 'utf8'}
  );
  if (ff.status === 0 && fs.existsSync(webFile)) web = 'final_web.mp4';

  L.updateState(kind, slug, (s) => {
    s.final = {
      file: `${name}.mp4`,
      web,
      log: `${name}.log`,
      at: L.now(),
      scale,
      fps: plan.fps,
      chapters: plan.chapters,
      music: played,
      subtitles,
      qa,
      ...meta,
    };
    s.phase = qa.ok ? 'done' : 'working';
    L.journal(s, qa.ok ? 'Vidéo finale prête et contrôlée' : 'Le contrôle qualité refuse le rendu — Claude corrige');
  });
  if (!qa.ok) {
    console.error(`✗ contrôle qualité refusé :\n${qa.output}`);
    process.exit(1);
  }
  console.log(
    `✓ finale : ${L.rel(path.join(out, web))} (${meta.width}×${meta.height}, ${meta.duration?.toFixed(1)} s)\n${qa.output}\n→ copier le fichier hors du dépôt et donner son chemin à l'utilisateur\n→ puis les publications, demandées par le même clic : \`${cliPath} publications ${kind} ${slug} --init\`, écrire ${L.rel(L.publicationsPath(kind, slug))}, puis \`${cliPath} publications ${kind} ${slug}\``
  );
};

/**
 * Le plan doit jouer la dernière musique composée : sans ce garde-fou, une piste
 * régénérée dort dans `public/` pendant que le rendu rejoue l'ancienne — et personne ne
 * l'entend avant la livraison.
 */
const musicMismatch = (plan, state) => {
  const track = state.music.tracks[state.music.tracks.length - 1];
  if (!track) return null;
  const declared = plan.music?.source === 'generated' ? path.basename(String(plan.music.file ?? '')) : null;
  if (declared === track.name) return null;
  return declared
    ? `le plan joue ${declared}, la dernière musique composée est ${track.name}`
    : `le plan ne joue pas la musique composée (${track.name})`;
};

// ---------------------------------------------------------------------------
// music : la musique de la vidéo, composée sur son montage
// ---------------------------------------------------------------------------
/**
 * Une musique taillée pour CETTE vidéo : les chapitres du plan deviennent les tranches
 * du morceau, à la milliseconde, et l'intention (`videos/<slug>/music.json`) dit
 * l'ambiance de chacune. Les durées sont relues du plan à chaque fois — un montage qui
 * bouge donne une musique qui suit.
 *
 *   --init   écrire (ou rafraîchir) l'intention et s'arrêter là
 *   --dry    montrer le découpage sans rien composer ni dépenser
 *   --note   ce que l'utilisateur a demandé, gardé dans l'historique
 */
const music = async () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  const socle = L.socleDir(kind);

  let plan;
  try {
    plan = planInfo(socle, slug);
  } catch (error) {
    die(`${error.message}\n→ la musique se compose sur un montage accepté : corriger le plan d'abord`, 1);
  }

  const before = M.readIntent(kind, slug);
  // Les tranches suivent le montage courant : une intention écrite pour un autre découpage garde ses lignes.
  const intent = M.blankIntent(plan, before);
  const missing = Object.values(intent.sections).filter((line) => !line).length;

  if (flags.init) {
    console.log(`== l'intention de la musique : ${L.rel(M.writeIntent(kind, slug, intent))}`);
    console.log(`   styles   ${intent.styles.join(', ')}`);
    console.log(`   à éviter ${intent.avoid.join(', ')}`);
    for (const [name, line] of Object.entries(intent.sections)) {
      console.log(`   ${name.padEnd(18)} ${line || '— à écrire'}`);
    }
    console.log(
      `\n   une ligne par tranche, en anglais (c'est la langue des modèles de musique), puis :\n     ${cliPath} music ${kind} ${slug}`
    );
    return;
  }
  if (!before && !flags.dry)
    console.log(`· intention créée avec l'ambiance par défaut : ${L.rel(M.intentPath(kind, slug))}`);
  if (missing) console.log(`· ${plural(missing, 'tranche')} sans ambiance : elles prendront celle d'ensemble`);

  let sections;
  try {
    sections = M.sectionsOf(plan, intent);
  } catch (error) {
    die(error.message, 1);
  }
  const seconds = plan.duration;
  console.log(`== musique de « ${L.titleOf(state)} » : ${sections.length} tranches, ${seconds.toFixed(1)} s`);
  for (const section of sections) {
    console.log(
      `   ${(section.ms / 1000).toFixed(1).padStart(6)} s  ${section.name.padEnd(24)} ${section.styles.join(' · ')}`
    );
  }
  if (flags.dry) return console.log("\n(--dry : rien n'a été composé, rien n'a été écrit)");

  M.writeIntent(kind, slug, intent);
  const n = M.nextTrackNumber(kind, slug);
  const name = `piste-${n}.mp3`;
  const note = typeof flags.note === 'string' ? flags.note.trim() : (state.music.request?.text ?? '');

  L.updateState(kind, slug, (s) => {
    s.phase = 'working';
    L.journal(s, `Composition de la musique (piste ${n})`);
  });

  let composed;
  try {
    composed = await M.compose(M.bodyOf(sections, intent), {key: M.apiKey()});
  } catch (error) {
    L.updateState(kind, slug, (s) => L.journal(s, `La musique n'a pas pu être composée — ${error.message}`));
    die(error.message, 1);
  }

  // Le brut ne sert qu'à la mise au niveau : il ne reste pas à côté des pistes servies.
  const raw = path.join(L.trackerDir(kind, slug), `music-${n}.raw.mp3`);
  fs.mkdirSync(path.dirname(raw), {recursive: true});
  fs.writeFileSync(raw, composed.audio);
  const file = path.join(M.musicDir(kind, slug), name);
  let loudness = '?';
  try {
    M.normalize(raw, file, {seconds});
    loudness = M.loudnessOf(file);
  } catch (error) {
    L.updateState(kind, slug, (s) => L.journal(s, `La musique n'a pas pu être mise au niveau — ${error.message}`));
    die(error.message, 1);
  } finally {
    fs.rmSync(raw, {force: true});
  }

  intent.history.push({
    n,
    file: name,
    at: L.now(),
    seconds,
    songId: composed.songId,
    note,
    styles: intent.styles,
    sections: sections.map((section) => ({name: section.name, ms: section.ms, styles: section.styles})),
  });
  M.writeIntent(kind, slug, intent);
  L.updateState(kind, slug, (s) => {
    s.music.tracks.push({n, name, at: L.now(), seconds, note});
    s.music.request = null;
    s.pending.music = false;
    L.journal(s, `Musique ${n} composée${note ? ` — « ${note} »` : ''}`);
  });

  console.log(`✓ piste ${n} : ${L.rel(file)} (${loudness} LUFS, ${seconds.toFixed(1)} s)`);
  console.log(`\n== à poser dans ${L.rel(path.join(L.videoDir(kind, slug), 'plan.ts'))} :`);
  if (kind === 'marketing') console.log(`   import type {MusicCue} from '../../src/audio';`);
  console.log(
    `   export const MUSIC: MusicCue = {file: '${M.staticPath(slug, name)}', duration: ${seconds.toFixed(2)}};`
  );
  console.log(`   …et \`music: MUSIC\` dans PLAN, puis  ${cliPath} render ${kind} ${slug} draft`);
};

// ---------------------------------------------------------------------------
// voice : la voix off d'une formation, et ses sous-titres
// ---------------------------------------------------------------------------
/**
 * Génère la voix phrase par phrase, d'après `videos/<slug>/narration.json`, et écrit ce
 * que le montage lit : `videos/<slug>/voice.json` — par phrase, le fichier, sa durée
 * mesurée, ses sous-titres datés. Une phrase dont le texte n'a pas bougé n'est pas
 * régénérée : corriger un mot ne coûte que sa phrase.
 *
 *   --estimate   ne rien générer : des durées déduites du texte, pour écrire le montage d'abord
 *   --only=a,b   ne générer que ces phrases (les autres restent telles quelles, ou estimées)
 *   --force      régénérer même ce qui n'a pas changé — une autre prise de la même phrase
 */
const voice = async () => {
  const {kind, slug} = target();
  if (!L.hasVoice(kind))
    die(`une ${L.KINDS[kind].label.toLowerCase()} n'a pas de voix off — c'est le propre des vidéos de formation`);
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);

  let narration;
  try {
    narration = V.readNarration(kind, slug, state.answers?.voice ?? null);
  } catch (error) {
    die(error.message, 1);
  }
  const chosen = V.VOICES[narration.voice];
  const only =
    typeof flags.only === 'string'
      ? flags.only
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      : null;
  const unknown = (only ?? []).filter((id) => !narration.segments.some((s) => s.id === id));
  if (unknown.length) die(`--only : phrase(s) inconnue(s) de narration.json : ${unknown.join(', ')}`);

  const dir = V.voiceDir(kind, slug);
  const previous = V.readVoice(kind, slug);
  const todo = V.planOf(narration, previous, {
    estimateOnly: Boolean(flags.estimate),
    force: Boolean(flags.force),
    only,
    hasFile: (name) => fs.existsSync(path.join(dir, name)),
  });
  const toGenerate = todo.filter((t) => t.action === 'generate');
  const characters = toGenerate.reduce((sum, t) => sum + t.text.length, 0);

  console.log(`== voix off de « ${L.titleOf(state)} » : ${chosen.name} (${V.MODEL}), ${plural(todo.length, 'phrase')}`);
  if (toGenerate.length) {
    L.updateState(kind, slug, (s) => {
      s.phase = 'working';
      L.journal(s, `Génération de la voix off — ${plural(toGenerate.length, 'phrase')}, ${chosen.name}`);
    });
  }

  const segments = {};
  const key = M.apiKey();
  let failure = null;
  for (const item of todo) {
    const say = (what, segment) =>
      console.log(
        `   ${what.padEnd(9)} ${item.id.padEnd(18)} ${segment.duration.toFixed(1).padStart(5)} s  ${V.spokenText(item.text).slice(0, 60)}`
      );
    if (item.action === 'keep') {
      segments[item.id] = item.before;
      say('gardée', item.before);
      continue;
    }
    if (item.action === 'generate' && !failure) {
      const raw = path.join(L.trackerDir(kind, slug), `voice-${item.id}.raw.mp3`);
      try {
        const {audio, alignment} = await V.speak(item.said ?? item.text, chosen.id, {key});
        fs.mkdirSync(path.dirname(raw), {recursive: true});
        fs.writeFileSync(raw, audio);
        const file = V.fileNameOf(item.id, item.hash);
        const duration = V.normalize(raw, path.join(dir, file));
        const shown = alignment
          ? V.shownAlignment(
              {
                characters: alignment.characters,
                starts: alignment.character_start_times_seconds,
                ends: alignment.character_end_times_seconds,
              },
              narration.pronunciations
            )
          : null;
        const cues = shown
          ? V.cuesOf(V.wordsOf(shown.characters, shown.starts, shown.ends), duration)
          : V.estimate(item.text).cues;
        segments[item.id] = {text: item.text, hash: item.hash, duration, file, cues};
        say('générée', segments[item.id]);
        continue;
      } catch (error) {
        // Une panne ne perd pas ce qui est déjà généré : le reste est estimé, et on le dit.
        failure = error;
      } finally {
        fs.rmSync(raw, {force: true});
      }
    }
    const reuse = item.before && item.before.hash === item.hash && !item.before.file ? item.before : null;
    segments[item.id] = reuse ?? {text: item.text, hash: item.hash, file: null, ...V.estimate(item.text)};
    say('estimée', segments[item.id]);
  }

  const file = V.writeVoice(kind, slug, {
    model: V.MODEL,
    voice: {key: narration.voice, name: chosen.name, id: chosen.id},
    segments,
  });
  const all = Object.values(segments);
  const estimatedCount = all.filter((s) => !s.file).length;
  const seconds = all.reduce((sum, s) => sum + s.duration, 0);
  L.updateState(kind, slug, (s) => {
    s.voice = {
      key: narration.voice,
      name: chosen.name,
      model: V.MODEL,
      at: L.now(),
      segments: all.length,
      estimated: estimatedCount,
      seconds,
      lines: narration.segments.map(({id}) => ({
        id,
        text: V.spokenText(segments[id].text),
        duration: segments[id].duration,
        file: segments[id].file,
      })),
    };
    if (failure) L.journal(s, `La voix off n'a pas pu être générée — ${failure.message.split('\n')[0]}`);
    else if (toGenerate.length)
      L.journal(s, `Voix off générée — ${plural(toGenerate.length, 'phrase')}, ${chosen.name}`);
    else L.note(s, estimatedCount ? `Voix off estimée — ${plural(all.length, 'phrase')}` : 'Voix off à jour');
  });

  console.log(
    `\n✓ ${L.rel(file)} — ${seconds.toFixed(1)} s de parole${toGenerate.length && !failure ? `, ${characters} caractères générés` : ''}`
  );
  if (estimatedCount) {
    console.log(
      `· ${plural(estimatedCount, 'phrase')} estimée${estimatedCount > 1 ? 's' : ''} (sans audio) : le brouillon y sera muet, la finale refusée — relancer sans --estimate`
    );
  }
  console.log(
    `  le montage lit ces durées : vérifier avec  npm run plan -- ${slug}  (dans ${L.rel(L.socleDir(kind))})`
  );
  if (failure) die(`\n✗ la génération s'est arrêtée : ${failure.message}`, 1);
};

// ---------------------------------------------------------------------------
// images : les images de contexte, composées sur le montage
// ---------------------------------------------------------------------------
/**
 * Trois propositions, trois formats, neuf fichiers — l'image qui accompagne la vidéo
 * quand elle est postée, et qui tient debout toute seule quand elle ne l'est pas.
 *
 * La composition est écrite dans `videos/<slug>/social.tsx`, comme le montage l'est dans
 * `plan.ts` : le socle n'en rend que les `<Still>`. Chaque format est **recomposé**, pas
 * recadré — une miniature YouTube est lue à 210 px de large dans un fil.
 *
 * Les séries s'empilent : la précédente reste dans la page pour comparer.
 */
const images = () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  const source = path.join(L.videoDir(kind, slug), 'social.tsx');
  if (!fs.existsSync(source)) {
    die(`pas de ${L.rel(source)} — les images de contexte se composent là, comme le montage dans plan.ts`, 1);
  }

  const note = typeof flags.note === 'string' ? flags.note.trim() : (state.images.request?.text ?? '');
  const n = L.nextSetNumber(state.images);
  L.updateState(kind, slug, (s) => {
    s.phase = 'working';
    L.journal(s, `Rendu des images de contexte (série ${n})`);
  });

  const result = spawnSync(process.execPath, ['scripts/render-social.mjs', slug, '--json'], {
    cwd: L.socleDir(kind),
    encoding: 'utf8',
  });
  const line = (result.stdout ?? '').trim().split('\n').pop() ?? '';
  let rendered = null;
  try {
    rendered = JSON.parse(line);
  } catch {
    /* pas de JSON */
  }
  if (!rendered || rendered.refused || result.status !== 0) {
    const why = rendered?.refused ?? result.stderr?.trim() ?? result.stdout?.trim() ?? 'raison inconnue';
    L.updateState(kind, slug, (s) => {
      s.phase = state.final ? 'done' : state.drafts.length ? 'review' : 'working';
      L.journal(s, `Les images n'ont pas pu être rendues — ${why.split('\n')[0]}`);
    });
    die(`les images n'ont pas pu être rendues :\n${why}`, 1);
  }

  // Une proposition, ses fichiers : la page range par proposition, le socle rend par image.
  const items = [];
  for (const image of rendered.images) {
    let item = items.find((i) => i.key === image.key);
    if (!item) {
      item = {key: image.key, title: image.title, note: image.note, files: {}};
      items.push(item);
    }
    item.files[image.format] = image.file;
  }

  L.updateState(kind, slug, (s) => {
    s.images.sets.push({n, at: L.now(), note, items});
    s.images.request = null;
    s.pending.images = false;
    s.phase = s.final ? 'done' : s.drafts.length ? 'review' : 'working';
    L.journal(
      s,
      `Images de contexte ${n} — ${plural(items.length, 'proposition')} × ${plural(L.imageFormatsOf(kind).length, 'format')}${note ? ` — « ${note} »` : ''}`
    );
  });

  console.log(`✓ série ${n} : ${rendered.images.length} images dans ${L.rel(L.socialDir(kind, slug))}`);
  for (const item of items) {
    console.log(`   ${item.key} · ${item.title.padEnd(20)} ${Object.keys(item.files).join(', ')}`);
  }
  console.log(`\n   la page les montre : ${L.pageUrl(kind, slug)}`);
};

// ---------------------------------------------------------------------------
// publications : ce qu'on publiera avec la vidéo
// ---------------------------------------------------------------------------
/**
 * Cinq posts LinkedIn et cinq contenus YouTube, écrits à la finale à partir du brief, du
 * montage et des images. Le texte vit dans `videos/<slug>/publications.json` — comme
 * l'intention de la musique, c'est un fichier qu'on relit et qu'on réécrit ; cette
 * commande le valide et le publie dans la page.
 *
 *   --init   écrire le squelette (cinq entrées par réseau) et s'arrêter là
 */
const blankPublication = () => ({angle: '', title: '', body: '', tags: [], media: null, note: ''});

/** Le média qu'un post emporte : la vidéo, une des images rendues, ou rien. */
const mediaOf = (media, where, state) => {
  if (media == null) return null;
  const type = String(media.kind ?? '');
  if (type === 'video') return {kind: 'video'};
  if (type !== 'image') throw new Error(`${where} : media.kind doit être « video », « image », ou media absent`);
  const format = String(media.format ?? '').trim();
  if (!L.imageFormatsOf(state.kind).includes(format)) {
    throw new Error(`${where} : format inconnu « ${format} » — ${L.imageFormatsOf(state.kind).join(', ')}`);
  }
  const key = String(media.key ?? '').trim();
  const item = L.latestSet(state.images)?.items.find((i) => i.key === key);
  if (!item) throw new Error(`${where} : aucune proposition « ${key} » dans les images rendues`);
  return {kind: 'image', key, format, file: item.files[format], title: item.title};
};

const readPublications = (kind, slug, state) => {
  const file = L.publicationsPath(kind, slug);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`pas de ${L.rel(file)} — \`${cliPath} publications ${kind} ${slug} --init\` en donne la forme`, {
        cause: error,
      });
    }
    throw new Error(`${L.rel(file)} n'est pas du JSON valide : ${error.message}`, {cause: error});
  }
  const set = {};
  for (const channel of L.channelsOf(kind)) {
    const items = raw[channel];
    if (!Array.isArray(items) || !items.length) {
      throw new Error(`${L.rel(file)} : la liste « ${channel} » manque ou est vide`);
    }
    set[channel] = items.map((item, index) => {
      const where = `${channel}[${index + 1}]`;
      const angle = String(item.angle ?? '').trim();
      const title = String(item.title ?? '').trim();
      const body = String(item.body ?? '').trim();
      if (!angle) throw new Error(`${where} : « angle » manque — c'est ce que la pilule affiche`);
      if (!title && !body) throw new Error(`${where} : ni titre ni texte`);
      return {
        angle,
        title,
        body,
        tags: (Array.isArray(item.tags) ? item.tags : []).map((tag) => String(tag).trim()).filter(Boolean),
        media: mediaOf(item.media, where, state),
        note: String(item.note ?? '').trim(),
      };
    });
  }
  return set;
};

const publications = () => {
  const {kind, slug} = target();
  const state = L.readState(kind, slug);
  if (!state) die(`pas de suivi pour ${kind}/${slug}`);
  const file = L.publicationsPath(kind, slug);

  if (flags.init) {
    if (fs.existsSync(file) && !flags.force) die(`${L.rel(file)} existe déjà — --force pour l'écraser`, 1);
    const blank = Object.fromEntries(
      L.channelsOf(kind).map((c) => [c, Array.from({length: L.publicationCountOf(kind)}, blankPublication)])
    );
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, `${JSON.stringify(blank, null, 2)}\n`);
    console.log(`== le squelette des publications : ${L.rel(file)}`);
    console.log('   angle  la pilule : « Le lancement », « Le cas client »…');
    console.log('   title  le titre (YouTube) — facultatif sur LinkedIn');
    console.log('   body   le texte du post, ou la description');
    console.log('   tags   les hashtags LinkedIn, les mots-clés YouTube');
    console.log('   media  {"kind":"video"} · {"kind":"image","key":"a","format":"youtube"} · null');
    console.log('   note   ce qui aide à décider : « à publier une semaine après »');
    console.log(`\n   puis  ${cliPath} publications ${kind} ${slug}`);
    return;
  }

  let set;
  try {
    set = readPublications(kind, slug, state);
  } catch (error) {
    die(error.message, 1);
  }

  const note = typeof flags.note === 'string' ? flags.note.trim() : (state.publications.request?.text ?? '');
  const n = L.nextSetNumber(state.publications);
  L.updateState(kind, slug, (s) => {
    s.publications.sets.push({n, at: L.now(), note, ...set});
    s.publications.request = null;
    s.pending.publications = false;
    if (s.final) s.phase = 'done';
    L.journal(
      s,
      `Publications ${n} — ${L.channelsOf(kind)
        .map((c) => plural(set[c].length, L.CHANNELS[c].unit))
        .join(', ')}${note ? ` — « ${note} »` : ''}`
    );
  });

  console.log(`✓ série ${n} publiée dans la page`);
  for (const channel of L.channelsOf(kind)) {
    console.log(`   ${L.CHANNELS[channel].label.padEnd(9)} ${plural(set[channel].length, L.CHANNELS[channel].unit)}`);
  }
  console.log(`\n   la page les montre : ${L.pageUrl(kind, slug)}`);
};

const commands = {
  start,
  list,
  open,
  stop,
  delete: remove,
  state: dumpState,
  events,
  read,
  status,
  phase,
  resolve,
  music,
  voice,
  images,
  publications,
  render,
};
if (!command || !Object.hasOwn(commands, command)) usage();
await commands[command]();
