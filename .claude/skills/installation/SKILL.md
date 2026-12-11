---
name: installation
description: Installer le studio vidéo All Manager sur une machine neuve — Windows ou macOS — ou réparer une installation qui ne marche pas : la clé d'accès au code de l'ERP, Node, ffmpeg, Git, Claude Code, les dépendances des deux socles, le miroir, et le rendu de vérification qui prouve que tout fonctionne. Couvre aussi ce qu'un clone neuf ne contient pas (les vidéos, les assets partagés) et les pièges propres à chaque système. À utiliser dès que quelqu'un dit "installer", "je viens de cloner", "nouvelle machine", "ça ne marche pas chez moi", "npm run … échoue", "je n'arrive pas à rendre", "mettre en place le studio", ou "/installation".
---

# Skill : installer le studio vidéo (Windows et macOS)

Qui suit ce runbook **n'est pas développeur**. On ne lui fait choisir aucun outil, on ne
lui explique pas ce qu'est npm, on ne lui demande pas de « vérifier son PATH ». On
exécute les commandes à sa place, on **lit la sortie de chaque étape**, et on ne passe à
la suivante que si la précédente est bonne. Une étape qui échoue se répare ici — elle ne
se contourne pas, sinon la panne réapparaît trois heures plus tard au moment du rendu.

**Une seule chose est demandée, et c'est la première : la clé GitHub.** Le reste se
constate — le système d'exploitation est déjà dans l'environnement de la session, les
outils déjà là se voient, et rien d'autre n'appelle une question.

Le chemin macOS et le chemin Windows ont été parcourus de bout en bout, le second sur
deux machines Windows 11 sous Node 24. Les pièges du bas de page viennent de ces
installations réelles : ils ne s'inventent pas, et ce qui n'y est pas s'y ajoute.

---

## 0. La clé, tout de suite

Le premier message de la conversation ne contient que ça — pas de plan, pas de « Windows
ou Mac ? », pas d'inventaire :

> Bonjour ! Pour installer le studio, il me faut d'abord la **clé GitHub** — c'est elle
> qui ouvre le code de l'ERP en lecture, et c'est le seul secret de toute l'installation.
> Colle-la ici telle que tu l'as reçue : le contenu du fichier `.env` de l'équipe, une clé
> privée d'App GitHub, ou un jeton `github_pat_…`. Peu importe la forme, je m'en occupe.
>
> Si tu ne l'as pas sous la main, dis-le simplement : j'installe tout le reste et on
> l'ajoutera après, sans rien refaire.

Dès qu'elle arrive, **l'installation démarre** — plus une seule question.

Ce qu'on en fait, et ce qu'on n'en fait jamais : une clé ne passe pas dans une ligne de
commande, où elle resterait dans l'historique du shell et dans la liste des processus. On
l'écrit avec l'outil `Write` dans un fichier du scratchpad de la session — `cle.txt` —,
on la donne par ce fichier, et **on supprime le fichier dès l'étape finie**. On ne la
réaffiche jamais, ni en clair ni tronquée.

```bash
node tools/erp-source.mjs key --file <le fichier>
```

La commande reconnaît seule la forme reçue, l'**essaie sur GitHub avant d'écrire quoi que
ce soit**, puis la range dans le `.env` à la racine du clone sans toucher au reste du
fichier — la clé de la musique déjà présente y survit. Une clé fausse ou mal collée est
refusée ici, et pas trois étapes plus loin.

| Ce que répond `key` | Ce que ça veut dire |
|---|---|
| `Accès vérifié sur gap-referencement/erp …` | c'est bon, on enchaîne |
| `Ce jeton n'est pas reconnu par GitHub` | expiré, révoqué, ou incomplètement collé — en redemander un |
| `Ce jeton est valide mais n'ouvre pas …` | il lui faut ce dépôt, en « Contents: Read-only » |
| `Ce n'est aucune des formes attendues` | ce n'est pas la clé — souvent un lien vers le fichier plutôt que son contenu |

Sans clé, **tout le reste s'installe quand même** : les écrans sont alors reconstitués
d'après les captures que la personne fournit. Le dire, plutôt que de laisser croire à un
échec. Et si le `.env` reçu ne portait pas `ELEVENLABS_API_KEY`, `key` le signale : tout
marche sauf la musique composée.

Si le dépôt n'est pas encore cloné, la clé attend : § 3 d'abord, puis on revient ici.

---

## 1. L'état des lieux, avant de rien installer

Tout faire d'un coup, et lire le tableau plutôt que d'interroger l'utilisateur.

