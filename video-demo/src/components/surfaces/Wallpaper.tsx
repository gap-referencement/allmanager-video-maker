import React from 'react';
import {AbsoluteFill} from 'remotion';
import {COLORS} from '../../brand';

/**
 * Le fond d'une démo : le blanc du site, réchauffé par trois halos pris dans sa
 * palette — la lavande et le cyan des surfaces secondaires, une touche du bleu
 * d'action — assez pour donner de la profondeur derrière une fenêtre flottante, sans
 * rien qui bouge. Un fond animé sauterait à chaque frontière de `<Sequence>`
 * (l'horloge y repart de zéro) : celui-ci est statique par construction.
 */
export const Wallpaper: React.FC = () => (
  <AbsoluteFill
    style={{
      background: [
        `radial-gradient(ellipse 55% 60% at 10% 6%, ${COLORS.lavender} 0%, transparent 70%)`,
        `radial-gradient(ellipse 50% 55% at 92% 96%, ${COLORS.cyan}B3 0%, transparent 70%)`,
        `radial-gradient(ellipse 35% 40% at 78% 12%, ${COLORS.action}1A 0%, transparent 70%)`,
        COLORS.card,
      ].join(', '),
    }}
  />
);
