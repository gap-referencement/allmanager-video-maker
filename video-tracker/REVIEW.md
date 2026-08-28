# Revue de `video-tracker/` — et les corrections

_Revue du 28 août 2026, puis correction des 31 points dans la foulée._
_Vérifié : ESLint ✓ · Prettier ✓ · 35 tests ✓ · serveur relancé et sondé · page chargée dans un navigateur (0 erreur console)._

---

## Où on en est

|                               |                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Corrigés**                  | 31 / 31 — 7 bugs, 8 points de robustesse, 4 points produit, 12 de lisibilité                                                                     |
| **Nouveaux fichiers**         | `shared.mjs` (code commun aux trois runtimes), `test/` (35 tests, sans dépendance), `.prettierrc`, `.prettierignore`, `eslint.config.mjs`        |
| **Nouvelles commandes**       | `cli delete <kind> <slug> [--all] [--force]`, et un « × » sur les vidéos abandonnées dans la liste                                               |
| **Changement d'architecture** | la progression du rendu quitte `state.json` pour `progress.json` + un événement SSE dédié ; toute écriture d'état passe par un verrou de fichier |

---

## 1. Bugs réels

### 1.1 ✅ Le serveur mourait si un lien vidéo se téléchargeait quand le brief partait

Scénario nominal : coller un lien Loom, cliquer « Envoyer à Claude » → le dossier est renommé
→ `yt-dlp` finit → `readdirSync` sur l'ancien chemin lève `ENOENT` **dans un handler d'événement**
→ `uncaughtException` → le serveur de **toutes** les vidéos tombe.

**Fait** — `downloadLink` ne capture plus rien : le slug et le dossier sont relus au moment
d'écrire (`L.currentSlug`), le handler `exit` est sous `try/catch`, `setDownload` avale et
journalise ses propres erreurs, l'appel est suivi d'un `.catch()`, et `server.mjs` a un filet
`uncaughtException` / `unhandledRejection` qui journalise sans tuer le processus. `--` a aussi été
ajouté avant l'URL passée à `yt-dlp`.

**Vérifié en vrai** : lien YouTube ajouté puis brief envoyé dans la seconde. Le serveur a gardé son
pid, et l'échec du téléchargement s'est écrit dans l'état de la vidéo **renommée** :

```
"download": {"status": "failed", "error": "ERROR: [youtube] zzzzTESTzzz: Video unavailable"}
```

### 1.2 ✅ Renommage à moitié appliqué → page figée

`renameVideo` déplaçait `videos/` puis `public/` et pouvait lever entre les deux ; le rattrapage
visait l'ancien slug, dont l'état venait de disparaître → 500 et page gelée.

**Fait** — les deux cibles sont vérifiées avant de bouger quoi que ce soit, le déplacement de
`videos/` est **défait** si `public/` échoue, et le rattrapage passe par `L.currentSlug` donc écrit
toujours dans le dossier qui existe réellement.

### 1.3 ✅ Modifier un commentaire ne perd plus la saisie

**Fait** — deux garde-fous : `ui.editing` porte maintenant `{id, text}`, donc la saisie vit hors du
DOM et survit à une reconstruction ; et `paintComments` ne reconstruit pas la liste tant qu'un
`<textarea>` y a le focus. Accessoirement, la cause première a disparu (§4.9) : la progression ne
déclenche plus de redessin complet.

### 1.4 ✅ Numérotation des brouillons

**Fait** — `L.nextDraftNumber(state)` = `max(n) + 1`, testé sur le cas qui cassait (`[{n:3}]` → 4)
et sur les numéros dans le désordre (`[3,7,5]` → 8).

### 1.5 ✅ SSE sur un slug périmé

**Fait** — `/stream` est traité **avant** la résolution de l'état : sur un slug renommé, le serveur
ouvre bien un `text/event-stream` et y écrit `event: moved`. Plus de boucle de reconnexion.

```
$ curl -s localhost:4800/api/marketing/<ancien-slug>/stream
: tracker

event: moved
data: {"slug":"test-de-la-revue"}
```

### 1.6 ✅ Course lecture-modification-écriture sur `state.json`

**Fait** — deux réponses complémentaires :

- `L.withLock(file, fn)` : verrou inter-processus par `open(..., 'wx')`, verrou périmé cassé au bout
  de 10 s, relâché même quand le travail lève (4 tests le couvrent). `writeState` et `updateState`
  y passent, donc serveur et CLI ne peuvent plus s'écraser.
- La progression sort de l'état (§4.9), ce qui supprime l'écrasante majorité des écritures
  concurrentes.

### 1.7 ✅ `cli stop` n'est plus bloqué pour toujours

**Fait** — `review` est un état stable et ne retient plus rien. Ce qui retient le serveur : une
vidéo en `working`, ou une page réellement ouverte — `/api/ping` expose désormais `viewers`, compté
sur les connexions SSE. Et le pid du fichier n'est plus tué à l'aveugle : sans réponse au ping, on
vérifie via `ps` que c'est bien `video-tracker/server.mjs` avant tout `SIGTERM`.

