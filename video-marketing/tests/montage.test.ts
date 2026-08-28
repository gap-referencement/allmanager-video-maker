import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readingTime} from '../src/animation/reading-time';
import {WIDE, framingAt} from '../src/montage/camera';
import {buildTimeline, type Chapter} from '../src/montage/chapters';
import {assertCursor, cursorAt} from '../src/montage/cursor';
import {BUDGET} from '../src/montage/formats';
import {lintTimeline} from '../src/montage/lint';

const chapters = (): Chapter[] => [
  {
    name: 'intro',
    dur: 6,
    enter: {kind: 'cut'},
    exit: {kind: 'cut'},
    headlines: [{from: 0.2, to: 5.5, text: '**ALL MANAGER**, le logiciel des menuisiers'}],
    acts: [1, 2.5, 4],
  },
  {
    name: 'feature',
    dur: 8,
    headlines: [{from: 0.3, to: 7.4, text: '**SUIVEZ** chaque étape de la commande'}],
    focus: [{from: 3, to: 7, only: ['table']}],
    zoom: [{at: 2, scale: 1.4, cx: 0.3, cy: 0.4}],
    acts: [1, 2, 5, 6],
  },
];

test('buildTimeline pose les chapitres bout à bout', () => {
  const t = buildTimeline(chapters());
  assert.equal(t.duration, 14);
  assert.deepEqual(t.starts, {intro: 0, feature: 6});
  assert.deepEqual(
    t.chapters.map((c) => [c.name, c.start, c.duration]),
    [
      ['intro', 0, 6],
      ['feature', 6, 8],
    ]
  );
});

test('buildTimeline ramène à l’horloge de la vidéo ce qui est rendu à sa racine', () => {
  const t = buildTimeline(chapters());
  assert.deepEqual(
    t.headlines.map((h) => [h.from, h.to]),
    [
      [0.2, 5.5],
      [6.3, 13.4],
    ]
  );
  assert.deepEqual(t.acts, [1, 2.5, 4, 7, 8, 11, 12]);
});

test('buildTimeline laisse en secondes locales ce qui vit dans la Sequence du chapitre', () => {
  const feature = buildTimeline(chapters()).chapters[1];
  assert.deepEqual(
    feature.focus.map((f) => [f.from, f.to]),
    [[3, 7]]
  );
  assert.deepEqual(
    feature.zoom.map((k) => k.at),
    [2]
  );
});

test('buildTimeline refuse deux chapitres de même nom', () => {
  assert.throws(() => buildTimeline([...chapters(), {name: 'intro', dur: 3}]), /Deux chapitres/);
});

test('framingAt part du plan large et rejoint une clé unique', () => {
  const keys = [{at: 2, ease: 0.8, scale: 1.5, cx: 0.2, cy: 0.3}];
  assert.deepEqual(framingAt(keys, 0), WIDE);
  assert.deepEqual(framingAt(keys, 1.2), WIDE);
  assert.equal(framingAt(keys, 2).scale, 1.5);
  assert.equal(framingAt(keys, 5).scale, 1.5);
  const mid = framingAt(keys, 1.6);
  assert.ok(mid.scale > 1 && mid.scale < 1.5, `échelle intermédiaire attendue, reçu ${mid.scale}`);
});

test('framingAt tient une première clé posée à zéro sans mouvement', () => {
  const keys = [
    {at: 0, ...WIDE},
    {at: 3, scale: 1.3, cx: 0.5, cy: 0.5},
  ];
  assert.deepEqual(framingAt(keys, 0), {at: 0, ...WIDE});
  assert.equal(framingAt(keys, 1), keys[0]);
});

test('framingAt sans clé garde le plan large', () => {
  assert.deepEqual(framingAt([], 4), WIDE);
});

test('readingTime : 30 caractères par seconde, plus une demi-seconde, plancher 1,4 s', () => {
  assert.equal(readingTime('court'), 1.4);
  assert.equal(readingTime('a'.repeat(90)), 3.5);
  assert.equal(readingTime('**' + 'a'.repeat(90) + '**'), 3.5);
});

test('le lint accepte un montage propre', () => {
  assert.deepEqual(lintTimeline(buildTimeline(chapters()), {budget: BUDGET.presentation}), []);
});

test('le lint refuse un titre qu’on n’a pas le temps de lire', () => {
  const issues = lintTimeline(
    buildTimeline([{name: 'a', dur: 6, headlines: [{from: 0, to: 1, text: 'a'.repeat(90)}], acts: [0, 1, 2, 3, 4, 5]}]),
    {budget: BUDGET.spot}
  );
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /pour le lire/);
});

test('le lint refuse deux titres en même temps', () => {
  const issues = lintTimeline(
    buildTimeline([
      {
        name: 'a',
        dur: 8,
        headlines: [
          {from: 0, to: 5, text: 'premier titre'},
          {from: 3, to: 8, text: 'second titre'},
        ],
        acts: [0, 1, 2, 3, 4, 5, 6, 7],
      },
    ]),
    {budget: BUDGET.spot}
  );
  assert.equal(issues.filter((i) => /Deux titres/.test(i.message)).length, 1);
});

test('le lint refuse un temps mort', () => {
  const issues = lintTimeline(buildTimeline([{name: 'a', dur: 10, enter: {kind: 'cut'}, exit: {kind: 'cut'}}]), {
    budget: BUDGET.spot,
  });
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /temps mort/);
});

test('le lint lit les mises en avant et la caméra dans l’horloge de leur chapitre', () => {
  const plan: Chapter[] = [
    {name: 'a', dur: 3, enter: {kind: 'cut'}, exit: {kind: 'cut'}, acts: [0, 1, 2]},
    {
      name: 'b',
      dur: 6,
      enter: {kind: 'cut'},
      exit: {kind: 'cut'},
      focus: [{from: 0, to: 5, only: ['x']}],
      acts: [1, 3, 4, 5],
    },
  ];
  assert.deepEqual(lintTimeline(buildTimeline(plan), {budget: BUDGET.spot}), []);
});

test('le lint refuse un budget dépassé', () => {
  const issues = lintTimeline(buildTimeline([{name: 'a', dur: 50, acts: Array.from({length: 50}, (_, i) => i)}]), {
    budget: BUDGET.spot,
  });
  assert.ok(issues.some((i) => /plafonne/.test(i.message)));
});

test('cursorAt interpole entre deux étapes et se tait avant la première', () => {
  const steps = [
    {t: 0, x: 0, y: 0, hidden: true},
    {t: 1, x: 0, y: 0},
    {t: 3, x: 1, y: 0.5},
  ];
  assert.equal(cursorAt(steps, -1).hidden, true);
  assert.equal(cursorAt(steps, 3).x, 1);
  assert.equal(cursorAt(steps, 9).x, 1);
  const mid = cursorAt(steps, 2);
  assert.ok(mid.x > 0 && mid.x < 1, `position intermédiaire attendue, reçu ${mid.x}`);
});

test('assertCursor refuse un retour en arrière et une sortie du conteneur', () => {
  assert.throws(
    () =>
      assertCursor([
        {t: 2, x: 0.5, y: 0.5},
        {t: 1, x: 0.5, y: 0.5},
      ]),
    /revient avant/
  );
  assert.throws(() => assertCursor([{t: 0, x: 1.4, y: 0.5}]), /sort du conteneur/);
  assert.doesNotThrow(() =>
    assertCursor([
      {t: 0, x: 0, y: 0},
      {t: 1, x: 1, y: 1},
    ])
  );
});
