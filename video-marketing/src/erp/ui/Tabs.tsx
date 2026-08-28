import type {CSSProperties} from 'react';
import React from 'react';
import {ERP} from '../theme';

/** La barre d'onglets d'une fiche : l'onglet actif en pilule `primary`, les autres en texte secondaire. */
export const Tabs: React.FC<{items: string[]; active: number; style?: CSSProperties; more?: boolean}> = ({
  items,
  active,
  style,
  more = false,
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      height: 44,
      padding: '0 8px',
      background: ERP.paper,
      border: `1px solid ${ERP.divider}`,
      borderRadius: 5,
      boxSizing: 'border-box',
      fontSize: 12.5,
      ...style,
    }}
  >
    {items.map((item, i) => (
      <div
        key={item}
        style={{
          padding: '7px 14px',
          borderRadius: 16,
          background: i === active ? ERP.primary : 'transparent',
          color: i === active ? ERP.onColor : ERP.textSecondary,
          fontWeight: i === active ? 700 : 600,
          whiteSpace: 'nowrap',
        }}
      >
        {item}
      </div>
    ))}
    {more ? <span style={{marginLeft: 'auto', color: ERP.textSecondary, fontSize: 16, paddingRight: 6}}>›</span> : null}
  </div>
);