---

## 2. Robustesse et API

| #   | Point                           | Fait                                                                                                                                                                                                                                   |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 | JSON invalide → 500             | ✅ `HttpError` porte son code ; JSON cassé → **400**, corps trop grand → **413**, et les 4xx ne polluent plus le journal (vérifié : `400 {"error":"JSON invalide"}`)                                                                   |
| 2.2 | Upload sans limite              | ✅ `pipeline` + `Transform` plafonné à 2 Go (`VIDEO_TRACKER_MAX_UPLOAD`), fichier partiel effacé sur dépassement                                                                                                                       |
| 2.3 | `fs.watchFile` jamais relâché   | ✅ `closeStream` retire l'entrée et les deux sondages dès que le dernier client se déconnecte                                                                                                                                          |
| 2.4 | Pas de garde de phase           | ✅ `notWhileWorking` sur `/answers` et `/final` (409), et le bouton « Modifier le brief » se cache pendant la fabrication                                                                                                              |
| 2.5 | Pas de verrou de rendu          | ✅ `render.lock` par vidéo, verrou d'un processus mort cassé. Vérifié : le second rendu sort en `code 1 · un rendu tourne déjà sur cette vidéo (draft, pid …)`                                                                         |
| 2.6 | `version` jamais lu             | ✅ `normalizeState` complète tout état amputé, refuse une phase inconnue, filtre `previousSlugs`, jette la `progress` des anciens fichiers ; `listVideos` ignore un état illisible au lieu de faire tomber la page d'accueil (6 tests) |
| 2.7 | Pas de contrôle `Origin`/`Host` | ✅ `Host` hors boucle locale → 403, `Origin` étrangère → 403 (vérifié)                                                                                                                                                                 |
| 2.8 | Fichiers actifs servis en ligne | ✅ `x-content-type-options: nosniff` partout, et `content-disposition: attachment` sur les `.html`/`.svg`/`.xml` — **uniquement** pour les fichiers déposés par l'utilisateur (`/files/…`)                                             |

> ⚠️ La première version de 2.8 posait l'en-tête sur _tous_ les fichiers, y compris `index.html` :
> le navigateur téléchargeait la page au lieu de l'afficher. C'est le test navigateur qui l'a
> attrapé, et l'en-tête est maintenant porté par le seul chemin `/files/`.

---

## 3. Produit et UX

### 3.1 ✅ On peut enfin retirer une vidéo

- `node video-tracker/cli.mjs delete <kind> <slug> [--all] [--force]` — par défaut n'efface que
  `tracker/` (le travail reste sur le disque), `--all` efface aussi `videos/<slug>` et
  `public/<slug>`, et refuse sans `--force` dès qu'il y a un brief ou un rendu.
- Dans la liste, un « × » sur les seules vidéos jetables (brief jamais envoyé, aucun rendu) ;
  l'API refuse le reste en 409.
- Titres en double : la liste affiche « commencée le JJ/MM » quand deux vidéos portent le même
  titre, et quand un brief tombe sur un nom déjà pris, le journal et l'événement ⚡ le disent —
  Claude peut proposer de reprendre l'existante au lieu de créer un `-2` en silence.

