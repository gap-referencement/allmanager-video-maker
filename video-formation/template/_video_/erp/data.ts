/**
 * Les données affichées : plausibles, anonymes, inventées — aucun client, aucun
 * adhérent, aucun montant réel (le kit l'interdit). Les mots de l'UI, eux, sont ceux
 * de l'ERP : on les reprend tels quels des `translations.ts` du front.
 */
export const ORDER = {reference: 'C26-0412', customer: 'Chantier Martin', status: 'À contrôler'};

export const STEPS = ['Informations', 'Liste des produits', 'Contrôle', 'Signature', 'Semaine de livraison'];
export const ACTIVE_STEP = 2;

export const LINES = [
  {name: 'Coulissant 2 vantaux 2 rails', detail: 'Rep. 001 · Qté 1', price: '748,07 €'},
  {name: 'Coulissant 3 vantaux 3 rails', detail: 'Rep. 002 · Qté 1', price: '1 121,36 €'},
  {name: 'Fenêtre 2 vantaux', detail: 'Rep. 003 · Qté 2', price: '612,40 €'},
];

export const SUMMARY = {
  title: 'Récapitulatif du contrôle',
  lines: ['3 produits contrôlés', 'Aucune anomalie', 'Prêt pour la signature'],
};
