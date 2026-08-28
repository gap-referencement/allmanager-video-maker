import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Button, Checkbox, ERP, ErpScreen, Panel, Part, Table, Tabs} from '../../../src/erp';
import {LINES, TABS} from './data';
import type {ScreenEvents} from './events';
import {PADDING, SCREEN, TARGETS} from './layout';

/**
 * Un écran de l'ERP reconstitué tel qu'il existe — à remplacer par la page de la
 * vidéo : la structure des références, les mots de l'UI, les couleurs de `ERP`
 * (jamais un hexadécimal ici), tout ce qui bouge daté par `events`. Chaque bloc
 * qu'on voudra montrer seul est un `<Part id>`.
 */
export const Screen: React.FC<{events: ScreenEvents}> = ({events}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const pressed = t >= events.clickAt && t < events.clickAt + 0.35;

  return (
    <ErpScreen size={SCREEN}>
      <Part id="tabs" style={{position: 'absolute', left: PADDING, top: 24, right: PADDING}}>
        <Tabs items={TABS} active={1} more />
      </Part>
      <Part id="button" style={{position: 'absolute', left: TARGETS.button.x, top: TARGETS.button.y}}>
        <Button pressed={pressed} icon={<span style={{fontSize: 16, lineHeight: 1}}>+</span>}>
          Déclarer une anomalie
        </Button>
      </Part>
      <Part
        id="table"
        style={{position: 'absolute', left: TARGETS.table.x, top: TARGETS.table.y, width: TARGETS.table.width}}
      >
        <Panel title="Réception de marchandise">
          <Table
            columns={[
              {label: '', width: 44},
              {label: 'Produits'},
              {label: 'Semaine de réception', width: 150},
              {label: 'N° ARC', width: 90},
            ]}
            rows={LINES.map((line, i) => ({
              cells: [<Checkbox key="c" checkedAt={events.checksAt[i]} />, line.product, line.week, line.arc],
            }))}
            rowHeight={56}
          />
          <div style={{display: 'flex', justifyContent: 'flex-end', gap: 10}}>
            <Button variant="outlined">Modifier semaine de réception</Button>
            <Button>Reçus</Button>
          </div>
        </Panel>
      </Part>
      <div
        style={{
          position: 'absolute',
          left: TARGETS.table.x + TARGETS.table.width + 24,
          top: TARGETS.table.y,
          right: PADDING,
          color: ERP.textMuted,
          fontSize: 13,
        }}
      >
        <Panel
          title="Programmer les poses"
          hint="Sélectionner les produits à commander pour la pose"
          style={{height: 420}}
        />
      </div>
    </ErpScreen>
  );
};
