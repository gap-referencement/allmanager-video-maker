---
name: video-formation
description: Créer ou mettre à jour une vidéo de FORMATION All Manager (une fonctionnalité expliquée en 3 minutes au plus, voix off ElevenLabs et sous-titres, écrans actuels de l'ERP reconstitués en React) dans le socle Remotion `video-formation/` du studio vidéo All Manager (dépôt `allmanager-video-maker`). Pensé pour les CSM, qui génèrent et modifient leurs vidéos eux-mêmes au fil des évolutions du produit. Couvre la page de suivi (le brief en liste de fonctionnalités / écrans, la relecture, les commentaires), l'écriture du texte de la voix, sa génération phrase par phrase (Eleven v4, intentions entre crochets), le montage calé sur la voix, les sous-titres, la miniature et le contenu YouTube, le rendu et le contrôle. À utiliser dès que l'utilisateur dit "vidéo de formation", "vidéo formation", "tuto", "tutoriel", "expliquer une fonctionnalité en vidéo", "vidéo d'aide", "aide contextualisée", "mettre à jour la vidéo de formation", "refaire la voix", ou "/video-formation".
---

# Skill : vidéo de formation All Manager (Remotion, voix off, sous-titres)

Runbook pour sortir une vidéo de formation : **une fonctionnalité, trois minutes au
plus, une voix qui explique pendant que l'écran montre**. C'est un **tutoriel pour les
utilisateurs**, pas une vidéo promotionnelle : fond uni, écran entier, aucun effet qui ne
serve pas à comprendre où cliquer. Elle sort sur YouTube, et
nulle part ailleurs.

Celui ou celle qui la demande est **CSM**, pas développeur. Le besoin tient en trois
critères, et tout le reste en découle :

- le formulaire est simple et rapide à remplir ;
- la vidéo lui convient ;
- le montage et les retours sont faciles à faire — **corriger une phrase ne refait que
  cette phrase**, et un écran de l'ERP qui évolue se met à jour sans repartir de zéro.

**Les trois règles du studio valent ici** (voir `CLAUDE.md`) : toute vidéo est du motion
design — les écrans sont **reconstitués en React d'après le code actuel du front**, jamais
une capture montée ; une vidéo n'écrit que dans son dossier (`videos/<slug>/` et
`public/<slug>/`) ; tout passe par la page de suivi.

Hors périmètre, décidé au kick-off : **l'avatar** et **la voix clonée**. Ne pas les proposer.

---

## `<STUDIO>` — la racine du studio

Toutes les commandes sont **absolues**. `<STUDIO>` est la racine du clone
(`git rev-parse --show-toplevel`) ; si la réponse n'est pas le studio, demander le chemin
du clone, ne jamais le deviner. Avant toute chose, à chaque reprise et avant chaque rendu
livré : `npm run erp:sync` depuis `<STUDIO>` — une formation montre l'ERP **d'aujourd'hui**.

## Le suivi — la première réponse est un lien

```bash
node <STUDIO>/video-tracker/cli.mjs start formation
```

La commande crée la vidéo depuis le template, démarre le serveur, ouvre la page et
imprime **le lien à donner tel quel** (`http://localhost:4800/formation/<dossier>`). Rien
d'autre dans la première réponse : ni question, ni vocabulaire du dépôt.

Puis armer le Monitor (`persistent: true`) sur la commande `events` qu'elle imprime, et
attendre. Chaque demande arrive comme une ligne `⚡` ; `cli read formation <dossier>` la
détaille et l'acquitte. Dès que le brief arrive, **le dossier prend le nom du sujet** :
utiliser le nouveau nom dans toutes les commandes suivantes.

Reprendre une vidéo existante — « l'écran a changé, il faut mettre la vidéo à jour » :
`cli start <STUDIO>/video-formation/videos/<dossier>` (ou `cli list` pour la retrouver par
son titre). La page s'ouvre en relecture, avec ses brouillons.

