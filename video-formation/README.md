# video-formation — socle Remotion des vidéos de formation All Manager

Un seul projet Remotion pour toutes les vidéos de formation : **une fonctionnalité
expliquée en trois minutes au plus, par une voix off, avec ses sous-titres**, pour
YouTube. Ce sont les CSM qui les demandent et les tiennent à jour.

Comme dans les autres socles, **toute vidéo est du motion design** : les écrans sont
reconstitués en React d'après le code actuel du front (`erp-source/`) — on ne monte jamais
une capture. Le **socle est versionné** ; chaque **vidéo vit dans `videos/<slug>/` et git
ne la voit jamais**.

```
video-formation/
  brand-kit/           le brand kit v2.3 (tokens, contexte, empreintes) — LA source
  src/
    remotion/          le câblage Remotion — on n'y touche jamais pour une vidéo
    brand/             les valeurs du kit : colors/ typography/ shapes/ layout/
    erp/               le produit qu'on reconstitue : palette MUI du front, Mulish
    animation/         comment ça bouge : ressorts, durées, fondus
    voice/             la voix vue du montage : VoiceFile (voice.json), voiceOf → spoken(id)
    montage/           scènes calées sur la voix, cadrages, caméra, curseur, lint, TrainingPlan
    components/        les briques : video/ identity/ surfaces/ overlays/ text/ buttons/ focus/ sound/
    audio/             MusicCue — un lit éventuel sous la voix
    social/            les miniatures YouTube
  scripts/
    new-video.mjs      npm run new — une vidéo depuis le template
    plan-info.mjs      npm run plan — vérifier un plan sans rendre
    qa.mjs             npm run qa — le contrôle d'un rendu avant livraison
    render-social.mjs  npm run social — les miniatures
  template/_video_/    le squelette d'une vidéo, copié à chaque formation
  public/<slug>/       ← ignoré : les médias d'une vidéo (voice/*.mp3), servis par staticFile()
  videos/<slug>/       ← ignoré : texte de la voix, plan, composition, écrans, rendus
```

## La voix pilote le montage

Trois fichiers, dans `videos/<slug>/` :

| Fichier          | Qui l'écrit                  | Ce qu'il porte                                                   |
| ---------------- | ---------------------------- | ---------------------------------------------------------------- |
| `narration.json` | à la main                    | la voix (`female` / `male`) et **une phrase par scène**          |
| `voice.json`     | `cli voice`, jamais à la main | par phrase : le fichier audio, sa durée mesurée, ses sous-titres |
| `plan.ts`        | à la main                    | les scènes, chacune calée sur sa phrase                          |

```bash
node video-tracker/cli.mjs voice formation <slug> --estimate   # des durées déduites du texte : écrire le montage d'abord
node video-tracker/cli.mjs voice formation <slug>              # Eleven v4 : public/<slug>/voice/*.mp3 et voice.json
```

`plan.ts` n'écrit aucune durée en dur : `dur: VOICE.spoken('liste') + 0.9`. Quand une
phrase change, **elle seule est régénérée** — son fichier porte l'empreinte de son texte —,
sa durée bouge et tout le montage suit. Les sous-titres viennent du même appel
(l'instant de chaque caractère) : deux lignes de 46 caractères au plus, dans la bande
**sous** la fenêtre, jamais sur l'écran. On ne les saisit pas.

Les intentions de jeu s'écrivent entre crochets dans le texte, en anglais — `[warm]`,
`[cheerful]`, `[reassuring]` ; elles ne sont ni lues ni sous-titrées.

Une phrase encore **estimée** (pas de clé, pas de réseau) tient sa place dans le montage
et reste muette : le brouillon se rend, la finale est refusée.

## Démarrer

```bash
cd video-formation
npm install
npm run studio            # aperçu live, liste toutes les vidéos de videos/
npm run new -- ma-formation
npm run plan -- ma-formation
```

En pratique une vidéo se demande depuis la page de suivi
(`node video-tracker/cli.mjs start formation`) : le brief y est une liste de
fonctionnalités ou d'écrans, chacun avec sa description, et un choix de voix.

## Le lint du montage

`assertPlan` refuse, à la seconde près : une vidéo de plus de 180 s (cartes comprises) ;
deux phrases qui se chevauchent ; une phrase qui déborde de sa scène ou de sa carte ; une
phrase de `narration.json` dite nulle part ; un sous-titre qui ne tient pas ; deux
mouvements de caméra qui se recouvrent ; 2,5 s sans voix
ni rien à regarder.

## Le contrôle d'un rendu

`npm run qa -- <slug> [final|draft-01|…]` vérifie ce que le lint ne voit pas : la durée
contre le plan, une image noire ou blanche, un écran figé, une voix absente ou hors de
−22…−14 LUFS (chaque phrase est mise à −16 LUFS à la génération), une fin coupée net. Il
sort une planche-contact par tranche de 16 s, à relire avant de livrer.

Chaque rendu fait par le suivi sort avec son fichier de sous-titres, `out/<rendu>.srt`.

Le runbook complet est dans le skill `/video-formation` —
`.claude/skills/video-formation/SKILL.md`.