_(Les quatre entrées parasites que la revue signalait ont disparu du socle pendant la session, mais
pas de mon fait : je n'ai créé et supprimé que des vidéos de test.)_

### 3.2 ✅ Plus de code mort pendant la fabrication

Le lecteur reste visible en `working` : on peut donc relire et commenter pendant que Claude
travaille, ce que le message promettait — il est maintenant atteignable, et reformulé
(« ce que vous ajoutez maintenant partira avec le prochain traitement »). Quand un nouveau rendu
arrive, la sélection saute dessus ; tant qu'il n'y en a pas, elle ne bouge plus sous les yeux de
qui relit.

### 3.3 ✅ « depuis le début du la scène » → « depuis le début de la scène »

Et `L.unitName(kind)` remplace les trois endroits qui décidaient « scène » ou « chapitre » chacun
dans leur coin.

### 3.4 ✅ `dom.video.src.endsWith(src)` → comparaison d'URL absolue

---

## 4. Lisibilité et maintenance

| #    | Point                           | Fait                                                                                                                                                                                                                                                                              |
| ---- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1  | `&& false` mort                 | ✅ retiré, l'intention gardée : « Relecture » se marque ✓ quand on repart en fabrication avec des brouillons                                                                                                                                                                      |
| 4.2  | Le 64 magique                   | ✅ `--controls: 64px` sur `.player`, relu en JS ; la conversion clic ↔ repère tient dans `frameY()` / `overlayTop()`                                                                                                                                                              |
| 4.3  | Trois `render`                  | ✅ `paint*` pour dessiner, `renderList()` pour la liste des rendus                                                                                                                                                                                                                |
| 4.4  | `path` masqué                   | ✅ `repoPath`                                                                                                                                                                                                                                                                     |
| 4.5  | Code dupliqué ×3                | ✅ `shared.mjs` : `KINDS`, `PHASES`, `PHASE_LABEL`, `slugify`, `asciiFileName`, `fmtTime`, `fmtSeconds`, `plural`, `chapterAt`, `unitName`. Servi tel quel au navigateur (`/shared.mjs`, `<script type="module">`) et importé par Node                                            |
| 4.6  | `api()` en chaîne de `if`       | ✅ table `ROUTES` indexée par « MÉTHODE action », erreurs par `HttpError`, `wants()` supprimé                                                                                                                                                                                     |
| 4.7  | Chemin tortueux du DELETE média | ✅ `area` (`raw`/`public`) est écrit dans l'état ; l'effacement ne vise que `areaDir + basename`                                                                                                                                                                                  |
| 4.8  | `.grid-2` mort                  | ✅ supprimé                                                                                                                                                                                                                                                                       |
| 4.9  | État entier à chaque tick       | ✅ `progress.json` + `event: progress` ; la page ne redessine que le loader (`paintBanner`). ~900 reconstructions du DOM par rendu 4K → 0                                                                                                                                         |
| 4.10 | Docblock périmé                 | ✅ `list` et `delete` ajoutés, les trois formes de `start` décrites                                                                                                                                                                                                               |
| 4.11 | Ni lint ni test                 | ✅ `.prettierrc` (repris du socle), `eslint.config.mjs`, `npm test` (35 tests `node:test`, **sans installer quoi que ce soit**), `npm run lint`, `npm run format`. ESLint a trouvé 5 erreurs réelles au passage (`no-useless-assignment` ×4, `preserve-caught-error`) : corrigées |
| 4.12 | Prérequis non documentés        | ✅ le README dit ce que font `ffprobe`, `ffmpeg` et `yt-dlp` s'ils sont là, et que `npm install` ne sert qu'au lint                                                                                                                                                               |

**Prettier — deux exceptions assumées** (`.prettierignore`) : `public/app.js` et `public/app.css`.
Le formateur y détruisait ce qui les rend lisibles — l'imbrication des `el()` est la structure de la
page (657 → 1269 lignes), et les règles CSS compactes se lisent d'un coup d'œil (320 → 1031 lignes).
Tout le reste est formaté, et ESLint couvre `app.js`.

---

## 5. ✅ Hors périmètre, mais lié

`.rulesync/commands/video-marketing.md` : les 11 `node /Users/lucasl/Projects/erp/video-tracker/cli.mjs`
sont devenus `node video-tracker/cli.mjs`. Les deux `cd` absolus restent — ce sont eux qui posent le
cwd, et c'est délibéré. `npx rulesync generate` a régénéré `.claude/commands/`.

---

## Ce qui n'est plus dans le code, et qui devrait aller dans le message de commit

La règle `.claude/rules/code-comments.md` (`globs: **/*`) interdit d'écrire des commentaires. J'en
avais posé une quarantaine pendant cette passe : ils sont retirés. Les commentaires qui existaient
avant sont intacts — les supprimer aurait dépassé ce que vous m'avez demandé. Les « pourquoi » qui
méritent de survivre :

- **Le verrou** existe parce que deux processus (serveur, CLI) écrivent le même `state.json`, et que
  sans lui un commentaire posé pendant un rendu se perd.
- **La progression est à part** parce qu'elle est volatile et réécrite toutes les 700 ms : la mêler
  au document qui porte les commentaires, c'était à la fois la course de §1.6 et le redessin de §1.3.
- **`renameVideo` vérifie les deux cibles avant de bouger** parce qu'une vidéo à moitié renommée n'a
  plus d'état lisible sous aucun de ses deux noms.
- **`downloadLink` ne capture ni slug ni dossier** parce qu'un téléchargement survit au renommage.
- **`--controls`** est la hauteur des contrôles natifs du `<video>` que l'overlay laisse libres :
  sans elle, `x`/`y` ne seraient pas des fractions de l'image, et le repère lu par Claude serait faux.
- **`app.js` et `app.css` sont hors Prettier** pour la raison donnée juste au-dessus.

---

## Comment ça a été vérifié

```
npx eslint .                    → 0
npx prettier --check .          → All matched files use Prettier code style!
npm test                        → 35 tests, 35 pass, 0 fail
```

Et sur le serveur relancé : `Host` étranger → 403 · `Origin` étrangère → 403 · JSON cassé → 400 ·
traversée de chemin → 404 · `/shared.mjs` → 200 · flux sur ancien slug → `event: moved` ·
verrou de rendu → refus · `delete` sans `--force` → refus · `DELETE /tracking` sur une vidéo avec
brief → 409, sur une vidéo jetable → effacée · crash §1.1 rejoué → serveur toujours debout ·
page `/marketing/promo-2026` et liste `/` chargées dans un navigateur, **0 erreur console**.

---

_Ce fichier et son jumeau `REVIEW.html` sont posés dans `video-tracker/`, entièrement non suivi par
git aujourd'hui — à retirer avant un `git add video-tracker/`._
