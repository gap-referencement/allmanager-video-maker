# Musiques du socle — licences

**Ces trois pistes sont un repli.** La musique d'une vidéo est normalement composée pour
elle (`node video-tracker/cli.mjs music <kind> <slug>`) et vit dans `public/<slug>/music/`,
hors git : voir « La musique générée » en bas de page. Le catalogue sert quand la clé
ElevenLabs manque.

Trois pistes, une ambiance par genre, choisies et validées le 2026-08-25. Chaque
fichier ici est passé par `npm run music:add` (−18 LUFS, MP3 192 kbps) : ce n'est pas
l'original, c'est une version modifiée — ce que les deux licences autorisent. **La page
source est la preuve de licence** : elle ne se perd pas, elle se colle dans une
contestation Content ID.

| Fichier | Titre — auteur | Source | Licence | Téléchargée le |
|---|---|---|---|---|
| `corporate-upbeat.mp3` | Upbeat Corporate Technology — Grand_Project (Roman Dudchyk) | https://pixabay.com/music/corporate-upbeat-corporate-technology-191949/ | Pixabay Content License · ⚠ Content ID | 2026-08-25 |
| `minimal.mp3` | Minimal — PaulYudin | https://pixabay.com/music/corporate-minimal-164833/ | Pixabay Content License | 2026-08-25 |
| `tech-innovation.mp3` | Technology Innovation — PaulYudin | https://pixabay.com/music/corporate-technology-innovation-113978/ | Pixabay Content License · ⚠ Content ID | 2026-08-25 |

## Ce que les licences permettent

- **Pixabay Content License** — https://pixabay.com/service/license-summary/ : usage
  commercial et non commercial, modification autorisée, **sans attribution**. Interdit :
  redistribuer la piste telle quelle, seule (la vendre, la publier sur une plateforme de
  streaming). Un dépôt interne n'est pas concerné. Télécharger demande un compte Pixabay
  (gratuit).
- **Mixkit Stock Music Free License** — https://mixkit.co/license/#musicFree : usage
  commercial en ligne (site, réseaux sociaux, publicités en ligne), **sans attribution**.
  Interdit : TV et radio, CD/DVD, jeux vidéo, revente. Vérifier que la piste porte bien
  « Mixkit License » et pas « Restricted ».

## YouTube : Content ID

Les pistes marquées ⚠ sont enregistrées en Content ID par leur auteur (icône bouclier
sur Pixabay). Sur YouTube, une réclamation automatique peut apparaître ; **ce n'est pas
un strike**, la chaîne n'est pas pénalisée. La contester dans YouTube Studio (« Dispute »
→ licence / permission) en collant l'URL de la piste et le lien de la licence — c'est la
procédure que Pixabay décrit dans sa FAQ (https://pixabay.com/service/faq/). Sans effet
sur le site, LinkedIn, un mail ou un README.

## La musique générée — ElevenLabs Music

Les pistes composées pour une vidéo viennent de l'API Music d'ElevenLabs (`music_v2`).
Le modèle est entraîné sur des catalogues sous licence (accords Merlin Network et Kobalt
Music Group) et **la sortie est utilisable commercialement sur un plan payant** : c'est
ce qui a fait retenir ce service plutôt qu'un autre. Deux réserves à connaître :

- **Un plan gratuit n'ouvre aucun droit commercial** — la clé du studio doit être celle
  d'un plan payant.
- Sur les plans en libre-service, la couverture **exclut le cinéma, la télévision et les
  jeux** ; site, YouTube, LinkedIn, salon et e-mail — ce que fait ce studio — sont
  couverts. Une diffusion TV demanderait un plan Enterprise.

Contrairement aux pistes Pixabay ci-dessus, aucune n'est enregistrée en Content ID :
une piste composée est unique, et n'a jamais servi ailleurs.
