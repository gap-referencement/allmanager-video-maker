#!/usr/bin/env node
/**
 * Contrôle d'un rendu AVANT de le livrer — ce que le lint du plan ne peut pas voir,
 * parce que ça vient du rendu et pas du montage : une image noire ou blanche (une
 * police, un média qui n'a pas chargé), un écran figé trop longtemps, une piste audio
 * vide ou mal réglée, une durée qui n'est pas celle du plan. Et une planche-contact par
 * tranche de 16 s, à relire image par image : c'est là qu'on voit un champ coupé par le
 * cadrage, un texte de trop dans un PDF, un curseur posé sur ce qu'il faut lire.
 *
 *   npm run qa -- <slug> [final|draft|final_web|<nom>] [--max=<secondes>]
 *
 * Le plafond de durée vient du plan (`npm run plan -- <slug> --json`, BUDGET.<genre>.max) ;
 * `--max` le remplace. Sort en erreur dès qu'un point est à reprendre. Un point signalé
 * peut être justifié (la carte de fin est figée par nature) — mais il doit avoir été
 * regardé.
 *
 * Écrit en Node et non en shell : le contrôle qui autorise une livraison doit tourner à
 * l'identique sur macOS et sous Windows, où ni bash ni awk ne sont acquis.
 */
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const die = (message, code = 2) => {
  console.error(message);
  process.exit(code);
};

const usage = () => die('usage : npm run qa -- <slug> [final|draft|final_web|<nom>] [--max=<secondes>]');

/**
 * ffmpeg et ffprobe disent l'essentiel sur stderr : les deux flux sont lus comme un
 * seul texte. Un outil absent est une panne d'installation, pas un rendu à reprendre —
 * d'où la sortie 2, comme les erreurs d'usage.
 */
const run = (bin, args, {check = false} = {}) => {
  const result = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (result.error?.code === 'ENOENT')
    die(
      `${bin} introuvable : il faut ffmpeg (macOS « brew install ffmpeg », Windows « winget install Gyan.FFmpeg ») pour contrôler un rendu`
    );
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (check && result.status !== 0) die(`${bin} a échoué :\n${text.trim()}`, 1);
  return text;
};

const ffprobe = (args, file) => run('ffprobe', ['-v', 'error', ...args, file]).trim();
const s1 = (n) => Number(n).toFixed(1);

let slug = '';
let which = 'final';
let max = '';
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--max=')) max = arg.slice('--max='.length);
  else if (arg.startsWith('--')) {
    console.error(`argument inconnu : ${arg}`);
    usage();
  } else if (!slug) slug = arg;
  else which = arg;
}
if (!slug) usage();
if (!/^[A-Za-z0-9_-]+$/.test(which))
  die(`nom de rendu invalide : ${which} (le fichier est videos/${slug}/out/<nom>.mp4)`);
if (max && !/^[0-9]+([.][0-9]+)?$/.test(max)) die(`--max attend des secondes : ${max}`);

const FILE = path.join(ROOT, 'videos', slug, 'out', `${which}.mp4`);
const QA = path.join(ROOT, 'videos', slug, 'out', 'qa');
if (!fs.existsSync(FILE)) die(`rendu introuvable : ${FILE}`);
fs.mkdirSync(QA, {recursive: true});

/** Un filtre d'analyse : ffmpeg n'écrit aucun fichier, il ne fait que parler sur stderr. */
const analyse = (filter) =>
  run('ffmpeg', ['-v', 'info', '-nostats', '-i', FILE, '-vf', filter, '-an', '-f', 'null', '-']);

let failed = false;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => {
  console.log(`  ✗ ${m}`);
  failed = true;
};
const note = (m) => console.log(`  · ${m}`);

console.log(`== ${FILE}`);

// --- Le plan -------------------------------------------------------------------
// Le plan dit la durée attendue et le plafond de son genre : le rendu doit les respecter.
const plan = (() => {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'plan-info.mjs'), slug, '--json'], {
    encoding: 'utf8',
  });
  try {
    const info = JSON.parse(result.stdout);
    return info.refused ? null : info;
  } catch {
    return null;
  }
})();

if (plan) {
  note(`plan : ${s1(plan.duration)} s, budget « ${plan.budget.name} » (max ${plan.budget.max} s)`);
  if (!max) max = String(plan.budget.max);
} else {
  bad(`le plan ne se lit pas (npm run plan -- ${slug} pour voir pourquoi) : ce rendu vient-il de ce plan ?`);
}

// --- Le fichier -----------------------------------------------------------------
const [width, height, rate] = ffprobe(
  ['-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0'],
  FILE
).split(',');
const [num, den] = rate.split('/');
const fps = Number((Number(num) / (Number(den) || 1)).toPrecision(6));
const duration = Number(ffprobe(['-show_entries', 'format=duration', '-of', 'csv=p=0'], FILE));
const audioStreams = ffprobe(['-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0'], FILE)
  .split('\n')
  .filter((line) => line.trim()).length;
note(`${width}×${height}, ${fps} fps, ${s1(duration)} s`);

if (plan) {
  if (Math.abs(duration - plan.duration) <= 0.2) ok(`durée ${s1(duration)} s = celle du plan`);
  else bad(`durée ${s1(duration)} s ≠ plan ${s1(plan.duration)} s : le rendu date d'un autre montage, le refaire`);
}
if (max) {
  if (duration <= Number(max)) ok(`durée ${s1(duration)} s ≤ ${max} s`);
  else bad(`durée ${s1(duration)} s > ${max} s : le budget est dépassé, couper une étape`);
}

