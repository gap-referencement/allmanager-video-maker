#!/usr/bin/env node
/**
 * Le miroir en LECTURE SEULE du code de l'ERP, dans `erp-source/`.
 *
 * Les écrans des vidéos sont reconstitués d'après le code du front (libellés exacts,
 * couleurs, structure des composants). Ce studio ne vit plus dans le dépôt de l'ERP :
 * il en récupère le code via une App GitHub installée sur `gap-referencement/erp`
 * avec la seule permission « Contents: read-only ». Aucun jeton ne touche le disque —
 * il est fabriqué à chaque commande et passé à git dans un en-tête.
 *
 *   node tools/erp-source.mjs key       enregistrer la clé reçue, quelle que soit sa forme
 *   node tools/erp-source.mjs login     enregistrer un jeton de lecture, après l'avoir vérifié
 *   node tools/erp-source.mjs sync      le miroir existe et pointe sur origin/main
 *   node tools/erp-source.mjs status    ce que le miroir contient, et de quand il date
 *   node tools/erp-source.mjs token     le jeton utilisé pour parler à GitHub, pour dépanner
 *   node tools/erp-source.mjs pack-env  le .env que toute l'équipe recopie, à partir de la clé de l'App
 *
 * `sync --from-local` clone depuis un checkout local de l'ERP : le dépannage quand la
 * clé privée de l'App n'est pas encore sur la machine.
 */
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CHECKOUT = path.join(ROOT, 'erp-source');
export const ENV_FILE = path.join(ROOT, '.env');

/** Ce que le miroir sort du dépôt : le front (les écrans qu'on reconstitue), ses paquets partagés, le domaine. */
const SPARSE_PATHS = ['clients/apps', 'clients/packages', 'api/src'];

const DEFAULTS = {
  ERP_REPO: 'gap-referencement/erp',
  ERP_BRANCH: 'main',
  ERP_APP_ID: '4750478',
  ERP_LOCAL_CHECKOUT: path.join(os.homedir(), 'Projects', 'erp'),
};

/** Les clés privées cherchées dans l'ordre, quand `ERP_APP_PRIVATE_KEY` ne dit rien. */
const KEY_CANDIDATES = [
  path.join(os.homedir(), '.config', 'allmanager-video-maker', 'erp-app.pem'),
  path.join(ROOT, 'erp-app.pem'),
];

const parseEnv = (text) => {
  const out = {};
  for (const line of text.split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
};

const parseEnvFile = (file) => (fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {});

export const config = () => {
  const merged = {...DEFAULTS, ...parseEnvFile(path.join(ROOT, '.env')), ...process.env};
  return {
    repo: merged.ERP_REPO,
    branch: merged.ERP_BRANCH,
    appId: merged.ERP_APP_ID,
    token: merged.ERP_GITHUB_TOKEN || '',
    appKey: merged.ERP_APP_PRIVATE_KEY || KEY_CANDIDATES.find((p) => fs.existsSync(p)) || '',
    localCheckout: merged.ERP_LOCAL_CHECKOUT,
  };
};

const b64url = (buf) => Buffer.from(buf).toString('base64url');

/**
 * La clé privée de l'App, quelle que soit la forme sous laquelle elle arrive : un chemin
 * vers le `.pem`, ou la clé elle-même en base64. Cette seconde forme tient sur une ligne,
 * donc dans un `.env` — le fichier unique qu'on distribue, au lieu d'un `.pem` à déposer
 * au bon endroit sur chaque poste.
 */
const privateKeyPem = (value) => {
  const compact = value.replace(/\s+/g, '');
  if (compact.length > 200 && /^[A-Za-z0-9+/]+=*$/.test(compact)) {
    const decoded = Buffer.from(compact, 'base64').toString('utf8');
    if (decoded.includes('PRIVATE KEY')) return decoded;
  }
  if (value.includes('PRIVATE KEY')) return value;
  return fs.readFileSync(value, 'utf8');
};

/** Le JWT que GitHub demande pour parler AU NOM DE L'APP (10 min max, horloge tolérée à 60 s). */
const appJwt = ({appId, appKey}) => {
  const key = crypto.createPrivateKey(privateKeyPem(appKey));
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({alg: 'RS256', typ: 'JWT'}));
  const body = b64url(JSON.stringify({iat: now - 60, exp: now + 540, iss: appId}));
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${head}.${body}`);
  return `${head}.${body}.${b64url(sign.sign(key))}`;
};

const api = async (url, {auth, method = 'GET', body}) => {
  const res = await fetch(url, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${auth}`,
      'user-agent': 'allmanager-video-maker',
      'x-github-api-version': '2022-11-28',
      ...(body ? {'content-type': 'application/json'} : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GitHub ${method} ${url} → ${res.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
};

/**
 * Un jeton d'installation, restreint au dépôt de l'ERP et à la lecture du code : il
 * expire au bout d'une heure et n'est jamais écrit sur le disque.
 */
export const installationToken = async (cfg = config()) => {
  if (cfg.token) return cfg.token;
  if (!cfg.appKey) {
    throw new Error(
      [
        "Aucun accès au code de l'ERP n'est enregistré sur cette machine.",
        '',
        "`node tools/erp-source.mjs key --file <fichier>` enregistre la clé distribuée par l'équipe,",
        "sous la forme qu'elle a : le `.env` entier, la clé privée de l'App GitHub, ou un jeton",
        `personnel (fine-grained token sur ${cfg.repo}, permission « Contents: Read-only »).`,
      ].join('\n'),
    );
  }
  const jwt = appJwt(cfg);
  let install;
  try {
    install = await api(`https://api.github.com/repos/${cfg.repo}/installation`, {auth: jwt});
  } catch (error) {
    const status = /→ (\d{3})/.exec(String(error.message))?.[1];
    if (status === '401')
      throw new Error(
        [
          "Cette clé de lecture n'est pas (ou n'est plus) acceptée par GitHub : elle a été révoquée,",
          `ou elle n'appartient pas à l'App ${cfg.appId}. En redemander un « .env » à jour.`,
        ].join(' '),
      );
    if (status === '404') throw new Error(`L'App ${cfg.appId} n'est pas installée sur ${cfg.repo}.`);
    throw error;
  }
  const granted = await api(`https://api.github.com/app/installations/${install.id}/access_tokens`, {
    auth: jwt,
    method: 'POST',
    body: {repositories: [cfg.repo.split('/')[1]], permissions: {contents: 'read'}},
  });
  return granted.token;
};

/** Une saisie sans écho : un jeton collé ne doit pas rester à l'écran ni dans l'historique. */
const askSecret = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({input: process.stdin, output: process.stdout, terminal: true});
    let shown = false;
    rl._writeToOutput = (text) => {
      if (!shown) {
        rl.output.write(text);
        shown = true;
      }
    };
    rl.question(question, (answer) => {
      rl.output.write('\n');
      rl.close();
      resolve(answer.trim());
    });
  });

