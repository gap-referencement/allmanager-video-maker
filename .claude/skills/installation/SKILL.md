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
```

| Sortie | Ce que ça veut dire | Où aller |
|---|---|---|
| `node` absent ou < v20 | rien ne tournera | § 1 |
| `ffmpeg` absent | le contrôle avant livraison (`npm run qa`) refusera de démarrer | § 1 |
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
  Poser la rallonge **avant de cloner**, sans attendre le premier échec — un simple
  terminal suffit, l'élévation n'est pas nécessaire :
  `git config --global core.longpaths true`.
  (`--system` fait la même chose pour toute la machine, mais réclame un PowerShell
  administrateur : le `--global` couvre déjà cette personne.)

```bash
git clone git@github.com:gap-referencement/allmanager-video-maker.git
cd allmanager-video-maker
```

Sans clé SSH configurée, `gh repo clone gap-referencement/allmanager-video-maker` ou
l'URL HTTPS font aussi bien — la personne doit avoir accès au dépôt sur GitHub.

---

## 4. Les dépendances des deux socles

Chaque socle a son installation ; il n'y a **rien à installer à la racine**.

```bash
cd video-demo      && npm install     # ~700 Mo, plusieurs minutes
cd ../video-marketing && npm install  # ~670 Mo
cd ../video-tracker   && npm ci       # quelques Mo : de quoi passer lint et tests
cd ..
```

Le suivi (`video-tracker/`) tourne en Node pur — une vidéo se fabrique sans qu'il ait
ses dépendances. Elles ne servent qu'à `npm run lint` et `npm test`, donc à qui touche
au socle ; `npm ci` plutôt que `npm install` pour ne pas remuer le verrou de versions.

Sous Windows, un antivirus qui inspecte chaque fichier peut tripler la durée : c'est
lent, pas bloqué. Laisser finir.

---

## 5. L'accès au code de l'ERP

Les écrans des vidéos sont reconstitués d'après le code du front : c'est ce qui donne les
libellés et les couleurs exacts. **Étape facultative** — sans elle tout fonctionne, les
écrans sont alors reconstitués d'après les captures que la personne fournit. Le dire
plutôt que de laisser croire à un échec.

Ce qu'on lui donne est **un fichier `.env`**, déjà rempli, préparé une fois pour toute
l'équipe. Il porte la clé de lecture de l'App GitHub `allmanager-video-maker`, installée
sur `gap-referencement/erp` avec la seule permission `contents: read` : elle n'ouvre que
la lecture de ce dépôt, et elle a été créée pour être distribuée. Il porte aussi
`ELEVENLABS_API_KEY`, avec quoi la musique de chaque vidéo est composée sur son montage.
Sans elle, tout marche sauf la musique : une démo se rabat sur le catalogue du socle, une
vidéo marketing reste muette.

Le poser à la racine du clone (à côté de `package.json`), puis :

```bash
npm run erp:sync      # rapatrie le miroir dans erp-source/
npm run erp:status    # de quand il date
```

Sous Windows, faire copier le fichier reçu — **ne jamais le faire créer à la main** :
l'Explorateur refuse les noms commençant par un point et Notepad y ajoute `.txt`. Un
`.env` qui s'appelle en réalité `.env.txt` est la panne n° 1 de cette étape ;
`dir /a` dans le dossier montre le vrai nom.

Ce fichier porte une clé : sur macOS il est écrit en `0600`, mais **sous Windows les
droits Unix n'ont aucun effet** — il y est lisible par tout ce qui tourne sous cette
session. Le laisser dans le dossier du studio ; jamais sur un partage réseau, jamais
dans un dossier synchronisé (OneDrive, Drive), jamais dans un dépôt.

Ce que répond `erp:sync`, et quoi en faire :

| Message | Ce qui s'est passé |
|---|---|
| `erp-source/  <sha>  <date>` | c'est bon, l'étape est finie |
| `Aucun accès au code de l'ERP n'est enregistré` | le `.env` n'est pas là, ou pas au bon nom (voir ci-dessus) |
| une erreur GitHub `401` | la clé du `.env` a été révoquée — en redemander un à jour |
| des lignes `Filename too long`, puis un `erp-source/  <sha>` d'apparence normale | Windows a tronqué le clone : `core.longpaths` n'était pas posé (§ 3). Le poser, puis relancer `npm run erp:sync` |

Pour vérifier la clé de la musique, sans rien dépenser : `node video-tracker/cli.mjs music
demo <slug> --dry` sur une vidéo existante montre le découpage ; c'est la commande sans
`--dry` qui appelle le service.

Qui préfère un accès individuel — révocable pour une seule personne — passe par
`npm run erp:login` : il demande un *fine-grained token* (dépôt `gap-referencement/erp`,
permission **Contents: Read-only**), le vérifie auprès de GitHub et l'enregistre.
Le `.env` de l'équipe se fabrique, lui, depuis le poste qui détient la clé de l'App :
`npm run erp:pack-env -- <clé.pem>`.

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
- **`npm run erp:sync` : « Aucun accès au code de l'ERP n'est enregistré »** → le `.env`
  de l'équipe n'a pas été posé à la racine du clone, ou Windows l'a nommé `.env.txt`
  (§ 5).
- **Un rendu lancé à la main (`npm run draft`) s'arrête sur « Tried to go to
  http://localhost:3000/index.html … not a valid Remotion project »** → constaté sous
  Windows 11 le 9 septembre 2026. Remotion vise le port 3000 et, s'il l'y trouve
  occupé, s'y connecte quand même : un serveur de développement qui traîne là — le
  front de l'ERP, typiquement — lui sert sa propre page. Le suivi
  (`cli.mjs render`) réserve un port libre et n'a pas ce défaut ; à la main, ajouter
  `--port=3099`. Ne jamais arrêter le serveur de la personne pour faire un rendu.
- **`npm run erp:sync` se termine par un `erp-source/  <sha>` mais a craché des
  `error: unable to create file … : Filename too long`** → constaté sous Windows 11 le
  9 septembre 2026. Le clone paraît réussi — le SHA et la date s'affichent — alors qu'il
  manque des fichiers, et l'écran qui manquera se découvrira au pire moment. Poser
  `git config --global core.longpaths true` (aucune élévation nécessaire), puis relancer
  `npm run erp:sync` : le miroir se resynchronise par `reset --hard` et récupère les
  fichiers absents. `git -C erp-source status --porcelain` muet = miroir complet.
  Le dossier était ici `C:\Users\…\Desktop\video all manager\allmanager-video-maker`,
  soit ~70 caractères avant même `erp-source/` : d'où l'intérêt du chemin court du § 3.

