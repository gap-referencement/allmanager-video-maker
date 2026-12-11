import React from 'react';
import {AbsoluteFill} from 'remotion';
import {COLORS} from '../../brand';

/**
 * Le fond d'une formation : le fond de page du site, uni. Une formation est un tutoriel,
 * pas une publicité — rien derrière l'écran ne doit attirer l'œil, ni dégradé ni halo.
 */
export const Wallpaper: React.FC = () => <AbsoluteFill style={{background: COLORS.page}} />;