/**
 * Ce que le jeton ouvre vraiment : la branche de référence, c'est-à-dire exactement ce
 * que `sync` ira chercher. Sans cet appel, une faute de copie ne se verrait qu'au clone ;
 * et l'erreur brute de GitHub est un bloc JSON qu'on ne montre à personne. Le champ
 * `permissions` du dépôt, lui, ne prouve rien ici : il décrit les droits d'un utilisateur,
 * et un jeton d'installation le reçoit à `false` alors qu'il lit très bien.
 */
const checkToken = async (token) => {
  const cfg = config();
  try {
    await api(`https://api.github.com/repos/${cfg.repo}/branches/${cfg.branch}`, {auth: token});
  } catch (error) {
    const status = /→ (\d{3})/.exec(String(error.message))?.[1];
    if (status === '401')
      throw new Error("Ce jeton n'est pas reconnu par GitHub : il est expiré, révoqué, ou incomplètement collé.");
    if (status === '403' || status === '404')
      throw new Error(
        `Ce jeton est valide mais n'ouvre pas ${cfg.repo}. Il lui faut ce dépôt, en « Contents: Read-only ».`,
      );
    throw error;
  }
  return cfg.repo;
};

/**
 * L'accès vit dans .env, que git ignore : chaque valeur vérifiée remplace l'ancienne à sa
 * place dans le fichier, qui ne bouge pas pour le reste — un `.env` porte aussi la clé de
 * la musique et les commentaires qui expliquent chaque ligne, qu'une réinstallation ne doit
 * ni emporter ni désaccorder. Une valeur nulle efface sa ligne : enregistrer une
 * forme d'accès retire l'autre, sinon un jeton périmé continuerait de passer devant la clé
 * qu'on vient de poser. Les droits sont refermés sur le propriétaire là où le système le
 * permet : sous Windows, `chmod` ne pilote que le bit lecture seule, et le fichier reste
 * lisible par tout ce qui tourne sous cette session.
 */
const mergeEnv = (values) => {
  const written = new Set();
  const lines = (fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8').split('\n') : []).flatMap((line) => {
    const key = Object.keys(values).find((k) => new RegExp(`^\\s*${k}\\s*=`).test(line));
    if (!key) return [line];
    written.add(key);
    return values[key] == null ? [] : [`${key}=${values[key]}`];
  });
  const body = [
    ...lines.filter((line, i, all) => line.trim() || all[i + 1]?.trim()),
    ...Object.entries(values)
      .filter(([key, value]) => value != null && !written.has(key))
      .map(([key, value]) => `${key}=${value}`),
    '',
  ];
  fs.writeFileSync(ENV_FILE, body.join('\n'), {mode: 0o600});
  fs.chmodSync(ENV_FILE, 0o600);
};

