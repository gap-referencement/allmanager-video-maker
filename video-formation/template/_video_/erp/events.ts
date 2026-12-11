/**
 * Ce que l'écran anime, et quand — en secondes de la séquence d'action. Le plan de
 * montage les cale sur ses scènes (`T` → `EVENTS`) ; l'écran ne connaît que ces
 * instants, jamais une seconde en dur.
 */
export type ScreenEvents = {
  /** Le clic sur le bouton : il s'enfonce. */
  clickAt: number;
  /** Le récapitulatif entre. */
  summaryAt: number;
};
