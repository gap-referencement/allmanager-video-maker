import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, describe, it} from 'node:test';
import * as L from '../lib.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-tracker-test-'));
after(() => fs.rmSync(tmp, {recursive: true, force: true}));

describe('slugOfTitle', () => {
  it('coupe un titre trop long sur un tiret', () => {
    const long = 'Le seul logiciel tout en un pour les menuisiers et les poseurs de France';
    const slug = L.slugOfTitle(long);
    assert.ok(slug.length <= 48, slug);
    assert.equal(slug.endsWith('-'), false);
    assert.ok(long.toLowerCase().startsWith(slug.replaceAll('-', ' ')));
  });
  it('laisse un titre court intact', () => {
    assert.equal(L.slugOfTitle('Contrôle des ARC'), 'controle-des-arc');
  });
});

describe('isAutoSlug', () => {
  it('ne reconnaît que les dossiers tirés au sort', () => {
    assert.ok(L.isAutoSlug('2026-08-27-cb2b'));
    assert.equal(L.isAutoSlug('controle-des-arc'), false);
    assert.equal(L.isAutoSlug('2026-08-27'), false);
    assert.equal(L.isAutoSlug('2026-08-27-cb2bx'), false);
  });
});

describe('deriveTitle', () => {
  it('prend la première ligne non vide du sujet', () => {
    assert.equal(L.deriveTitle({subject: '\n  Contrôle des ARC  \nautre chose'}), 'Contrôle des ARC');
  });
  it('coupe un sujet trop long avec des points de suspension', () => {
    const title = L.deriveTitle({subject: 'x'.repeat(200)});
    assert.equal(title.length, 70);
    assert.ok(title.endsWith('…'));
  });
  it('rend une chaîne vide quand il n’y a rien', () => {
    assert.equal(L.deriveTitle({}), '');
    assert.equal(L.deriveTitle({subject: '   \n  '}), '');
  });
});

describe('nextDraftNumber', () => {
  it('repart du plus grand numéro pris, pas du nombre de brouillons', () => {
    assert.equal(L.nextDraftNumber({drafts: []}), 1);
    assert.equal(L.nextDraftNumber({drafts: [{n: 1}, {n: 2}]}), 3);
    assert.equal(L.nextDraftNumber({drafts: [{n: 3}]}), 4);
    assert.equal(L.nextDraftNumber({drafts: [{n: 3}, {n: 7}, {n: 5}]}), 8);
  });
});

describe('normalizeState', () => {
  it('complète un état amputé au lieu de le laisser casser la liste', () => {
    const state = L.normalizeState({title: 'Une vidéo'}, 'marketing', 'ma-video');
    assert.equal(state.phase, 'brief');
    assert.deepEqual(state.comments, []);
    assert.deepEqual(state.drafts, []);
    assert.deepEqual(state.pending, {
      answers: false,
      comments: false,
      final: false,
      music: false,
      images: false,
      publications: false,
    });
    assert.deepEqual(state.music, {tracks: [], request: null});
    assert.deepEqual(state.images, {sets: [], request: null});
    assert.deepEqual(state.publications, {sets: [], request: null});
    assert.equal(typeof state.updatedAt, 'string');
    assert.equal(state.kind, 'marketing');
    assert.equal(state.slug, 'ma-video');
  });
  it('refuse une phase inconnue', () => {
    assert.equal(L.normalizeState({phase: 'nimporte'}, 'demo', 'x').phase, 'brief');
    assert.equal(L.normalizeState({phase: 'review'}, 'demo', 'x').phase, 'review');
  });
  it('jette la progression des états d’avant', () => {
    assert.equal('progress' in L.normalizeState({progress: {done: 3}}, 'demo', 'x'), false);
  });
  it('ne garde pas un previousSlugs douteux', () => {
    const state = L.normalizeState({previousSlugs: ['ok-1', '../evil', 42]}, 'demo', 'x');
    assert.deepEqual(state.previousSlugs, ['ok-1']);
  });
  it('rend null sur ce qui n’est pas un objet', () => {
    assert.equal(L.normalizeState(null, 'demo', 'x'), null);
    assert.equal(L.normalizeState('texte', 'demo', 'x'), null);
  });
});

describe('fromPath', () => {
  it('retrouve le genre et le dossier depuis un chemin de vidéo', () => {
    assert.deepEqual(L.fromPath(path.join(L.videosDir('marketing'), 'promo-2026')), {
      kind: 'marketing',
      slug: 'promo-2026',
    });
    assert.deepEqual(L.fromPath(path.join(L.videosDir('demo'), 'ma-demo', 'out')), {kind: 'demo', slug: 'ma-demo'});
  });
  it('rend null hors des socles', () => {
    assert.equal(L.fromPath('/tmp'), null);
    assert.equal(L.fromPath(L.videosDir('marketing')), null);
    assert.equal(L.fromPath(''), null);
  });
});

describe('isDisposable', () => {
  it('ne laisse retirer qu’une vidéo sans brief ni rendu', () => {
    assert.ok(L.isDisposable({answered: false, drafts: 0, final: false}));
    assert.equal(L.isDisposable({answered: true, drafts: 0, final: false}), false);
    assert.equal(L.isDisposable({answered: false, drafts: 2, final: false}), false);
    assert.equal(L.isDisposable({answered: false, drafts: 0, final: true}), false);
  });
});

describe('withLock', () => {
  it('rend la valeur et relâche le verrou', () => {
    const file = path.join(tmp, 'a.json');
    assert.equal(
      L.withLock(file, () => 42),
      42
    );
    assert.equal(fs.existsSync(`${file}.lock`), false);
  });
  it('relâche le verrou même quand le travail lève', () => {
    const file = path.join(tmp, 'b.json');
    assert.throws(
      () =>
        L.withLock(file, () => {
          throw new Error('boum');
        }),
      /boum/
    );
    assert.equal(fs.existsSync(`${file}.lock`), false);
  });
  it('casse un verrou abandonné par un processus mort', () => {
    const file = path.join(tmp, 'c.json');
    fs.writeFileSync(`${file}.lock`, '999999 vieux');
    const old = new Date(Date.now() - 60_000);
    fs.utimesSync(`${file}.lock`, old, old);
    assert.equal(
      L.withLock(file, () => 'repris'),
      'repris'
    );
  });
  it('refuse d’attendre indéfiniment un verrou tenu', () => {
    const file = path.join(tmp, 'd.json');
    fs.writeFileSync(`${file}.lock`, `${process.pid} maintenant`);
    assert.throws(() => L.withLock(file, () => 'jamais'), /verrou occupé/);
    fs.rmSync(`${file}.lock`);
  });
});

describe('uniquePath', () => {
  it('suffixe tant qu’un fichier porte le nom', () => {
    const dir = fs.mkdtempSync(path.join(tmp, 'u-'));
    assert.equal(L.uniquePath(dir, 'a.png'), path.join(dir, 'a.png'));
    fs.writeFileSync(path.join(dir, 'a.png'), '');
    assert.equal(L.uniquePath(dir, 'a.png'), path.join(dir, 'a-2.png'));
    fs.writeFileSync(path.join(dir, 'a-2.png'), '');
    assert.equal(L.uniquePath(dir, 'a.png'), path.join(dir, 'a-3.png'));
  });
});

describe('safeName', () => {
  it('ne laisse jamais passer un chemin', () => {
    assert.equal(L.safeName('../../etc/passwd'), 'passwd');
    assert.equal(L.safeName('/etc/hosts'), 'hosts');
    assert.equal(L.safeName(''), 'fichier');
    assert.equal(L.safeName(null), 'fichier');
  });
});
