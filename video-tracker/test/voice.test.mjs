import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import * as S from '../shared.mjs';
import * as V from '../voice.mjs';

/** Un alignement comme le service en rend : un instant par caractère, 0,1 s chacun. */
const aligned = (text) => {
  const characters = [...text];
  return {
    characters,
    starts: characters.map((_, i) => i * 0.1),
    ends: characters.map((_, i) => (i + 1) * 0.1),
  };
};
const words = (text) => {
  const {characters, starts, ends} = aligned(text);
  return V.wordsOf(characters, starts, ends);
};

describe('spokenText', () => {
  it('retire les intentions entre crochets et range les espaces', () => {
    assert.equal(
      V.spokenText('[cheerful] Bienvenue  dans   All Manager. [pause] On y va.'),
      'Bienvenue dans All Manager. On y va.'
    );
  });
});

describe('checkNarration', () => {
  const ok = {voice: 'female', segments: [{id: 'intro', text: 'Bonjour.'}]};
  it('accepte une narration bien formée', () => {
    assert.deepEqual(V.checkNarration(ok), {
      voice: 'female',
      pronunciations: V.PRONUNCIATIONS,
      segments: [{id: 'intro', text: 'Bonjour.', said: 'Bonjour.'}],
    });
  });
  it('dit à la suite les phrases courtes d’un plan écrit en `lines`', () => {
    const plan = {
      id: 'valider',
      title: 'Valider',
      note: ['Curseur', 'Cliquer « Valider ».'],
      lines: ['Tout est bon ?', ' On valide en un clic. '],
    };
    assert.deepEqual(V.checkNarration({voice: 'male', segments: [plan]}).segments, [
      {id: 'valider', text: 'Tout est bon ? On valide en un clic.', said: 'Tout est bon ? On valide en un clic.'},
    ]);
  });
  it('prend la voix du brief quand le fichier ne la dit pas', () => {
    assert.equal(V.checkNarration({segments: ok.segments}, 'male').voice, 'male');
  });
  it('refuse une voix inconnue, un id en double, une phrase vide', () => {
    assert.throws(() => V.checkNarration({...ok, voice: 'robot'}), /female ou male/);
    assert.throws(
      () => V.checkNarration({voice: 'female', segments: [ok.segments[0], ok.segments[0]]}),
      /sert deux fois/
    );
    assert.throws(() => V.checkNarration({voice: 'female', segments: [{id: 'a', text: '[warm]'}]}), /pas de texte/);
    assert.throws(() => V.checkNarration({voice: 'female', segments: []}), /aucune phrase/);
  });
});

describe('les prononciations', () => {
  it('dit « ARC » lettre par lettre, sans toucher aux mots qui le contiennent', () => {
    assert.equal(V.saidText('Un ARC, l’ARC. Un ARCHER.'), 'Un a-èr-cé, l’a-èr-cé. Un ARCHER.');
    assert.equal(
      V.checkNarration({voice: 'female', segments: [{id: 'a', text: 'Le SAV.'}], pronunciations: {SAV: 'èss-a-vé'}})
        .segments[0].said,
      'Le èss-a-vé.'
    );
  });
  it('rend aux sous-titres le mot tel qu’on l’écrit, sur la durée où il a été dit', () => {
    const {characters, starts, ends} = aligned('l’a-èr-cé du');
    const shown = V.shownAlignment({characters, starts, ends});
    assert.equal(shown.characters.join(''), 'l’ARC du');
    assert.equal(shown.starts.length, shown.characters.length);
    assert.ok(Math.abs(shown.starts[2] - 0.2) < 1e-9);
    assert.ok(Math.abs(shown.ends[4] - 0.9) < 1e-9);
    assert.deepEqual(
      V.wordsOf(shown.characters, shown.starts, shown.ends).map((w) => w.text),
      ['l’ARC', 'du']
    );
  });
});

describe('wordsOf', () => {
  it('date chaque mot du premier au dernier de ses caractères', () => {
    const [first, second] = words('Bonjour vous');
    assert.equal(first.text, 'Bonjour');
    assert.equal(first.from, 0);
    assert.ok(Math.abs(first.to - 0.7) < 1e-9);
    assert.equal(second.text, 'vous');
    assert.ok(Math.abs(second.from - 0.8) < 1e-9);
  });
  it('saute les intentions entre crochets', () => {
    assert.deepEqual(
      words('[cheerful] Bravo [soft laugh] à vous').map((w) => w.text),
      ['Bravo', 'à', 'vous']
    );
  });
  it('rattache la ponctuation détachée au mot qu’elle suit ou précède', () => {
    assert.deepEqual(
      words('Cliquez sur « Valider » : c’est fait !').map((w) => w.text),
      ['Cliquez', 'sur', '« Valider » :', 'c’est', 'fait !']
    );
  });
});