### Ce que le brief contient

| Question | Ce qu'on en fait |
| --- | --- |
| Le sujet | le titre de la vidéo, la carte-titre, le nom du dossier |
| **Les fonctionnalités ou écrans à montrer** — une liste, chacun avec sa description | **une étape de la vidéo par ligne**, dans l'ordre donné : la puce d'étape, les écrans à reconstituer, ce que la voix doit dire |
| La voix off — féminine ou masculine | `"voice": "female"` ou `"male"` dans `narration.json` |
| Autre chose à savoir | des contraintes (ne pas montrer les tarifs…) |

Pas de format ni de musique à demander : YouTube, paysage, et la voix porte la vidéo.
Les médias sont facultatifs — des captures ou l'ancienne vidéo aident à ne rien oublier,
mais **la source des écrans est `erp-source/`**, pas l'œil.

## 0. Cadrer (deux minutes)

- **Une vidéo, une fonctionnalité.** Le lint refuse au-delà de 180 s, cartes comprises ;
  viser 90 à 120 s. Une liste de huit écrans, c'est deux vidéos : le dire dans le journal
  (`cli status`) et proposer la coupe, plutôt que d'accélérer la voix.
- Compter : une ligne du brief ≈ une à trois phrases ≈ 10 à 25 s. La voix dit environ
  15 caractères par seconde.
- Repérer dans `erp-source/clients/apps/erp/src/features/<feature>/` les écrans de chaque
  ligne : libellés (`translations.ts`), structure, couleurs. Ce sont **ces mots-là** que
  la voix prononce — « cliquez sur "Nouvelle proposition" », le libellé exact du bouton.

## 1. Où vit la vidéo

```
video-formation/videos/<slug>/
  narration.json   ce que dit la voix : laquelle, et une phrase par scène — LE texte à écrire
  voice.json       la voix générée : durées, fichiers, sous-titres — écrit par `cli voice`, JAMAIS à la main
  plan.ts          la carte-titre, la carte de fin, les scènes calées sur la voix
  video.tsx        la composition : l'écran et le curseur
  erp/             l'écran reconstitué : layout, data, events, Screen
  social.tsx       les trois propositions de miniature YouTube
  anim/            une brique qui manque au socle se crée ici, pour cette vidéo seulement
  raw/ out/        les références déposées ; les rendus (et leur .srt)
video-formation/public/<slug>/voice/   les fichiers audio, une phrase par fichier
```

Aucun fichier versionné n'est modifié pendant une vidéo. Si le socle semble devoir
changer, le dire : c'est une autre tâche.

## 2. Reconstituer les écrans

Même méthode, mêmes briques et mêmes pièges que pour une démo : lire, dans le skill
`/video-demo` (`<STUDIO>/.claude/skills/video-demo/SKILL.md`), les sections **2 (la
charte)**, **3 (les références)** et **4 (recréer les écrans)** — l'écran piloté par des
événements, le curseur, plusieurs écrans qui se succèdent, le document réel. Tout y vaut,
à deux différences près :

- il n'y a **pas d'encart** en haut de l'image : c'est la voix qui explique, et ses
  sous-titres vivent **sous** la fenêtre. Au-dessus, seule la puce d'étape reste ;
- la fenêtre est un peu moins haute (elle laisse la bande des sous-titres) : vérifier un
  cadrage par `npx remotion still <slug> /tmp/x.png --frame=N --scale=0.5` plutôt que de
  le supposer.

Les données affichées sont plausibles et inventées — aucun client, aucun montant réel.

## 3. Écrire la voix — `narration.json`

**Le ton et le wording sont ceux des CSM**, fixés dans
[`references/wording-tone.md`](references/wording-tone.md) — le lire avant d'écrire une
ligne, et s'y tenir : ce sont leurs vidéos. Le format du fichier est celui de leurs
scripts : **un plan = un écran**, avec ses phrases courtes et son geste.

