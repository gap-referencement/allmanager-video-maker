/**
 * Les questions du brief, par genre de vidéo. La page les affiche, `cli.mjs read`
 * les relit avec leurs libellés.
 *
 * Le brief est court : ce que la vidéo raconte, où elle sera publiée, et si elle a une
 * musique. Tout ce qui se déduit — la durée, les écrans de l'ERP à reconstituer, le
 * genre, l'ambiance de la musique — est décidé par Claude d'après cette liste, jamais
 * demandé.
 *
 *   key          la clé dans state.answers
 *   type         text | textarea | radio | checkbox
 *   required     bloque l'envoi tant qu'elle est vide
 *   placeholder  un vrai exemple, pas une consigne
 *   options      pour un radio : {value, label, hint}
 *   box          pour une case à cocher : ce qui est écrit à côté d'elle
 */

const PUBLISH = {
  key: 'publish',
  label: 'Où allez-vous la publier ?',
  type: 'radio',
  required: true,
  default: 'landscape',
  options: [
    {value: 'landscape', label: 'Site, YouTube, salon', hint: 'Format paysage.'},
    {value: 'square', label: 'LinkedIn, fil Instagram', hint: 'Format carré.'},
    {value: 'portrait', label: 'Reels, Shorts, TikTok', hint: 'Format vertical.'},
  ],
};

/**
 * La musique n'est pas choisie dans un catalogue : elle est composée pour la vidéo, sur
 * son montage. La case dit seulement s'il en faut une — l'ambiance, c'est Claude.
 */
const MUSIC = {
  key: 'music',
  label: 'Une musique de fond ?',
  hint: 'Elle est composée pour cette vidéo : elle épouse son rythme et s’éteint avec elle.',
  type: 'checkbox',
  default: true,
  box: 'Oui, avec une musique',
};

const NOTES = {
  key: 'notes',
  label: 'Autre chose à savoir ?',
  hint: 'Facultatif.',
  type: 'textarea',
  rows: 3,
  placeholder: "Ne pas montrer les tarifs.\nOn aime bien le style de la vidéo dont j'ai mis le lien.",
};

export const QUESTIONS = {
  marketing: [
    {
      key: 'subject',
      label: 'De quoi parle la vidéo ?',
      hint: 'Une phrase — ce que le spectateur doit retenir.',
      type: 'text',
      required: true,
      placeholder: 'Le seul logiciel tout-en-un pour les menuisiers',
    },
    {
      key: 'content',
      label: 'Ce qu’il faut présenter',
      hint: 'Une idée par ligne, avec vos mots. Signalez les nouveautés entre parenthèses.',
      type: 'textarea',
      required: true,
      rows: 9,
      placeholder:
        'Proposition commerciale (nouveau module)\nSuivi de commande et dossier client\nContrôle des ARC\nPlanification et suivi de chantier (nouveau planning)\nAnomalies et alertes\nRentabilité et statistiques\nApplication mobile\nCollecte des avis clients',
    },
    PUBLISH,
    MUSIC,
    NOTES,
  ],

  demo: [
    {
      key: 'subject',
      label: 'Qu’est-ce que vous voulez montrer ?',
      hint: 'La fonctionnalité, en quelques mots.',
      type: 'text',
      required: true,
      placeholder: 'Écrire ses retours directement sur le PDF de l’ARC',
    },
    {
      key: 'content',
      label: 'Comment ça se passe ?',
      hint: 'Les étapes dans l’ordre, avec vos mots. Une capture ou une vidéo de l’écran vaut mieux qu’un long texte : déposez-la juste en dessous.',
      type: 'textarea',
      required: true,
      rows: 8,
      placeholder:
        'On ouvre l’ARC reçu du fournisseur\nOn écrit ses retours directement sur le PDF\nOn envoie la demande de correction\nLe fournisseur renvoie un ARC corrigé',
    },
    PUBLISH,
    MUSIC,
    NOTES,
  ],
};

/** Ce qu'on attend comme médias, et ce qu'en fait Claude. */
export const MEDIA_HINTS = {
  marketing: {
    intro:
      "Tout ce qui peut aider : des captures des écrans dont vous parlez, une vidéo dont vous aimez le style, les logos et photos à faire apparaître. Rien n'est monté tel quel — les écrans sont redessinés.",
    reference: "Captures d'écran, vidéo, lien YouTube d'une vidéo dont vous aimez le style.",
    asset: 'Logos partenaires, mascotte, photos, vidéos de chantier — ils apparaîtront dans la vidéo.',
  },
  demo: {
    intro:
      "Le plus utile ici : des captures de l'écran réel, ou une vidéo où vous faites la manipulation. Et **le vrai document** que ça manipule (le PDF d'un ARC, d'un devis, d'une facture) — un document inventé ne ressemble jamais à un vrai. Rien n'est monté tel quel : chaque écran est reconstitué.",
    reference: "Captures d'écran, vidéo de la manipulation, PDF du document, lien Loom ou YouTube.",
    asset: 'Rare pour une démo : un logo ou une image qui doit apparaître dans la vidéo.',
  },
};
