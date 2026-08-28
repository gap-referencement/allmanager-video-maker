---
name: installation
description: Installer le studio vidéo All Manager sur une machine neuve — Windows ou macOS — ou réparer une installation qui ne marche pas : Node, ffmpeg, Git, Claude Code, le clone du dépôt, les dépendances des deux socles, le jeton d'accès au code de l'ERP, le miroir, et le rendu de vérification qui prouve que tout fonctionne. Couvre aussi ce qu'un clone neuf ne contient pas (les vidéos, les assets partagés) et les pièges propres à chaque système. À utiliser dès que quelqu'un dit "installer", "je viens de cloner", "nouvelle machine", "ça ne marche pas chez moi", "npm run … échoue", "je n'arrive pas à rendre", "mettre en place le studio", ou "/installation".
---

# Skill : installer le studio vidéo (Windows et macOS)

Qui suit ce runbook **n'est pas développeur**. On ne lui fait choisir aucun outil, on ne
lui explique pas ce qu'est npm, on ne lui demande pas de « vérifier son PATH ». On
exécute les commandes à sa place, on **lit la sortie de chaque étape**, et on ne passe à
la suivante que si la précédente est bonne. Une étape qui échoue se répare ici — elle ne
se contourne pas, sinon la panne réapparaît trois heures plus tard au moment du rendu.

**Une seule question à poser au début** : « Windows ou Mac ? ». Tout le reste se
constate.

**Le chemin macOS a été parcouru de bout en bout ; le chemin Windows a été raisonné,
pas encore éprouvé.** Sous Windows, lire la sortie réelle de chaque commande au lieu de
la supposer, et ajouter à la section « Pièges » ce qui s'est vraiment passé.

---

## 0. L'état des lieux, avant de rien installer

Tout faire d'un coup, et lire le tableau plutôt que d'interroger l'utilisateur.

```bash
node -v            # attendu : v20 ou plus
npm -v
git --version
ffmpeg -version    # première ligne suffit
bash --version     # Windows : indispensable, les scripts qa/new passent par bash
```

| Sortie | Ce que ça veut dire | Où aller |
|---|---|---|
| `node` absent ou < v20 | rien ne tournera | § 1 |
| `ffmpeg` absent | le contrôle avant livraison (`npm run qa`) refusera de démarrer | § 1 |
| `bash` absent (Windows) | `npm run new` et `npm run qa` échoueront | § 1, encadré bash |
| tout est là | passer au dépôt | § 3 |

Si le dépôt est déjà cloné, compléter :

```bash
ls video-demo/node_modules video-marketing/node_modules   # présents ?
node tools/erp-source.mjs status                          # le miroir de l'ERP existe ?
```

---

## 1. Les outils système

### Windows