```bash
node -v            # attendu : v20 ou plus
npm -v
git --version
ffmpeg -version    # première ligne suffit
```

| Sortie | Ce que ça veut dire | Où aller |
|---|---|---|
| `node` absent ou < v20 | rien ne tournera | § 2 |
| `ffmpeg` absent | le contrôle avant livraison (`npm run qa`) refusera de démarrer | § 2 |
| tout est là | passer au dépôt | § 3 |

Si le dépôt est déjà cloné, compléter :

```bash
ls video-demo/node_modules video-marketing/node_modules video-formation/node_modules   # présents ?
node tools/erp-source.mjs status                          # le miroir de l'ERP existe ?
```

---

## 2. Les outils système

### Windows

`winget` est fourni avec Windows 11. Ouvrir **PowerShell** et :

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Gyan.FFmpeg
winget install yt-dlp.yt-dlp        # facultatif : rapatrier une vidéo de référence
```

**Fermer et rouvrir le terminal après ces installations** — le PATH n'est relu qu'au
démarrage d'un nouveau processus. Une commande « introuvable » juste après un `winget
install` est presque toujours ça, pas un échec d'installation ; et cela vaut aussi pour
Claude Code, qu'il faut alors relancer (voir « Pièges »).

> **Rien à faire côté shell.** Toutes les commandes du studio (`npm run new`, `qa`,
> `music:add`, `plan`…) sont des scripts Node : pas de bash à installer, pas de PATH à
> compléter, pas de `script-shell` à régler. Si une consigne plus ancienne demande
> d'ajouter `C:\Program Files\Git\bin` au PATH, elle est périmée.

### macOS

Si `brew` n'existe pas, l'installer d'abord :

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Puis :

```bash
brew install node ffmpeg
brew install yt-dlp        # facultatif
```

---

## 3. Claude Code

C'est lui qui fabrique les vidéos : sans lui, le dépôt ne sert à rien.

```bash
npm install -g @anthropic-ai/claude-code
claude --version
```

Il faut un compte Claude avec accès à Claude Code — la connexion se fait au premier
lancement. En cas de souci d'installation, la doc officielle fait foi :
<https://docs.claude.com/en/docs/claude-code>.

---

## 4. Le dépôt

Le dossier choisi compte, surtout sous Windows :

- **hors d'un dossier synchronisé** (OneDrive, Dropbox, iCloud Drive) — la synchro
  verrouille des fichiers pendant `npm install` et corrompt `node_modules` ;
- **chemin court** (`C:\video`), parce que les dépendances de Remotion créent des chemins
  profonds et que Windows plafonne historiquement à 260 caractères. Un
  `C:\Users\…\Desktop\video all manager\allmanager-video-maker` fait déjà ~70 caractères
  avant même `erp-source/`, et c'est le miroir de l'ERP qui casse en premier.

**Poser la rallonge de git avant de cloner**, sans attendre le premier échec — un
terminal ordinaire suffit, l'élévation n'est pas nécessaire :

```powershell
git config --global core.longpaths true
```

(`--system` fait la même chose pour toute la machine mais réclame un PowerShell
administrateur : le `--global` couvre déjà cette personne. Le réglage Windows
`LongPathsEnabled`, lui, est un réglage système à ne toucher que si un `ENAMETOOLONG`
apparaît réellement — voir « Pièges ».)

```bash
git clone git@github.com:gap-referencement/allmanager-video-maker.git
cd allmanager-video-maker
```

Sans clé SSH configurée, `gh repo clone gap-referencement/allmanager-video-maker` ou
l'URL HTTPS font aussi bien — la personne doit avoir accès au dépôt sur GitHub.

---

## 5. Les dépendances des trois socles

Chaque socle a son installation ; il n'y a **rien à installer à la racine**.

```bash
cd video-demo         && npm install   # ~310 Mo, quelques secondes
cd ../video-marketing && npm install   # ~310 Mo
cd ../video-formation && npm install   # ~310 Mo
cd ../video-tracker   && npm ci        # quelques Mo : de quoi passer lint et tests
cd ..
```

Le suivi (`video-tracker/`) tourne en Node pur — une vidéo se fabrique sans qu'il ait ses
dépendances. Elles ne servent qu'à `npm run lint` et `npm test`, donc à qui touche au
socle ; `npm ci` plutôt que `npm install` pour ne pas remuer le verrou de versions.

Sous Windows, un antivirus qui inspecte chaque fichier peut tripler la durée : c'est
lent, pas bloqué. Laisser finir.

---

## 6. Le miroir du code de l'ERP

La clé est enregistrée (§ 0) ; il ne reste qu'à rapatrier le miroir. **Étape
facultative** — sans elle tout fonctionne, les écrans sont alors reconstitués d'après les
captures que la personne fournit.

```bash
npm run erp:sync      # rapatrie le miroir dans erp-source/
npm run erp:status    # de quand il date
```

| Ce que répond `erp:sync` | Ce qui s'est passé |
|---|---|
| `erp-source/  <sha>  <date>` | c'est bon, l'étape est finie |
| `Aucun accès au code de l'ERP n'est enregistré` | la clé du § 0 n'a pas été enregistrée, ou l'a été ailleurs qu'à la racine du clone |
| une erreur GitHub `401` | la clé a été révoquée — en redemander une à jour |
| des lignes `Filename too long`, **puis** un `erp-source/ <sha>` d'apparence normale | Windows a tronqué le clone : `core.longpaths` n'était pas posé (§ 4). Le poser, puis relancer `erp:sync` |

---

## 7. La preuve : un rendu de 25 images

Ni `node -v` ni `npm install` ne prouvent qu'une vidéo peut sortir. Un vrai rendu, si —
et il exerce le seul morceau qui se télécharge tout seul, le navigateur headless de
Remotion (quelques centaines de Mo, uniquement la première fois).

```bash
cd video-marketing
npx remotion render squelette out/test.mp4 --frames=0-24 --scale=0.25 --muted --port=3099
```

`squelette` est la composition témoin livrée avec le socle : elle existe dans un clone
neuf, avant toute vidéo. Un `out/test.mp4` de quelques dizaines de ko = **l'installation
est bonne**. Supprimer le fichier ensuite.

Le `--port` n'est pas un détail : sans lui, Remotion sert son bundle sur le premier port
qu'il croit libre à partir de 3000, et quand un serveur de développement occupe déjà
celui-là — le front de l'ERP, typiquement — le rendu peut atterrir sur sa page et
s'arrêter sur « not a valid Remotion project » (constaté sous Windows 11 le 9 septembre
2026). La page de suivi, elle, se réserve un port libre toute seule : ce n'est qu'à la
main qu'il faut y penser. **On ne coupe jamais le serveur de la personne pour faire un
rendu.**

(Le socle `video-demo/` n'a pas de composition témoin : dans un clone neuf, son studio
affiche une liste vide, c'est normal.)

---

## 8. Ce qu'un clone neuf ne contient pas

À dire à la personne **avant** qu'elle le découvre :

- **Aucune vidéo.** `videos/<slug>/` et `public/<slug>/` sont hors git par conception :
  les vidéos existantes (`promo-2026`, `presentation-2025`…) ne sont que sur la machine
  qui les a faites. Une machine neuve peut créer des vidéos neuves, pas reprendre
  celles des autres sans qu'on lui transmette les dossiers à la main.
- **Les assets partagés** (mascotte, logos partenaires) : `public/assets/` ne contient
  que son README, ce sont des œuvres tierces. Sans eux, `<Asset>` dessine un emplacement
  lavande et la vidéo se construit quand même. `npm run assets -- <slug>` dit ce qui
  manque.

Une fois installé, tout part de la racine du dépôt :

```bash
claude          # lancé DEPUIS le dossier du dépôt, sinon les skills ne se chargent pas
```

puis `/video-marketing`, `/video-demo` ou `/video-formation`, qui répondent par un lien
vers la page de suivi.

---

## Ce que la clé est, pour qui demande

L'App GitHub `allmanager-video-maker` est installée sur `gap-referencement/erp` avec la
seule permission `contents: read` : sa clé privée n'ouvre que la lecture de ce dépôt, et
elle a été créée pour être distribuée — d'où le `.env` déjà rempli que l'équipe fait
circuler. Ce fichier porte aussi `ELEVENLABS_API_KEY`, avec quoi la musique de chaque
vidéo est composée sur son montage.

Sur macOS le `.env` est écrit en `0600`, mais **sous Windows les droits Unix n'ont aucun
effet** : le fichier y est lisible par tout ce qui tourne sous cette session. Le laisser
dans le dossier du studio ; jamais sur un partage réseau, jamais dans un dossier
synchronisé, jamais dans un dépôt. Personne n'a à le créer à la main sous Windows :
l'Explorateur refuse les noms commençant par un point et Notepad ajoute `.txt` — c'est
`key` qui l'écrit.

Qui préfère un accès individuel — révocable pour une seule personne — demande un
*fine-grained token* (dépôt `gap-referencement/erp`, permission **Contents: Read-only**)
et le donne à l'étape 0 comme n'importe quelle autre forme de clé ; `npm run erp:login`
fait la même chose en le demandant au clavier. Le `.env` de l'équipe se fabrique, lui,
depuis le poste qui détient la clé de l'App : `npm run erp:pack-env -- <clé.pem>`.

Pour vérifier la clé de la musique sans rien dépenser : `node video-tracker/cli.mjs music
demo <slug> --dry` sur une vidéo existante montre le découpage ; c'est la commande sans
`--dry` qui appelle le service.

---

## Pièges

- **« command not found » juste après une installation Windows** → le PATH est lu au
  démarrage du processus. Rouvrir le terminal suffit (§ 2) ; pour Claude Code, c'est
  l'application qu'il faut relancer. Sans relancer, on recharge le PATH en tête de
  commande :
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
  À savoir : le Git Bash de Claude Code garde le PATH périmé plus longtemps que
  PowerShell — sous Windows, faire les vérifications d'outils en PowerShell.
- **`npm warn allow-scripts … postinstall not yet covered`** → npm 11.17+ n'exécute plus
  les scripts d'installation sans accord explicite. Constaté sur `esbuild` (les deux
  socles) et sur `@anthropic-ai/claude-code`. **Ce n'est pas une panne et il n'y a rien à
  approuver** : les binaires arrivent par les paquets plateforme
  (`@esbuild/win32-x64`, `@remotion/compositor-win32-x64-msvc`), et le rendu de
  vérification (§ 7) comme `claude --version` passent. Ne pas courir après ce warning ;
  c'est le rendu qui tranche, pas la sortie de `npm install`.
- **`yt-dlp` installe son propre ffmpeg** (plus Deno) et pose un second alias `ffmpeg`
  sur le PATH. Les deux builds conviennent, il n'y a rien à arbitrer.
- **`npm run erp:sync` se termine par un `erp-source/ <sha>` mais a craché des
  `error: unable to create file … : Filename too long`** → le clone paraît réussi — le
  SHA et la date s'affichent — alors qu'il manque des fichiers, et l'écran qui manquera
  se découvrira au pire moment. Poser `git config --global core.longpaths true` (aucune
  élévation), puis relancer `npm run erp:sync` : le miroir se resynchronise par
  `reset --hard` et récupère les fichiers absents. `git -C erp-source status --porcelain`
  muet = miroir complet.
- **`LongPathsEnabled` à 0 dans le registre** → constaté sans conséquence avec un clone
  en `C:\Users\<nom>\code\allmanager-video-maker` (49 caractères) : npm aplatit
  l'arborescence et l'installation comme le rendu passent. Ne l'activer — c'est un
  réglage système, donc à faire par la personne elle-même — que si un `ENAMETOOLONG`
  apparaît réellement. C'est `core.longpaths` de git qui règle le cas du miroir, pas lui.
- **Un rendu lancé à la main s'arrête sur « Tried to go to http://localhost:3000/index.html
  … not a valid Remotion project »** → un serveur de développement occupe le 3000, et le
  test de disponibilité de Remotion ne l'a pas vu. Ajouter `--port=3099` (§ 7). La page de
  suivi n'a pas ce défaut : elle réserve un port hors de ce voisinage. Ne jamais arrêter
  le serveur de la personne.
- **`npm run new … a échoué :` suivi de rien** → npm n'a pas démarré du tout. Sous
  Windows, Node refuse d'exécuter `npm.cmd` sans shell depuis la correction de
  CVE-2024-27980, et l'échec arrive en `EINVAL`, hors de `stdout` et de `stderr`. Le
  suivi passe désormais par le script Node de npm ; si le message revient, c'est que
  `npm-cli.js` est introuvable à côté de l'exécutable Node — le dire plutôt que de
  bricoler.
- **Un rendu meurt en `EPERM` sur `state.json` ou `progress.json`** → sous Windows,
  `rename` échoue tant qu'un lecteur tient la cible ouverte, et la page relit sans arrêt.
  Le suivi réessaie quelques dizaines de millisecondes ; si ça persiste, chercher ce qui
  garde le fichier ouvert (un antivirus, un éditeur), pas le rendu.
- **Le navigateur ne s'ouvre pas tout seul sur la page de suivi** → le lien est imprimé
  dans le terminal, il suffit de le coller. Ce n'est pas une panne.
- **`npm run qa` dit que ffmpeg est introuvable** → § 2. Le contrôle est obligatoire
  avant de livrer une vidéo : ne jamais livrer en sautant le QA.
- **Le rendu de vérification échoue au téléchargement du navigateur** → réseau
  d'entreprise ou proxy. Réessayer hors VPN avant de chercher plus loin.