```json
{
  "voice": "female",
  "segments": [
    {
      "id": "intro",
      "title": "Ouverture",
      "lines": ["[warm] Bonjour ! On va créer une proposition, la présenter, puis l’envoyer."],
      "note": ["Carte-titre", "Le sujet de la vidéo."]
    },
    {
      "id": "acomptes",
      "title": "Les acomptes",
      "lines": ["Le nerf de la guerre : les acomptes, qui protègent votre trésorerie.", "On clique sur le crayon pour les ajuster."],
      "note": ["Curseur", "Cliquer le crayon en bout de ligne."]
    },
    {
      "id": "outro",
      "title": "Clôture",
      "lines": ["[cheerful] Voilà pour la proposition.", "Le suivi, c’est la prochaine vidéo."],
      "note": ["Carte de fin", "Ce qu’il faut retenir."]
    }
  ]
}
```

- `id` : court, en minuscules — c'est lui que `plan.ts` nomme (`say: 'acomptes'`).
- `lines` : la voix off, **une idée par phrase, environ 4 secondes chacune**. Chaque phrase
  devient un sous-titre : on doit pouvoir le lire ET regarder l'écran. Une phrase trop
  longue se coupe en deux. (`text`, une seule chaîne, est accepté aussi.)
- `note` : le geste du plan — `["Curseur", "Cliquer « Continuer »."]`, `["Focus", "Le
  bandeau des acomptes."]`. La voix ne le lit pas : c'est ce que le montage doit faire, et
  ce que la caméra et le curseur de `plan.ts` exécutent.
- **Un plan = un écran.** Si une phrase parle d'un autre écran, c'est un nouveau plan,
  donc une nouvelle scène. Une ligne du brief donne un à trois plans.

Les huit règles de `wording-tone.md`, en une ligne chacune — le fichier fait foi :

1. **Ouverture-itinéraire** : le premier plan salue et annonce le trajet (« Bonjour ! On va… »).
2. **Une accroche-bénéfice par plan**, jamais « Étape 2 » : l'intérêt d'abord.
3. **Langage d'action** : un geste concret à chaque plan (« On clique sur le crayon… »).
4. **Les vrais termes du produit**, stables d'un plan à l'autre ; un mot entre guillemets
   français est le **libellé réel**, relu dans `erp-source/` (`translations.ts`).
5. **Zéro jargon technique ou anglais** : le langage du métier de l'utilisateur.
6. **Phrases courtes** : une idée, ~4 s.
7. **Perspective claire et constante** : « on » pour celui qui fait le geste, « vous » /
   « votre client » quand on s'adresse à l'artisan ou qu'on montre ce que reçoit son client.
8. **Clôture + renvoi** : le dernier plan récapitule et annonce la vidéo suivante — sans
   inventer une vidéo qui n'existe pas : si on ne sait pas laquelle suit, le demander.

Et ce qu'elles interdisent : **inventer** un libellé, un chiffre ou un écran ; **réciter
l'interface** (« cliquez sur le bouton bleu en haut à droite qui dit… ») au lieu de dire
le bénéfice puis le geste ; mélanger deux termes pour un même objet. Une friction connue
d'un écran s'anticipe sans dénigrer (« Pas d'email pour ce client ? On l'ajoute, puis on
revient. »).

**Leur règle d'or — « un plan = un écran réel », ne jamais fabriquer un écran — se tient
ici ainsi** : chaque écran est reconstitué d'après le code du front du jour
(`erp-source/`), libellé pour libellé, et les captures déposées par le CSM servent de
référence. Un écran qu'on ne retrouve ni dans le code ni dans une capture ne s'invente
pas : on le demande dans le journal (`cli status`), et on attend.