`winget` est fourni avec Windows 11. Ouvrir **PowerShell** et :

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Gyan.FFmpeg
winget install yt-dlp.yt-dlp        # facultatif : rapatrier une vidéo de référence
```

**Fermer et rouvrir le terminal après ces installations** — le PATH n'est relu qu'au
démarrage d'un nouveau terminal. Une commande « introuvable » juste après un `winget
install` est presque toujours ça, pas un échec d'installation.

> **bash doit répondre.** Les scripts `npm run new`, `npm run qa` et `npm run music:add`
> sont des scripts bash. Git for Windows en fournit un, mais son installeur ne met par
> défaut que `C:\Program Files\Git\cmd` dans le PATH, où `bash.exe` **n'est pas**.
> Vérifier `bash --version` ; s'il est introuvable, le plus simple est de dire à npm
> quel shell utiliser, une fois pour toutes :
>
> ```powershell
> npm config set script-shell "C:\Program Files\Git\bin\bash.exe"
> ```
>
> Puis revérifier avec `npm run qa` sur un rendu existant, ou au pire `bash --version`
> après avoir ajouté `C:\Program Files\Git\bin` au PATH.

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

## 2. Claude Code

C'est lui qui fabrique les vidéos : sans lui, le dépôt ne sert à rien.

```bash
npm install -g @anthropic-ai/claude-code
claude --version
```

Il faut un compte Claude avec accès à Claude Code — la connexion se fait au premier
lancement. En cas de souci d'installation, la doc officielle fait foi :
<https://docs.claude.com/en/docs/claude-code>.

---

## 3. Le dépôt

Le dossier choisi compte, surtout sous Windows :

- **hors d'un dossier synchronisé** (OneDrive, Dropbox, iCloud Drive) — la synchro
  verrouille des fichiers pendant `npm install` et corrompt `node_modules` ;
- **chemin court** sous Windows (`C:\video`), parce que les dépendances de Remotion
  créent des chemins profonds et que Windows plafonne historiquement à 260 caractères.
  Au moindre doute, une fois, en PowerShell administrateur :
  `git config --system core.longpaths true`.

```bash
git clone git@github.com:gap-referencement/allmanager-video-maker.git
cd allmanager-video-maker
```

Sans clé SSH configurée, `gh repo clone gap-referencement/allmanager-video-maker` ou
l'URL HTTPS font aussi bien — la personne doit avoir accès au dépôt sur GitHub.

---

## 4. Les dépendances des deux socles

Chaque socle a son installation ; il n'y a **rien à installer à la racine** ni dans
`video-tracker/` (Node pur).

```bash
cd video-demo      && npm install     # ~700 Mo, plusieurs minutes
cd ../video-marketing && npm install  # ~670 Mo
cd ..
```

Sous Windows, un antivirus qui inspecte chaque fichier peut tripler la durée : c'est
lent, pas bloqué. Laisser finir.

---

## 5. L'accès au code de l'ERP

Les écrans des vidéos sont reconstitués d'après le code du front : c'est ce qui donne les
libellés et les couleurs exacts. **Étape facultative** — sans elle tout fonctionne, les
écrans sont alors reconstitués d'après les captures que la personne fournit. Le dire
plutôt que de laisser croire à un échec.

Ce qu'on lui donne est un **jeton**, jamais la clé privée de l'App : un *fine-grained
token* GitHub, dépôt `gap-referencement/erp` uniquement, permission
**Contents: Read-only**, avec une expiration. Il se révoque personne par personne,
il n'ouvre que la lecture, et il tient sur une ligne.

```bash
npm run erp:login     # demande le jeton (saisie masquée), le VÉRIFIE auprès de GitHub, l'enregistre dans .env
npm run erp:sync      # rapatrie le miroir dans erp-source/
```

Ne jamais faire créer le fichier `.env` à la main : l'Explorateur Windows refuse les noms
commençant par un point et Notepad y ajoute `.txt`. Ne jamais non plus faire coller le
jeton dans un `echo … > .env`, qui le laisse dans l'historique du shell. `erp:login`
existe pour ces deux raisons, et il n'enregistre rien tant que GitHub n'a pas confirmé
que le jeton ouvre le dépôt.

Ce que `erp:login` répond, et quoi en faire :

| Message | Ce qui s'est passé |
|---|---|
| `Jeton vérifié sur … et enregistré` | continuer par `npm run erp:sync` |
| `Ce jeton n'est pas reconnu par GitHub` | expiré, révoqué, ou collé incomplet — le refaire créer |
| `Ce jeton est valide mais n'ouvre pas …` | il a été créé sans le dépôt, ou sans `Contents: Read-only` |

Le poste de référence et la CI, eux, portent l'**App GitHub** (App ID `4750478`) et sa
clé privée dans `~/.config/allmanager-video-maker/erp-app.pem` — `erp:sync` la trouve
tout seul. **Cette clé ne se distribue jamais** : qui l'a peut fabriquer des jetons à
volonté, pour toute l'installation.

## 6. La preuve : un rendu de 25 images

Ni `node -v` ni `npm install` ne prouvent qu'une vidéo peut sortir. Un vrai rendu, si —
et il exerce le seul morceau qui se télécharge tout seul, le navigateur headless de
Remotion (quelques centaines de Mo, uniquement la première fois).

```bash
cd video-marketing
npx remotion render squelette out/test.mp4 --frames=0-24 --scale=0.25 --muted
```

`squelette` est la composition témoin livrée avec le socle : elle existe dans un clone
neuf, avant toute vidéo. Un `out/test.mp4` de quelques dizaines de ko = **l'installation
est bonne**. Supprimer le fichier ensuite.

(Le socle `video-demo/` n'a pas de composition témoin : dans un clone neuf, son studio
affiche une liste vide, c'est normal.)

---

## 7. Ce qu'un clone neuf ne contient pas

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

puis `/video-marketing` ou `/video-demo`, qui répondent par un lien vers la page de
suivi.

---

## Pièges

- **« command not found » juste après une installation Windows** → terminal pas rouvert
  (§ 1). C'est la cause dans la quasi-totalité des cas.
- **`$'\r': command not found` sur un script `.sh`** → le fichier a été récupéré en
  CRLF. Le `.gitattributes` du dépôt l'empêche ; si ça arrive quand même, le clone est
  antérieur à ce fichier : `git rm --cached -r . && git reset --hard` remet les fins de
  ligne d'aplomb.
- **Le navigateur ne s'ouvre pas tout seul sur la page de suivi** → le lien est imprimé
  dans le terminal, il suffit de le coller. Ce n'est pas une panne.
- **`npm run qa` dit que ffmpeg est introuvable** → § 1. Le contrôle est obligatoire
  avant de livrer une vidéo : ne jamais livrer en sautant le QA.
- **Le rendu de vérification échoue au téléchargement du navigateur** → réseau
  d'entreprise ou proxy. Réessayer hors VPN avant de chercher plus loin.
- **`npm run erp:sync` : « Aucun accès au code de l'ERP n'est enregistré »** → `npm run
  erp:login` n'a pas été fait, ou son jeton a expiré (§ 5).