const saveToken = (token) => mergeEnv({ERP_GITHUB_TOKEN: token, ERP_APP_PRIVATE_KEY: null});

/**
 * Le `.env` que toute l'équipe recopie : la clé de l'App sur une ligne, et rien à poser
 * ailleurs. Elle est essayée avant d'être empaquetée — une clé qui n'ouvre pas le dépôt
 * se découvre ici, pas sur dix postes. Ses droits sont refermés comme ceux d'un jeton —
 * donc sans effet sous Windows : le fichier qu'on distribue s'y protège autrement.
 */
export const packEnv = async (pemPath, out = ENV_FILE) => {
  const cfg = {...config(), token: '', appKey: fs.readFileSync(pemPath, 'utf8')};
  const repo = await checkToken(await installationToken(cfg));
  const body = [
    "# L'accès en lecture seule au code de l'ERP — studio vidéo All Manager.",
    '# À poser à la racine du dépôt, nommé « .env ». « npm run erp:sync » fait le reste.',
    '',
    `ERP_APP_ID=${cfg.appId}`,
    `ERP_APP_PRIVATE_KEY=${Buffer.from(cfg.appKey).toString('base64')}`,
    '',
  ];
  fs.writeFileSync(out, body.join('\n'), {mode: 0o600});
  fs.chmodSync(out, 0o600);
  return {out, repo};
};

export const login = async () => {
  const token = await askSecret('Collez le jeton GitHub (il ne s\'affichera pas), puis Entrée : ');
  if (!token) throw new Error('Aucun jeton saisi.');
  const repo = await checkToken(token);
  saveToken(token);
  return repo;
};

/** Les clés qui décrivent un accès : enregistrer l'une doit effacer les autres. */
const ACCESS_KEYS = ['ERP_APP_ID', 'ERP_APP_PRIVATE_KEY', 'ERP_GITHUB_TOKEN'];

/** Ce qu'un `.env` reçu apporte en plus de l'accès, et qu'on recopie tel quel. */
const EXTRA_KEYS = ['ELEVENLABS_API_KEY', 'ERP_REPO', 'ERP_BRANCH'];

/**
 * La clé d'accès telle qu'elle arrive vraiment sur un poste — on ne demande jamais à la
 * personne sous quelle forme elle l'a reçue : le `.env` de l'équipe collé en entier, la
 * clé privée de l'App (`.pem` ou base64 sur une ligne), ou un fine-grained token
 * personnel. Chacune se reconnaît d'elle-même.
 */
export const readKey = (raw) => {
  const text = String(raw).trim();
  const compact = text.replace(/\s+/g, '');
  const appKey = (value) => ({
    form: "la clé privée de l'App GitHub",
    values: {ERP_APP_ID: DEFAULTS.ERP_APP_ID, ERP_APP_PRIVATE_KEY: value, ERP_GITHUB_TOKEN: null},
  });

  if (!text) throw new Error('Aucune clé reçue : le fichier est vide.');
  if (text.includes('PRIVATE KEY') && !/^\s*[A-Z0-9_]+\s*=/m.test(text))
    return appKey(Buffer.from(text).toString('base64'));
  if (compact.length > 200 && /^[A-Za-z0-9+/]+=*$/.test(compact)) {
    if (Buffer.from(compact, 'base64').toString('utf8').includes('PRIVATE KEY')) return appKey(compact);
  }
  if (/^(github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{20,}|[0-9a-f]{40})$/.test(compact))
    return {
      form: 'un jeton personnel',
      values: {ERP_GITHUB_TOKEN: compact, ERP_APP_ID: null, ERP_APP_PRIVATE_KEY: null},
    };

  const env = parseEnv(text);
  if (env.ERP_APP_PRIVATE_KEY || env.ERP_GITHUB_TOKEN) {
    const values = Object.fromEntries(ACCESS_KEYS.map((key) => [key, env[key] ?? null]));
    for (const key of EXTRA_KEYS) if (env[key]) values[key] = env[key];
    if (values.ERP_APP_PRIVATE_KEY && !values.ERP_APP_ID) values.ERP_APP_ID = DEFAULTS.ERP_APP_ID;
    return {form: "le « .env » de l'équipe", values};
  }

  throw new Error(
    [
      "Ce n'est aucune des formes attendues pour la clé d'accès au code de l'ERP.",
      "On attend le contenu du « .env » distribué par l'équipe, une clé privée d'App GitHub",
      '(`.pem` ou base64), ou un fine-grained token `github_pat_…`.',
    ].join(' '),
  );
};

/**
 * La clé reçue, essayée sur GitHub *avant* d'être écrite : une faute de copie se voit ici
 * plutôt que trois étapes plus loin, quand `sync` échoue sans que personne sache pourquoi.
 */