**Les intentions se jouent entre crochets, en anglais** — c'est Eleven v4 qui les
interprète : `[warm]`, `[cheerful]`, `[reassuring]`, `[measured]`, `[soft chuckle]`. Une
par plan au plus, là où le ton change (l'accueil, la mise en garde, la clôture). Elles ne
sont ni lues ni sous-titrées. Un sigle que la voix écorche se réécrit comme il se dit.

## 4. Générer la voix — et n'en refaire que ce qui change

```bash
node <STUDIO>/video-tracker/cli.mjs voice formation <slug> --estimate   # rien n'est généré : des durées déduites du texte
node <STUDIO>/video-tracker/cli.mjs voice formation <slug>              # Eleven v4, phrase par phrase
node <STUDIO>/video-tracker/cli.mjs voice formation <slug> --only=liste --force   # une autre prise d'une seule phrase
```

- **Commencer par `--estimate`** : le montage s'écrit et se vérifie (`npm run plan`) sans
  rien dépenser. Générer quand le texte est stable.
- La commande **ne régénère que les phrases dont le texte (ou la voix) a changé**. Une
  correction de l'utilisateur sur une phrase : modifier son `text`, relancer `voice`, et
  seule celle-là est refaite — sa durée bouge, le montage suit tout seul.
- Chaque phrase sort à −16 LUFS, avec ses sous-titres découpés (deux lignes de 46
  caractères au plus) et datés sur l'audio. **On ne saisit jamais un sous-titre.**
- Les voix sont celles du brief : `female` = Rachel, `male` = Léo (`VOICES` dans
  `video-tracker/voice.mjs`). Le modèle est `eleven_v4`.
- La clé est `ELEVENLABS_API_KEY`, dans le `.env` de la racine. Elle doit avoir l'accès
  **Text to Speech** ; sinon la commande le dit, estime les phrases et s'arrête — le
  brouillon reste possible (muet), **la finale est refusée** tant qu'une phrase est estimée.

## 5. Le montage — `plan.ts`

Le plan n'écrit **aucune durée en dur**. Chaque scène porte une phrase et dure ce qu'elle
dure, plus une respiration :

```ts
export const VOICE = voiceOf(VOICE_FILE, '<slug>/voice');

const T = {
  liste: {dur: VOICE.spoken('liste') + 0.9, click: SAY_AT + 4.1},
};

const SCENES: Scene[] = [
  {
    name: 'liste',
    dur: T.liste.dur,
    say: 'liste',                       // la phrase de narration.json
    chip: '1 · La liste des propositions', // l'étape : une ligne du brief
    zoom: [{at: 1.4, ...FOCUS.bouton}],
    acts: [T.liste.click],
  },
];

export const PLAN = assertPlan({…, voice: VOICE, hook: {…, say: 'intro'}, end: {…, say: 'outro'}});
```

- **Le geste tombe sur le mot qui le nomme** — c'est la `note` du plan. Lire dans
  `voice.json` (`cues`) à quelle seconde « On clique » est dit, et y poser le clic : `SAY_AT + <cette seconde>`. La caméra
  arrive sur la zone **avant** le mot, jamais après.
- **C'est un tutoriel, pas une publicité** : l'écran se montre **en entier**, comme
  l'utilisateur le voit. La caméra ne s'approche que là où l'on clique (1,3 à 1,6 ×, pas
  plus), puis revient à l'écran entier ; elle ne se promène pas d'une zone à l'autre et ne
  dérive jamais. Pour désigner ce dont la voix parle, un **cadre** (`spots`) : un simple
  trait bleu, rien ne s'assombrit.
- **Une puce d'étape par ligne du brief**, numérotée ; les scènes d'une même étape la
  partagent.
- Les cartes durent leur phrase : `intro: cardFor(VOICE.spoken('intro'))`.
- Une musique n'est pas prévue : la voix porte la vidéo. (Le plan accepte un `music`,
  joué très bas sous la voix, si on le demande explicitement.)

