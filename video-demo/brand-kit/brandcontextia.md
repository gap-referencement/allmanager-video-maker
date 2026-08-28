# Contexte de marque All Manager — référence pour IA et production

**Version :** 2.3.0  
**État :** six décisions adoptées ; trois décisions ouvertes  
**Référence humaine :** [charte-graphique-all-manager-v2.3.html](./charte-graphique-all-manager-v2.3.html)  
**Empreinte de la référence humaine :** `9fdfa624ee55bb51961f46084c8e131050d9a0744250406e42531d59980b2ca1`  
**Dernier contrôle des sources :** 25 août 2026

## 1. Règle de lecture

Le site public All Manager est la source de vérité de l'identité actuelle. Ce kit ne le modifie pas.

Quatre espaces techniques sont séparés :

- `am.current` : règles actuelles relevées sur le site ;
- `am.target` : décisions adoptées pour un nouveau support et pour une future reprise ;
- `am.local.audit` : couleurs et mesures propres à la capture Audit Offre Menuiserie ;
- `am.candidate` : uniquement P-05 et P-06, encore ouvertes. P-04 est une méthode éditoriale ouverte sans jeton.

Pour reproduire le site existant, utiliser `am.current`. Pour créer un nouveau support, utiliser `am.target`. Ne jamais brancher une cible dans le site actuel sans reprise explicite du composant et contrôle de régression.

Pour un support existant, corriger ces sujets lorsqu'il est repris. Ne pas imposer une refonte globale automatique.

Pour toute comparaison avant/après, reprendre exactement le même contenu et ne modifier que la variable annoncée. Jeu de test commun : « Vendez-vous une menuiserie, ou une expérience qui donne envie de signer ? » · « Un ERP tout-en-un » · « Du premier contact à la clôture du chantier. » · « Demander une démonstration » · « All Manager · 2026 ».

## 2. Bloc compact pour une intelligence artificielle

Produire une communication All Manager, pas une fausse capture du logiciel. Utiliser `am.target` pour un nouveau support, `am.current` pour représenter le site existant et `am.local.audit` uniquement dans Audit Offre Menuiserie. Ne jamais utiliser P-04, P-05 ou P-06 comme règle officielle avant décision humaine.

All Manager s'adresse aux entreprises de menuiserie. Écrire de manière concrète, professionnelle et orientée résultat. Employer les mots métier utiles : devis, commande, métrage, ARC, planning, pose, chantier et SAV. Vouvoyer les clients et prospects. Ne jamais inventer un chiffre, un client, un témoignage, un résultat ou une interface.

Police principale : Plus Jakarta Sans si elle est disponible, sinon la pile système fournie dans les jetons. Le site charge les graisses 300 à 700. Le kit embarque 400, 500, 600 et 700, qui couvrent les règles des nouveaux supports ; la graisse 300 reste documentée comme valeur du site actuel mais n'est pas redistribuée. Utiliser les rôles responsive ci-dessous plutôt qu'une échelle fixe inventée.

## 3. Identité actuelle

| Rôle | Valeur actuelle | Usage |
|---|---:|---|
| Action et accent | `#4C68FF` | Boutons principaux et accents du site |
| Titre et fond sombre | `#112359` | Titres, zones sombres |
| Texte courant | `#384B78` | Paragraphes sur fond clair |
| Fond de page | `#F9FAFD` | Surface principale |
| Carte | `#FFFFFF` | Cartes et surfaces élevées |
| Bordure | `#DCE0EA` | Boutons secondaires et séparateurs |

Couleurs secondaires observées : `#A4ADFF`, `#9FE2FF`, `#E1E4FF`, `#FFA87B`, `#FFD178` et `#14CA74`. Elles gardent les usages décrits dans `tokens.json` ; leur présence ne les transforme pas en couleurs de statut universelles.

### Typographie responsive actuelle

| Rôle | ≥ 992 px | 768–991 px | 480–767 px | ≤ 479 px | Graisse |
|---|---:|---:|---:|---:|---:|
| H1 principal | 60 px | 48 px | 38 px | 36 px | 700 |
| H2 principal | 36 px | 28 px | 24 px | 24 px | 700 |
| Corps | 18 px | 18 px | 16 px | 16 px | 500 |
| Bouton principal | 18 px | 18 px | 16 px | 16 px | 500 |

Une variante du site descend actuellement à 12 px sur petit écran. Elle est documentée comme dette : aucun nouveau texte lisible ou cliquable ne doit être créé sous 13 px.

### Formes et composants actuels

