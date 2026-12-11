/**
 * La police du kit : Plus Jakarta Sans. Il n'y a pas de police secondaire — le kit
 * n'en prévoit aucune. Le chargement des fichiers est dans `fonts.ts`, à côté, importé
 * pour son effet par `<TrainingVideo>`.
 */
export const FAMILY = 'Plus Jakarta Sans';

/** La pile du kit : Plus Jakarta Sans, sinon les polices système qu'il désigne. */
export const SANS = `'${FAMILY}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif`;