// --- Les images mortes ----------------------------------------------------------
// blackdetect : une image dont 99 % des pixels sont sous 10 % de luminance, ≥ 0,2 s.
// En négatif, la même règle attrape le blanc — un écran ou un média qui n'a pas chargé.
const detect = (filter) =>
  [...analyse(filter).matchAll(/black_start:([0-9.]+) black_end:([0-9.]+)/g)].map(
    ([, start, end]) => `${start} → ${end} s`
  );
const black = detect('blackdetect=d=0.2:pix_th=0.10:pic_th=0.99');
const white = detect('negate,blackdetect=d=0.2:pix_th=0.10:pic_th=0.99');

// Un écran figé sur lequel la vidéo se termine n'a pas de durée : c'est la carte de fin,
// qui ne bouge plus une fois entrée — on la signale, on ne la compte pas.
const frozen = [];
let pending = null;
for (const line of analyse('freezedetect=n=-50dB:d=4').split('\n')) {
  const start = /freeze_start:\s*([0-9.]+)/.exec(line);
  if (start) {
    pending = start[1];
    continue;
  }
  const held = /freeze_duration:\s*([0-9.]+)/.exec(line);
  if (held) {
    frozen.push(`${pending ?? ''} s, pendant ${held[1]} s`);
    pending = null;
  }
}
const finalFreeze = pending;

if (!black.length) ok('aucune image noire');
else bad(`image noire (un média qui n'a pas chargé ?) : ${black.join(';')}`);
if (!white.length) ok('aucune image blanche');
else bad(`image blanche (un écran, une police qui n'a pas chargé ?) : ${white.join(';')}`);
if (!frozen.length) ok('aucun écran figé de plus de 4 s au milieu de la vidéo');
else
  bad(
    `écran figé ≥ 4 s — un arrêt sur image ne dure que le temps de lire, et une dérive le garde vivant : ${frozen.join(';')}`
  );
if (finalFreeze) note(`figé de ${finalFreeze} s jusqu'à la fin : la carte de fin, normal si elle commence là`);

// --- Le son ---------------------------------------------------------------------
// La musique est celle que le plan déclare (MUSIC dans plan.ts, jouée par <FeatureVideo>) :
// une ambiance du catalogue, ou une piste générée pour cette vidéo. Toutes sont normalisées
// à −18 LUFS et jouées à 1 — le rendu doit tomber entre −22 et −14 LUFS intégrés (YouTube
// ramène à −14, et ne monte jamais). Et la musique finit en fondu sur la carte de fin : la
// dernière demi-seconde est quasi muette. Un plan sans MUSIC est une vidéo muette, et le
// rendu ne doit alors porter aucune piste.
const integratedLoudness = () => {
  let seen = false;
  for (const line of run('ffmpeg', [
    '-v',
    'info',
    '-nostats',
    '-i',
    FILE,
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
  return '-99';
};

// Une vidéo sans musique sort muette de deux façons : sans piste du tout (`--muted`), ou
// avec la piste silencieuse que Remotion pose d'office. Les deux passent ; du son, non.
const wantsMusic = plan ? Boolean(plan.music) : true;
if (audioStreams === 0 && !wantsMusic) {
  ok('muet : aucune piste audio, et le plan ne déclare pas de musique');
} else if (audioStreams === 0) {
  bad('pas de piste audio : le plan déclare une musique (MUSIC dans plan.ts) et le rendu ne la porte pas');
} else if (!wantsMusic) {
  const measured = integratedLoudness();
  if (Number(measured) < -60) ok(`muet : la piste audio est vide (${measured} LUFS)`);
  else bad(`du son (${measured} LUFS) alors que le plan ne déclare pas de MUSIC : déclarer la musique, ou la retirer`);
} else {
  const measured = integratedLoudness();
  const loud = Number(measured);
  if (loud >= -22 && loud <= -14) ok(`musique à ${measured} LUFS`);
  else if (loud < -40)
    bad(
      `piste audio présente mais silencieuse (${measured} LUFS) : le fichier de la piste manque (public/brand/music/ pour le catalogue, public/${slug}/music/ pour une piste générée) ?`
    );
  else
    bad(
      `musique à ${measured} LUFS, hors de −22…−14 : la piste n'est pas passée par « npm run music:add » ni par la génération, ou level ≠ 1`
    );

  const tailText = run('ffmpeg', [
    '-v',
    'info',
    '-nostats',
    '-sseof',
    '-0.5',
    '-i',
    FILE,
    '-vn',
    '-af',
    'volumedetect',
    '-f',
    'null',
    '-',
  ]);
  const tail = /mean_volume:\s*(-?[0-9.]+)/.exec(tailText)?.[1] ?? null;
  if ((tail === null ? -91 : Number(tail)) < -30)
    ok(`la musique finit en fondu (dernière demi-seconde à ${tail ?? '?'} dB)`);
  else
    bad(
      `la musique finit en coupe sèche (dernière demi-seconde à ${tail ?? '?'} dB) : cards.outro trop court, ou <Music> hors de <FeatureVideo> ?`
    );
}

// --- La relecture ---------------------------------------------------------------
for (const file of fs.readdirSync(QA)) if (/^sheet-.*\.png$/.test(file)) fs.rmSync(path.join(QA, file));
run(
  'ffmpeg',
  ['-v', 'error', '-y', '-i', FILE, '-vf', 'fps=1,scale=480:-1,tile=4x4', path.join(QA, 'sheet-%02d.png')],
  {
    check: true,
  }
);
note(`planches-contact (1 image/s) : ${path.join(QA, 'sheet-*.png')} — les lire une par une avant de livrer`);

if (failed) {
  console.log('== À reprendre (ou à justifier) avant de livrer.');
  process.exit(1);
}
console.log('== Rien à signaler sur le fichier ; reste la relecture des planches.');