describe('cuesOf', () => {
  const text =
    'Voici la commande. Ses produits sont listés au centre, et l’étape en cours, le contrôle, est indiquée dans la colonne de gauche.';
  const cues = V.cuesOf(words(text), text.length * 0.1);

  it('tient chaque sous-titre sur deux lignes de 46 caractères', () => {
    for (const cue of cues) {
      assert.ok(cue.lines.length <= V.SUBTITLE.maxLines, cue.lines.join(' / '));
      for (const line of cue.lines) assert.ok(line.length <= V.SUBTITLE.maxChars, `${line.length} : ${line}`);
    }
  });
  it('ne perd ni ne répète aucun mot', () => {
    assert.equal(
      cues
        .flatMap((cue) => cue.lines)
        .join(' ')
        .replaceAll(' ', ' '),
      text
    );
  });
  it('enchaîne les sous-titres sans trou ni recouvrement', () => {
    cues.forEach((cue, i) => {
      assert.ok(cue.to > cue.from);
      if (cues[i + 1]) assert.equal(cue.to, cues[i + 1].from);
    });
    assert.equal(cues[0].from, 0);
  });
  it('équilibre deux lignes plutôt que de laisser un mot orphelin', () => {
    const [cue] = V.cuesOf(words('Une fois les produits vérifiés, cliquez sur le bouton en haut à droite'), 10);
    assert.equal(cue.lines.length, 2);
    assert.ok(Math.abs(cue.lines[0].length - cue.lines[1].length) < 16, cue.lines.join(' / '));
  });
});

describe('estimate', () => {
  it('donne une durée proportionnelle au texte dit, sans les intentions', () => {
    const plain = V.estimate('Le récapitulatif apparaît à droite de la liste.');
    const tagged = V.estimate('[warm] Le récapitulatif apparaît à droite de la liste.');
    assert.equal(plain.duration, tagged.duration);
    assert.ok(plain.duration > 2 && plain.duration < 5, String(plain.duration));
    assert.ok(plain.cues.at(-1).to <= plain.duration + 0.001);
  });
});

describe('planOf', () => {
  const narration = {
    voice: 'female',
    segments: [
      {id: 'intro', text: 'Bonjour.'},
      {id: 'liste', text: 'Voici la liste.'},
    ],
  };
  const hash = (text) => V.hashOf(text, V.VOICES.female.id);
  const generated = {
    segments: {
      intro: {text: 'Bonjour.', hash: hash('Bonjour.'), file: 'intro-x.mp3', duration: 1, cues: []},
      liste: {text: 'Voici la liste.', hash: hash('Voici la liste.'), file: 'liste-x.mp3', duration: 2, cues: []},
    },
  };
  const actions = (todo) => todo.map((t) => `${t.id}:${t.action}`);
  const hasFile = () => true;

  it('génère tout la première fois', () => {
    assert.deepEqual(actions(V.planOf(narration, null, {hasFile})), ['intro:generate', 'liste:generate']);
  });
  it('ne régénère que la phrase dont le texte a changé', () => {
    const edited = {
      ...narration,
      segments: [narration.segments[0], {id: 'liste', text: 'Voici la liste des commandes.'}],
    };
    assert.deepEqual(actions(V.planOf(edited, generated, {hasFile})), ['intro:keep', 'liste:generate']);
  });
  it('régénère tout quand la voix change', () => {
    assert.deepEqual(actions(V.planOf({...narration, voice: 'male'}, generated, {hasFile})), [
      'intro:generate',
      'liste:generate',
    ]);
  });
  it('régénère une phrase dont le fichier a disparu', () => {
    const todo = V.planOf(narration, generated, {hasFile: (name) => name !== 'liste-x.mp3'});
    assert.deepEqual(actions(todo), ['intro:keep', 'liste:generate']);
  });
  it('ne perd pas une phrase déjà générée quand on demande une estimation', () => {
    assert.deepEqual(actions(V.planOf(narration, generated, {estimateOnly: true, hasFile})), [
      'intro:keep',
      'liste:keep',
    ]);
    assert.deepEqual(actions(V.planOf(narration, null, {estimateOnly: true, hasFile})), [
      'intro:estimate',
      'liste:estimate',
    ]);
  });
  it('avec --only, ne génère que les phrases nommées ; --force en refait une prise', () => {
    assert.deepEqual(actions(V.planOf(narration, null, {only: ['liste'], hasFile})), [
      'intro:estimate',
      'liste:generate',
    ]);
    assert.deepEqual(actions(V.planOf(narration, generated, {only: ['liste'], force: true, hasFile})), [
      'intro:keep',
      'liste:generate',
    ]);
  });
});

