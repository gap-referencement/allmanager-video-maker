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
 *   node tools/erp-source.mjs sync      le miroir existe et pointe sur origin/main
 *   node tools/erp-source.mjs status    ce que le miroir contient, et de quand il date
 *   node tools/erp-source.mjs token     un jeton d'installation (1 h), pour dépanner
 *
 * `sync --from-local` clone depuis un checkout local de l'ERP : le dépannage quand la
 * clé privée de l'App n'est pas encore sur la machine.
 */
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CHECKOUT = path.join(ROOT, 'erp-source');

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

const parseEnvFile = (file) => {
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
};

export const config = () => {
  const merged = {...DEFAULTS, ...parseEnvFile(path.join(ROOT, '.env')), ...process.env};
  return {
    repo: merged.ERP_REPO,
    branch: merged.ERP_BRANCH,
    appId: merged.ERP_APP_ID,
    token: merged.ERP_GITHUB_TOKEN || '',
    keyPath: merged.ERP_APP_PRIVATE_KEY || KEY_CANDIDATES.find((p) => fs.existsSync(p)) || '',
    localCheckout: merged.ERP_LOCAL_CHECKOUT,
  };
};

const b64url = (buf) => Buffer.from(buf).toString('base64url');

/** Le JWT que GitHub demande pour parler AU NOM DE L'APP (10 min max, horloge tolérée à 60 s). */
const appJwt = ({appId, keyPath}) => {
  const key = crypto.createPrivateKey(fs.readFileSync(keyPath, 'utf8'));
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
export const installationToken = async () => {
  const cfg = config();
  if (cfg.token) return cfg.token;
  if (!cfg.keyPath) {
    throw new Error(
      [
        "La clé privée de l'App GitHub est introuvable. Sur github.com → Settings → Developer settings →",
        `GitHub Apps → l'App ${cfg.appId} → « Generate a private key », puis déposer le .pem ici :`,
        `  ${KEY_CANDIDATES[0]}`,
        'Ou bien : ERP_APP_PRIVATE_KEY=/chemin/vers/la-cle.pem, ou ERP_GITHUB_TOKEN=<jeton>.',
        'En dépannage, sans clé : node tools/erp-source.mjs sync --from-local',
      ].join('\n'),
    );
  }
  const jwt = appJwt(cfg);
  const install = await api(`https://api.github.com/repos/${cfg.repo}/installation`, {auth: jwt});
  const granted = await api(`https://api.github.com/app/installations/${install.id}/access_tokens`, {
    auth: jwt,
    method: 'POST',
    body: {repositories: [cfg.repo.split('/')[1]], permissions: {contents: 'read'}},
  });
  return granted.token;
};

const git = (args, {cwd = ROOT, token} = {}) => {
  const auth = token ? ['-c', `http.extraheader=Authorization: Basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`] : [];
  return execFileSync('git', [...auth, ...args], {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
};

const sparse = () => {
  git(['-C', CHECKOUT, 'sparse-checkout', 'init', '--cone']);
  git(['-C', CHECKOUT, 'sparse-checkout', 'set', ...SPARSE_PATHS]);
};

/** Le miroir, cloné s'il manque, remis sur la branche de référence s'il est là. */
export const sync = async ({fromLocal = false} = {}) => {
  const cfg = config();
  const fresh = !fs.existsSync(path.join(CHECKOUT, '.git'));
  const source = fromLocal ? `file://${cfg.localCheckout}` : `https://github.com/${cfg.repo}.git`;
  const token = fromLocal ? undefined : await installationToken();

  if (fresh) {
    fs.rmSync(CHECKOUT, {recursive: true, force: true});
    git(['clone', '--filter=blob:none', '--depth=1', '--no-checkout', '--branch', cfg.branch, source, CHECKOUT], {token});
    sparse();
    git(['-C', CHECKOUT, 'checkout', cfg.branch]);
  } else {
    git(['-C', CHECKOUT, 'remote', 'set-url', 'origin', source]);
    git(['-C', CHECKOUT, 'fetch', '--depth=1', '--prune', 'origin', cfg.branch], {token});
    sparse();
    git(['-C', CHECKOUT, 'reset', '--hard', `origin/${cfg.branch}`]);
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
    if (command === 'sync') print(await sync({fromLocal: rest.includes('--from-local')}));
    else if (command === 'status') print(status());
    else if (command === 'token') console.log(await installationToken());
    else {
      console.error('usage: node tools/erp-source.mjs <sync [--from-local] | status | token>');
      process.exitCode = 2;
    }
  } catch (error) {
    console.error(String(error.message ?? error));
    process.exitCode = 1;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