- conteneur maximal : 1 272 px ; ruptures : 991, 767 et 479 px ;
- carte : rayon 24 px sur ordinateur, 18 px sur tablette et 16 px sur mobile ;
- bouton principal : `#4C68FF`, texte blanc, 18/500 puis 16/500, rayon 42 px, marge intérieure 10 × 20 px ;
- bouton secondaire : transparent, texte `#112359`, bordure `#DCE0EA`, rayon 32 px ;
- survol actuel de certains boutons : réduction à 94 % pendant 300 ms ; la préférence de mouvement réduit annule cette transformation dans les nouveaux supports.

## 4. Contraste et trajectoire

Le blanc sur `#4C68FF` mesure 4,44:1. C'est l'état actuel, légèrement sous le seuil WCAG AA de 4,5:1 pour un texte de taille courante. Le blanc sur la cible adoptée P-01 `#445DE5` mesure 5,33:1.

Ne jamais masquer cet écart en remplaçant silencieusement la couleur du site. Utiliser `#445DE5` sur les nouveaux supports. Le site reste en `#4C68FF` jusqu'à une future reprise contrôlée de son composant bouton.

## 5. Audit Offre Menuiserie

Audit Offre Menuiserie est un outil présenté dans la capture fournie. Elle montre une page d'accueil avec navigation, promesse commerciale, deux actions, score global et cartes de synthèse. Elle sert de preuve du rendu de cet écran précis.

| Usage local | Texte | Fond |
|---|---:|---:|
| Preuves | `#005235` | `#C3F5DE` |
| Prix | `#784500` | `#FAEDBC` |
| SAV | `#922F0A` | `#FFD8C5` |
| Freins | `#36338A` | `#DEDFFF` |
| Plan | `#003B71` | `#BFEEFF` |

Ces couples restent sous `am.local.audit`. P-07 confirme qu'ils ne deviennent pas des statuts transversaux. Toujours afficher le mot du statut : la couleur seule ne porte jamais l'information.

## 6. Registre des décisions

| ID | Sujet | État | Règle complète | Contrôle restant |
|---|---|---|---|---|
| P-01 | Bleu d'action accessible | adoptée | Employer #445DE5 pour une nouvelle action portant du texte blanc et lors d'une future reprise du composant ; conserver #4C68FF sur le site actuel. | Aucun contrôle de décision restant |
| P-02 | Protection et taille du logo | adoptée provisoirement | Réserver une zone libre égale à la hauteur du symbole et utiliser provisoirement 35 mm comme largeur minimale du logo horizontal imprimé. | Imprimer le SVG maître à 35 mm, contrôler la lisibilité et l'authenticité du fichier. |
| P-03 | États interactifs | adoptée | Pour toute nouvelle interface, fournir repos, survol, focus clavier, appui, chargement et désactivation ; focus marine 3 px décalé de 4 px, appui 1 px et libellé Chargement…. | Aucun contrôle de décision restant |
| P-04 | Traitement photographique | ouverte | Proposition : conserver l'original, identifier le sujet, produire seulement le recadrage requis, limiter les retouches techniques et tracer les droits. | Valider ou ajuster la méthode avec de vraies photographies et leurs droits. |
| P-05 | Bibliothèque d'icônes | ouverte | Proposition : utiliser Lucide par défaut pour les nouvelles icônes lorsqu'une correspondance métier claire est validée, sans remplacement massif du site. | Choisir la bibliothèque et valider le tableau de correspondance métier. |
| P-06 | Modèles de supports | ouverte | Proposition : créer quatre bases indépendantes pour présentation 16:9, e-mail de 640 px, vidéo 1080p sous-titrée et publication 1080 × 1350 px. | Valider séparément chaque modèle avec un contenu réel. |
| P-07 | Palette de statuts Audit | adoptée | Conserver les cinq couples dans l'espace local Audit et ne pas les généraliser en statuts transversaux. | Aucun contrôle de décision restant |
| P-08 | Échelles typographiques par support | adoptée provisoirement | Document A4 24/18/13 pt ; présentation 16:9 32/20/13 pt ; e-mail et nouvelle page marketing 28/16/13 px. Le site actuel garde son responsive. | Imprimer, projeter et envoyer un contenu réel avant validation définitive. |
| P-09 | Gouvernance de la charte | adoptée | Jordan Khalifa décide du rendu ; Reynald Stevens synchronise et teste ; revue annuelle ou immédiatement après un changement visible. | Aucun contrôle de décision restant |

### Valeurs adoptées provisoirement dans P-08