describe('speak', () => {
  const answer = (status, body) => ({
    ok: status < 400,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });

  it('appelle Eleven v4 en français, avec la voix demandée', async () => {
    let seen;
    const fetchImpl = async (url, options) => {
      seen = {url, body: JSON.parse(options.body), key: options.headers['xi-api-key']};
      return answer(200, {audio_base64: Buffer.from('mp3').toString('base64'), alignment: {characters: ['a']}});
    };
    const result = await V.speak('[warm] Bonjour.', 'voice-1', {key: 'k', fetchImpl});
    assert.match(seen.url, /text-to-dialogue\/with-timestamps/);
    assert.equal(seen.key, 'k');
    assert.equal(seen.body.model_id, 'eleven_v4');
    assert.equal(seen.body.language_code, 'fr');
    assert.deepEqual(seen.body.inputs, [{text: '[warm] Bonjour.', voice_id: 'voice-1'}]);
    assert.equal(result.audio.toString(), 'mp3');
    assert.deepEqual(result.alignment.characters, ['a']);
  });
  it('dit quoi faire quand la clé n’a pas le droit de générer une voix', async () => {
    const fetchImpl = async () =>
      answer(401, {
        detail: {
          status: 'missing_permissions',
          message: 'The API key you used is missing the permission text_to_speech',
        },
      });
    await assert.rejects(V.speak('Bonjour.', 'v', {key: 'k', fetchImpl}), /Text to Speech/);
  });
  it('refuse sans clé, avant tout appel', async () => {
    await assert.rejects(V.speak('Bonjour.', 'v', {key: ''}), /ELEVENLABS_API_KEY/);
  });
});

describe('srtOf', () => {
  it('ramène les sous-titres à l’horloge du rendu', () => {
    const srt = V.srtOf([
      {at: 0.5, cues: [{from: 0, to: 1.25, lines: ['Bonjour.']}]},
      {at: 61, cues: [{from: 0.5, to: 2, lines: ['Cliquez sur « Valider ».', 'C’est fait.']}]},
    ]);
    assert.equal(
      srt,
      '1\n00:00:00,500 --> 00:00:01,750\nBonjour.\n\n2\n00:01:01,500 --> 00:01:03,000\nCliquez sur « Valider ».\nC’est fait.\n'
    );
  });
});

describe('le genre « formation »', () => {
  it('a une voix, pas de musique, et ne sort que sur YouTube', () => {
    assert.ok(S.isKind('formation'));
    assert.ok(S.hasVoice('formation'));
    assert.equal(S.hasMusic('formation'), false);
    assert.deepEqual(S.imageFormatsOf('formation'), ['youtube']);
    assert.deepEqual(S.channelsOf('formation'), ['youtube']);
    assert.equal(S.publicationCountOf('formation'), 1);
  });
  it('laisse les deux autres genres comme ils étaient', () => {
    for (const kind of ['demo', 'marketing']) {
      assert.equal(S.hasVoice(kind), false);
      assert.ok(S.hasMusic(kind));
      assert.deepEqual(S.imageFormatsOf(kind), S.IMAGE_FORMAT_KEYS);
      assert.deepEqual(S.channelsOf(kind), S.CHANNEL_KEYS);
      assert.equal(S.publicationCountOf(kind), 5);
    }
  });
  it('ne garde d’une liste du brief que ses lignes nommées', () => {
    const question = {type: 'items'};
    assert.deepEqual(
      S.itemsOf([{name: ' La liste ', description: ' On filtre. '}, {name: '', description: 'orpheline'}, null]),
      [{name: 'La liste', description: 'On filtre.'}]
    );
    assert.ok(S.isBlankAnswer(question, [{name: '  ', description: 'x'}]));
    assert.equal(S.isBlankAnswer(question, [{name: 'Un écran'}]), false);
    assert.ok(S.isBlankAnswer({type: 'text'}, '   '));
  });
});
