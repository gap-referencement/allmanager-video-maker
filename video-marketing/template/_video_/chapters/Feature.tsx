import React from 'react';
import {BrowserWindow, Cursor} from '../../../src/components';
import {Focused} from '../../../src/erp';
import {Screen} from '../erp/Screen';
import {SCREEN} from '../erp/layout';
import {CURSOR, EVENTS, FEATURE} from '../plan';

/**
 * Ce que le chapitre montre : la fenêtre de navigateur, l'écran reconstitué dedans,
 * le curseur, et les mises en avant du plan (`Focused`). Les pilules, le titre et
 * les listes, eux, sont posés par `<MarketingVideo>` depuis le plan.
 */
export const Feature: React.FC = () => (
  <BrowserWindow rect={FEATURE.stage.rect} screen={SCREEN} zoom={FEATURE.zoom}>
    <Focused cues={FEATURE.focus}>
      <Screen events={EVENTS} />
    </Focused>
    <Cursor steps={CURSOR} size={26} />
  </BrowserWindow>
);
