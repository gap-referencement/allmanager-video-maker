#!/usr/bin/env node
/**
 * Ingestion d'une musique dans le socle : normaliser, encoder, ranger.
 *
 *   npm run music:add -- <fichier téléchargé> <id>
 *
 * Toutes les pistes sortent au même niveau — −18 LUFS intégrés, vraie crête −1,5 dBTP,
 * `loudnorm` de ffmpeg en deux passes — pour qu'un seul réglage de volume dans <Music>
 * vaille pour toutes. MP3 192 kbps, 44,1 kHz, sans métadonnées. Le fichier va dans
 * public/brand/music/<id>.mp3, suivi par git comme les polices.
 *
 * Reste à faire à la main, et le script le rappelle : l'entrée dans src/audio/tracks.ts
 * (avec la durée imprimée ici) et la ligne dans public/brand/music/LICENSES.md.
 *
 * Écrit en Node et non en shell : le socle doit s'utiliser à l'identique sur macOS et
 * sous Windows.
 */
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = 'I=-18:TP=-1.5:LRA=11';

const die = (message, code = 2) => {
  console.error(message);
  process.exit(code);
};

/** ffmpeg parle sur stderr, y compris pour le JSON de loudnorm : les deux flux n'en font qu'un. */
const run = (bin, args, {check = false} = {}) => {
  const result = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (result.error?.code === 'ENOENT')
    die(
      `${bin} introuvable : il faut ffmpeg (macOS « brew install ffmpeg », Windows « winget install Gyan.FFmpeg ») pour normaliser une piste`
    );
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (check && result.status !== 0) die(`${bin} a échoué :\n${text.trim()}`, 1);
  return text;
};

const [src = '', id = ''] = process.argv.slice(2);
if (!src || !id) die('usage : npm run music:add -- <fichier téléchargé> <id>');
if (!/^[a-z0-9-]+$/.test(id)) die(`id invalide « ${id} » : minuscules, chiffres et tirets (c'est la clé de TRACKS)`);
if (!fs.existsSync(src) || !fs.statSync(src).isFile()) die(`fichier introuvable : ${src}`);

const dir = path.join(ROOT, 'public', 'brand', 'music');
const out = path.join(dir, `${id}.mp3`);
fs.mkdirSync(dir, {recursive: true});

console.log(`== ${src} → ${out}`);

// --- Passe 1 : mesurer ------------------------------------------------------------
const measured = (() => {
  const text = run('ffmpeg', [
    '-hide_banner',
    '-nostats',
    '-i',
    src,
    '-vn',
    '-af',
    `loudnorm=${TARGET}:print_format=json`,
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
if (!measured?.input_i) die("loudnorm n'a rien mesuré : le fichier est-il bien de l'audio ?", 1);
console.log(`  · source : ${measured.input_i} LUFS, crête ${measured.input_tp} dBTP, LRA ${measured.input_lra} LU`);

// --- Passe 2 : appliquer, encoder ---------------------------------------------------
run(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    src,
    '-vn',
    '-af',
    `loudnorm=${TARGET}:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true`,
    '-ar',
    '44100',
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '192k',
    '-map_metadata',
    '-1',
    out,
  ],
  {check: true}
);

// --- Contrôle ---------------------------------------------------------------------
const loud = (() => {
  let seen = false;
  for (const line of run('ffmpeg', [
    '-hide_banner',
    '-nostats',
    '-i',
    out,
    '-vn',
    '-af',
    'ebur128',
    '-f',
    'null',
    '-',
  ]).split('\n')) {
    if (/Integrated loudness/.test(line)) seen = true;
    else if (seen) {
      const m = /^\s*I:\s+(-?[0-9.]+)/.exec(line);
      if (m) return m[1];
    }
  }
  return '?';
})();
const duration = Number(
  run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).trim()
);
const bytes = fs.statSync(out).size;
const size = bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.round(bytes / 1024)} Ko`;
console.log(`  · rangé : ${loud} LUFS, ${duration.toFixed(1)} s, ${size}`);

console.log(`
== Reste à déclarer, à la main :
  src/audio/tracks.ts             '${id}': {file: '${id}.mp3', duration: ${Math.round(duration)}, …}
  public/brand/music/LICENSES.md  la ligne « ${id}.mp3 » : source, licence, téléchargée le ${new Date().toISOString().slice(0, 10)}`);
