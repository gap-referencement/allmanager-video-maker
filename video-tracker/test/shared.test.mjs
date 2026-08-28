import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {asciiFileName, chapterAt, fmtSeconds, fmtTime, isKind, isSlug, plural, slugify, unitName} from '../shared.mjs';

describe('slugify', () => {
  it('enlève les accents, la casse et la ponctuation', () => {
    assert.equal(slugify('Contrôle des ARC'), 'controle-des-arc');
    assert.equal(slugify('  Écrire ses retours — sur le PDF !  '), 'ecrire-ses-retours-sur-le-pdf');
  });
  it('ne laisse jamais de tiret au bord', () => {
    assert.equal(slugify('!!! bonjour !!!'), 'bonjour');
    assert.equal(slugify('—'), '');
  });
  it('accepte ce qui n’est pas une chaîne', () => {
    assert.equal(slugify(null), '');
    assert.equal(slugify(undefined), '');
    assert.equal(slugify(42), '42');
  });
});

describe('asciiFileName', () => {
  it('garde le point, le tiret et le tiret bas', () => {
    assert.equal(asciiFileName('Capture d’écran.png'), 'Capture-d-ecran.png');
    assert.equal(asciiFileName('mon_fichier-2.mp4'), 'mon_fichier-2.mp4');
  });
  it('ne laisse pas un nom commencer par un point', () => {
    assert.equal(asciiFileName('...caché'), 'cache');
  });
});

describe('fmtTime', () => {
  it('écrit les minutes et les dixièmes à la française', () => {
    assert.equal(fmtTime(62.44), '1:02,4');
    assert.equal(fmtTime(0), '0:00,0');
    assert.equal(fmtTime(600), '10:00,0');
  });
  it('ne descend jamais sous zéro', () => {
    assert.equal(fmtTime(-5), '0:00,0');
    assert.equal(fmtTime(NaN), '0:00,0');
    assert.equal(fmtTime(undefined), '0:00,0');
  });
});

describe('fmtSeconds', () => {
  it('écrit une durée courte avec la virgule', () => {
    assert.equal(fmtSeconds(2.44), '2,4 s');
    assert.equal(fmtSeconds(0), '0,0 s');
  });
});

describe('plural', () => {
  it('accorde à partir de deux', () => {
    assert.equal(plural(0, 'brouillon'), '0 brouillon');
    assert.equal(plural(1, 'brouillon'), '1 brouillon');
    assert.equal(plural(3, 'brouillon'), '3 brouillons');
  });
});

describe('chapterAt', () => {
  const render = {
    chapters: [
      {name: 'ouverture', start: 0},
      {name: 'arc', start: 12},
      {name: 'fin', start: 30},
    ],
  };
  it('trouve le chapitre sous un instant, et le temps local dedans', () => {
    assert.deepEqual(chapterAt(render, 0), {name: 'ouverture', local: 0});
    assert.deepEqual(chapterAt(render, 12), {name: 'arc', local: 0});
    assert.equal(chapterAt(render, 20).name, 'arc');
    assert.equal(chapterAt(render, 20).local, 8);
    assert.equal(chapterAt(render, 999).name, 'fin');
  });
  it('tolère un rendu sans chapitre', () => {
    assert.equal(chapterAt(null, 3), null);
    assert.equal(chapterAt({}, 3), null);
    assert.equal(chapterAt({chapters: []}, 3), null);
  });
});

describe('isKind / isSlug / unitName', () => {
  it('ne connaît que les deux socles', () => {
    assert.ok(isKind('demo'));
    assert.ok(isKind('marketing'));
    assert.equal(isKind('autre'), false);
    assert.equal(isKind('toString'), false);
  });
  it('refuse tout ce qui pourrait sortir d’un dossier', () => {
    assert.ok(isSlug('controle-des-arc'));
    assert.ok(isSlug('2026-08-27-cb2b'));
    assert.equal(isSlug('../etc'), false);
    assert.equal(isSlug('Majuscule'), false);
    assert.equal(isSlug(''), false);
    assert.equal(isSlug(undefined), false);
  });
  it('nomme le découpage selon le socle', () => {
    assert.equal(unitName('demo'), 'scène');
    assert.equal(unitName('marketing'), 'chapitre');
    assert.equal(unitName('inconnu'), 'chapitre');
  });
});