export const recordKey = async (raw) => {
  const {form, values} = readKey(raw);
  const repo = await checkToken(
    await installationToken({
      ...config(),
      token: values.ERP_GITHUB_TOKEN || '',
      appKey: values.ERP_APP_PRIVATE_KEY || '',
      appId: values.ERP_APP_ID || DEFAULTS.ERP_APP_ID,
    }),
  );
  mergeEnv(values);
  return {form, repo, music: Boolean(parseEnvFile(ENV_FILE).ELEVENLABS_API_KEY)};
};

const git = (args, {cwd = ROOT, token} = {}) => {
  const auth = token ? ['-c', `http.extraheader=Authorization: Basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`] : [];
  return execFileSync('git', [...auth, ...args], {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
};

/**
 * Le miroir est un clone partiel : chaque commande qui matérialise des fichiers va
 * chercher les blobs manquants sur le remote. Elles portent donc toutes le jeton, pas
 * seulement `clone` et `fetch` — sinon git réclame un identifiant sur un poste qui n'a
 * jamais été connecté à GitHub.
 */
const sparse = (token) => {
  git(['-C', CHECKOUT, 'sparse-checkout', 'init', '--cone'], {token});
  git(['-C', CHECKOUT, 'sparse-checkout', 'set', ...SPARSE_PATHS], {token});
};

/** Le miroir, cloné s'il manque, remis sur la branche de référence s'il est là. */
export const sync = async ({fromLocal = false} = {}) => {
  const cfg = config();
  const fresh = !fs.existsSync(path.join(CHECKOUT, '.git'));
  const source = fromLocal ? pathToFileURL(cfg.localCheckout).href : `https://github.com/${cfg.repo}.git`;
  const token = fromLocal ? undefined : await installationToken();

  if (fresh) {
    fs.rmSync(CHECKOUT, {recursive: true, force: true});
    git(['clone', '--filter=blob:none', '--depth=1', '--no-checkout', '--branch', cfg.branch, source, CHECKOUT], {token});
    sparse(token);
    git(['-C', CHECKOUT, 'checkout', cfg.branch], {token});
  } else {
    git(['-C', CHECKOUT, 'remote', 'set-url', 'origin', source]);
    git(['-C', CHECKOUT, 'fetch', '--depth=1', '--prune', 'origin', cfg.branch], {token});
    sparse(token);
    git(['-C', CHECKOUT, 'reset', '--hard', `origin/${cfg.branch}`], {token});
    git(['-C', CHECKOUT, 'clean', '-fd']);
  }
  return status();
};

export const status = () => {
  if (!fs.existsSync(path.join(CHECKOUT, '.git'))) return null;
  const [sha, date, subject] = git(['-C', CHECKOUT, 'log', '-1', '--format=%h%n%ci%n%s']).split('\n');
  return {sha, date, subject, paths: SPARSE_PATHS, dir: CHECKOUT};
};

const print = (s) => {
  if (!s) {
    console.log("Aucun miroir : `node tools/erp-source.mjs sync` pour le créer.");
    return;
  }
  console.log(`erp-source/  ${s.sha}  ${s.date}\n  ${s.subject}\n  ${s.paths.join('  ')}`);
};

const main = async () => {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'key') {
      const file = rest[0] === '--file' ? rest[1] : rest[0];
      const {form, repo, music} = await recordKey(file ? fs.readFileSync(file, 'utf8') : fs.readFileSync(0, 'utf8'));
      console.log(`Accès vérifié sur ${repo} (${form}) et enregistré dans .env.`);
      console.log(
        music
          ? 'La clé de la musique est là aussi : « npm run erp:sync » peut suivre.'
          : "Pas de clé ElevenLabs dans ce fichier : tout marchera sauf la musique composée.",
      );
    } else if (command === 'login') {
      const repo = await login();
      console.log(`Jeton vérifié sur ${repo} et enregistré dans .env — « npm run erp:sync » peut suivre.`);
    } else if (command === 'sync') print(await sync({fromLocal: rest.includes('--from-local')}));
    else if (command === 'status') print(status());
    else if (command === 'token') console.log(await installationToken());
    else if (command === 'pack-env') {
      if (!rest[0]) throw new Error('usage: pack-env <clé privée .pem de l\'App> [destination]');
      const {out, repo} = await packEnv(rest[0], rest[1]);
      console.log(`Clé vérifiée sur ${repo}. Le .env à distribuer : ${out}`);
    } else {
      console.error(
        'usage: node tools/erp-source.mjs <key [--file <fichier>] | login | sync [--from-local] | status | token | pack-env <clé.pem>>',
      );
      process.exitCode = 2;
    }
  } catch (error) {
    console.error(String(error.message ?? error));
    process.exitCode = 1;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
