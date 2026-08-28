#!/usr/bin/env node
/**
 * Les tests du socle : ce qui est pur et non trivial — le montage (chapitres, lint,
 * caméra, curseur) et le temps de lecture. Bundlés par esbuild comme les plans, puis
 * joués par `node --test`.
 *
 *   npm test
 */
import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {mkdirSync, readdirSync, rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'node_modules', '.cache', 'video-marketing', 'tests');
rmSync(dir, {recursive: true, force: true});
mkdirSync(dir, {recursive: true});

const suites = readdirSync(path.join(root, 'tests')).filter((f) => f.endsWith('.test.ts'));
if (suites.length === 0) {
  console.error('aucun test dans tests/');
  process.exit(1);
}

const outfiles = [];
for (const suite of suites) {
  const outfile = path.join(dir, suite.replace(/\.ts$/, '.mjs'));
  await build({
    entryPoints: [path.join(root, 'tests', suite)],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    sourcemap: 'inline',
    external: ['node:*', 'remotion', 'react', 'react-dom', '@remotion/*'],
    logLevel: 'silent',
  });
  outfiles.push(outfile);
}

const {status} = spawnSync(process.execPath, ['--test', ...outfiles], {stdio: 'inherit'});
process.exit(status ?? 1);