`npm run plan -- <slug>` (dans `<STUDIO>/video-formation`) vérifie tout en quelques
secondes. `assertPlan` refuse, à la seconde près : plus de 180 s ; deux phrases qui se
chevauchent ; une phrase qui déborde de sa scène ou de sa carte ; une phrase de
`narration.json` dite nulle part ; un sous-titre trop long ; deux mouvements de caméra qui
se recouvrent ; 2,5 s sans voix ni rien à regarder. Un plan large n'est jamais reproché.

## 6. La miniature et le contenu YouTube

- **Avec le premier brouillon** : trois propositions de miniature dans `social.tsx`
  (1280 × 720), puis `cli images formation <slug>`. Une miniature se lit à 210 px de
  large : le nom de la fonctionnalité, très gros, et presque rien d'autre.
- **Au clic « rendre la version finale »** : un contenu YouTube —
  `cli publications formation <slug> --init`, écrire `publications.json` (titre,
  description avec les étapes de la vidéo, mots-clés, la miniature choisie), puis
  `cli publications formation <slug>`. Un fait qu'on n'a pas — un lien, un nom — reste
  un `[CROCHET EN MAJUSCULES]`.
- Chaque rendu sort avec son fichier de sous-titres, `out/<rendu>.srt`, à déposer sur
  YouTube avec la vidéo.

## 7. Rendre, relire, livrer

```bash
node <STUDIO>/video-tracker/cli.mjs status formation <slug> "Reconstitution de l'écran des propositions…"
node <STUDIO>/video-tracker/cli.mjs render formation <slug> draft    # la page passe en relecture
node <STUDIO>/video-tracker/cli.mjs resolve formation <slug> <id> --reply="phrase 3 réécrite"
node <STUDIO>/video-tracker/cli.mjs render formation <slug> final    # 4K, contrôle, copie web → phase « done »
```

- **Des brouillons seulement**, jusqu'à ce que l'utilisateur valide dans la page. Narrer
  chaque étape avec `cli status` : c'est ce que la page affiche pendant qu'on travaille.
- Un commentaire porte un instant et une scène : « dire plutôt… » → `narration.json`,
  `cli voice`, brouillon ; « on ne voit pas le bouton » → le cadrage ; « ce n'est plus
  l'écran d'aujourd'hui » → `npm run erp:sync`, puis l'écran.
- Avant de livrer la finale : relire les planches-contact de `npm run qa` une par une.
  Le contrôle refuse une voix estimée, un son hors de −22…−14 LUFS, une durée qui n'est
  pas celle du plan, un écran figé, une image noire ou blanche.
- La finale se copie **hors du dépôt**, avec son `.srt` ; donner les deux chemins.

## Mettre à jour une vidéo quand l'ERP évolue

C'est le cas d'usage central. `cli start <chemin de la vidéo>`, `npm run erp:sync`, puis
ne toucher que ce qui a changé : l'écran (`erp/`), la phrase qui le décrit
(`narration.json` → `cli voice`, qui ne refait que celle-là), et le cadrage si la zone a
bougé. Le reste — les autres phrases, leurs fichiers, leurs sous-titres — est gardé tel
quel. Un nouveau brouillon, la relecture, la finale.

## Checklist avant de livrer

- [ ] `erp:sync` fait aujourd'hui ; chaque libellé prononcé est celui de l'écran
- [ ] le texte relu contre `references/wording-tone.md` : itinéraire, accroches-bénéfice, phrases de ~4 s, clôture
- [ ] chaque ligne du brief a son étape, dans l'ordre donné
- [ ] moins de 180 s ; aucune phrase estimée (`npm run plan` le dit)
- [ ] chaque geste tombe sur le mot qui le nomme ; la caméra y est avant, et revient à l'écran entier après
- [ ] rien qui fasse « pub » : ni zoom sans clic, ni balayage, ni effet
- [ ] sous-titres relus sur les planches : rien de coupé, rien sur l'écran
- [ ] miniature et contenu YouTube dans la page ; `.srt` à côté de la finale
- [ ] `npm run qa` passé, planches relues
