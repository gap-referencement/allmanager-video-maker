# Assets partagés (hors ERP)

Les médias qui viennent d'ailleurs que de l'ERP et servent à plusieurs vidéos : logos
partenaires, mascotte, pictogrammes fournis. Déclarés dans `src/assets/manifest.ts`
(`SHARED_ASSETS`), déposés ici, **jamais versionnés** (ce sont des marques et des
œuvres tierces : le dépôt n'en garde que la liste).

```
public/assets/
  mascotte/antoine.png            la mascotte, détourée, ≥ 900 px de haut
  partenaires/prodevis.png        logo blanc sur fond transparent
  partenaires/herculepro.png      logo blanc sur fond transparent
  partenaires/google.png          le « G »
  partenaires/pagesjaunes.png     le carré PagesJaunes
```

`npm run assets -- <slug>` dit ce qui manque à une vidéo ; tant qu'un fichier manque,
`<Asset>` dessine son emplacement, et la vidéo se construit quand même.
