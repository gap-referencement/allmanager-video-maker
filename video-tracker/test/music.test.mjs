import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import * as M from '../music.mjs';

/** Un montage marketing : les chapitres couvrent la vidéo du premier au dernier frame. */
const marketing = {
  duration: 40,
  chapters: [
    {name: 'intro', start: 0, duration: 10},
    {name: 'feature', start: 10, duration: 20},
    {name: 'outro', start: 30, duration: 10},
  ],
};

/** Un montage de démo : les scènes sont encadrées par la carte-titre et la carte de fin. */
const demo = {
  duration: 30,
  chapters: [
    {name: 'open', start: 3, duration: 5},
    {name: 'act', start: 8, duration: 9.5},
    {name: 'proof', start: 17.5, duration: 7.5},
  ],
};

describe('spansOf', () => {
  it('suit les chapitres quand ils couvrent toute la vidéo', () => {
    assert.deepEqual(
      M.spansOf(marketing).map((s) => s.name),
      ['intro', 'feature', 'outro']
    );
  });
  it('encadre les scènes d’une démo par ses deux cartes', () => {
    assert.deepEqual(
      M.spansOf(demo).map((s) => [s.name, s.from, s.to]),
      [
        ['carte-titre', 0, 3],
        ['open', 3, 8],
        ['act', 8, 17.5],
        ['proof', 17.5, 25],
        ['carte-de-fin', 25, 30],
      ]
    );
  });
  it('ne rend rien d’un plan vide', () => {
    assert.deepEqual(M.spansOf({duration: 0, chapters: []}), []);
  });
});

describe('sectionsOf', () => {
  it('rend des tranches dont la somme est exactement la durée de la vidéo', () => {
    for (const plan of [marketing, demo, {duration: 109.2, chapters: marketing.chapters}]) {
      const total = M.sectionsOf(plan).reduce((sum, s) => sum + s.ms, 0);
      assert.equal(total, Math.round(plan.duration * 1000), `${plan.duration} s`);
    }
  });
  it('fusionne une tranche trop courte pour le service dans sa voisine', () => {
    const plan = {
      duration: 20,
      chapters: [
        {name: 'a', start: 0, duration: 1.5},
        {name: 'b', start: 1.5, duration: 8.5},
        {name: 'c', start: 10, duration: 10},
      ],
    };
    const sections = M.sectionsOf(plan);
    assert.deepEqual(
      sections.map((s) => s.name),
      ['a + b', 'c']
    );
    assert.ok(sections.every((s) => s.ms >= M.SECTION.min * 1000));
  });
  it('fusionne aussi une dernière tranche trop courte, qui n’a pas de suivante', () => {
    const plan = {
      duration: 12,
      chapters: [
        {name: 'a', start: 0, duration: 10},
        {name: 'b', start: 10, duration: 2},
      ],
    };
    assert.deepEqual(
      M.sectionsOf(plan).map((s) => s.name),
      ['a + b']
    );
  });
  it('coupe une tranche plus longue que ce que le service accepte', () => {
    const plan = {duration: 300, chapters: [{name: 'long', start: 0, duration: 300}]};
    const sections = M.sectionsOf(plan);
    assert.equal(sections.length, 3);
    assert.ok(sections.every((s) => s.ms <= M.SECTION.max * 1000));
    assert.equal(
      sections.reduce((sum, s) => sum + s.ms, 0),
      300_000
    );
  });
  it('reprend l’ambiance écrite pour chaque chapitre, et seulement celle-là', () => {
    const intent = {sections: {intro: 'airy opening', outro: 'final chord'}};
    const [first, middle, last] = M.sectionsOf(marketing, intent);
    assert.deepEqual(first.styles, ['airy opening']);
    assert.deepEqual(middle.styles, []);
    assert.deepEqual(last.styles, ['final chord']);
  });
  it('refuse un plan sans durée, et une vidéo plus longue que le service', () => {
    assert.throws(() => M.sectionsOf({duration: 0, chapters: []}), /durée/);
    assert.throws(() => M.sectionsOf({duration: 900, chapters: marketing.chapters}), /600/);
  });
});

describe('blankIntent', () => {
  it('garde ce qui était écrit et n’ouvre que les tranches du montage courant', () => {
    const before = {
      styles: ['ambient'],
      avoid: ['drums'],
      sections: {intro: 'airy opening', disparu: 'plus là'},
      history: [{n: 1}],
    };
    const intent = M.blankIntent(marketing, before);
    assert.deepEqual(Object.keys(intent.sections), ['intro', 'feature', 'outro']);
    assert.equal(intent.sections.intro, 'airy opening');
    assert.equal(intent.sections.feature, '');
    assert.deepEqual(intent.styles, ['ambient']);
    assert.deepEqual(intent.history, [{n: 1}]);
  });
  it('part d’une ambiance par défaut quand rien n’a été écrit', () => {
    const intent = M.blankIntent(demo);
    assert.ok(intent.styles.length);
    assert.ok(intent.avoid.includes('vocals'));
    assert.deepEqual(intent.history, []);
  });
});

describe('bodyOf', () => {
  it('redit l’ambiance d’ensemble à chaque tranche, sans jamais demander de paroles', () => {
    const intent = {styles: ['corporate', 'warm'], avoid: ['drums'], sections: {intro: 'airy opening'}};
    const body = M.bodyOf(M.sectionsOf(marketing, intent), intent);
    assert.equal(body.model_id, M.MODEL);
    assert.equal(body.composition_plan.chunks.length, 3);
    const [first] = body.composition_plan.chunks;
    assert.deepEqual(first.positive_styles, ['corporate', 'warm', 'airy opening']);
    assert.deepEqual(first.negative_styles, ['drums']);
    assert.ok(body.composition_plan.chunks.every((c) => c.text === '[instrumental]'));
    assert.equal(
      body.composition_plan.chunks.reduce((sum, c) => sum + c.duration_ms, 0),
      40_000
    );
  });
  it('accepte une ambiance écrite en une phrase plutôt qu’en liste', () => {
    const body = M.bodyOf(M.sectionsOf(marketing), {styles: 'corporate, warm piano'});
    assert.deepEqual(body.composition_plan.chunks[0].positive_styles, ['corporate', 'warm piano']);
  });
});

describe('staticPath', () => {
  it('donne le chemin que staticFile attend dans un plan', () => {
    assert.equal(M.staticPath('promo-2026', 'piste-2.mp3'), 'promo-2026/music/piste-2.mp3');
  });
});