| Support | Échelle cible |
|---|---|
| Document A4 | titre 24 pt · section 18 pt · corps 13 pt |
| Présentation 16:9 | titre 32 pt · corps 20 pt · pied 13 pt |
| E-mail | titre 28 px · corps 16 px · note 13 px |
| Nouvelle page marketing | titre 28 px · corps 16 px · note 13 px |

Les maquettes HTML répètent le même jeu complet : « Vendez-vous une menuiserie, ou une expérience qui donne envie de signer ? », « Un ERP tout-en-un », « Du premier contact à la clôture du chantier. », « Demander une démonstration » et « All Manager · 2026 ». Aucune coupe n'est visible dans ces maquettes. Cela ne prouve pas le confort d'une impression, d'une projection ni de tous les clients e-mail. Les quatre échelles sont donc adoptées provisoirement et exigent un test réel.

### Logo P-02

- zone libre : une hauteur réelle de symbole ;
- largeur minimale imprimée : 35 mm ;
- état : adopté provisoirement ;
- contrôle obligatoire : imprimer le SVG maître à 35 mm et contrôler sa lisibilité ;
- le SVG maître n'a pas encore été obtenu dans les actifs publics.

### États interactifs P-03

Toute nouvelle interface prévoit repos, survol, clavier, appui, attente et indisponibilité. Focus : marine, 3 px, décalage 4 px. Appui : déplacement 1 px. Attente : libellé explicite « Chargement… ». Lors d'une future reprise du site, appliquer ces états uniquement au composant concerné, puis tester clavier, mobile et mouvement réduit.

### Gouvernance P-09

- propriétaire de marque : Jordan Khalifa ;
- propriétaire technique : Reynald Stevens ;
- revue : une fois par an ou immédiatement après un changement visible ;
- l'IA compare, calcule, simule, régénère et prépare le rapport ; elle ne valide pas seule le rendu, les droits, le SVG maître ou la publication.

## 7. Fabrication et contrôle

`build-brand-kit.mjs` est la source technique unique. `tokens.json`, `tokens.css` et ce fichier sont générés ensemble. Toute modification de la charte HTML impose la séquence suivante :

1. mettre à jour les données structurées dans `build-brand-kit.mjs` ;
2. exécuter `node build-brand-kit.mjs` ;
3. exécuter `node build-brand-kit.mjs --check --manifest` ;
4. contrôler le HTML et les trois sorties avant diffusion.

Le contrôle compare les fichiers octet pour octet et lie les sorties à l'empreinte du HTML. Il échoue si le HTML change sans régénération, si un jeton actuel dépend d'une cible ou d'un candidat, si le registre n'a pas six décisions adoptées et trois ouvertes, si P-08 diverge ou si les contrastes attendus changent.

## 8. Sources

- [Site officiel All Manager](https://www.allmanager.fr/)
- [Logo horizontal couleur publié](./assets/logo-horizontal-couleur-publie.png) — empreinte `75d8d0c8fe371603086724e7994ec2a686abe2d0d1b7565be5e5e2d14336c339`
- [Police Plus Jakarta Sans distribuée](./assets/PlusJakartaSans-Regular.ttf) et [licence OFL](./assets/OFL-PlusJakartaSans.txt)
- [Capture Audit Offre Menuiserie agrandie 2×](./assets/audit-offre-menuiserie-source-upscale-2x.png) — empreinte `9b8ddbabdf2fe6bd5c85a875d53977765da0bfbad00fd25ae2b050026f4dc069`
- [Feuille CSS publique contrôlée](https://cdn.prod.website-files.com/69ef4fa5a6c71065341fbf0b/css/all-manager-ed1584.webflow.shared.560e3b107.css)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [WCAG 2.2 — agrandissement du texte](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
- [WCAG 2.2 — réorganisation à 320 px](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [WCAG 2.2 — test des espacements](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)
- [Government Communication Service — impression claire](https://www.communications.gov.uk/publication/accessibility-standards/)
- [Microsoft — lisibilité des présentations](https://support.microsoft.com/en-us/PowerPoint/accessibility/video-design-slides-for-people-with-dyslexia)
- [Adobe Campaign — lisibilité des e-mails](https://experienceleague.adobe.com/en/docs/campaign-web/v8/content/email-design/accessible-content)
- [Design Tokens Format Module 2025.10](https://www.designtokens.org/TR/2025.10/format/)
- [Licence OFL 1.1 de Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans/blob/master/OFL.txt)
- [Licence ISC officielle de Lucide](https://lucide.dev/license)

Le projet Webflow privé, son historique et ses composants non publiés ne sont pas accessibles dans ce kit. Les faits actuels viennent de ce qui est public et de la capture fournie. Les règles cibles viennent des décisions humaines datées du 25 août 2026.
