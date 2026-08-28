import type {CSSProperties} from 'react';
import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {ERP} from '../theme';

export type Column = {label: React.ReactNode; width?: number | string; align?: 'left' | 'center' | 'right'};

/**
 * Un tableau de l'ERP : l'en-tête en `primary` (texte blanc) ou clair, des lignes
 * qui peuvent entrer une à une (`rowsAt`), une ligne teintée (`tint`) pour un statut.
 */
export const Table: React.FC<{
  columns: Column[];
  rows: {cells: React.ReactNode[]; tint?: string; bold?: boolean}[];
  head?: 'primary' | 'light';
  rowHeight?: number;
  fontSize?: number;
  rowsAt?: number[];
  style?: CSSProperties;
}> = ({columns, rows, head = 'primary', rowHeight = 40, fontSize = 12.5, rowsAt, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const cell = (column: Column, i: number): CSSProperties => ({
    width: column.width,
    flex: column.width === undefined ? 1 : 'none',
    textAlign: column.align ?? 'left',
    padding: '0 12px',
    boxSizing: 'border-box',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    ...(i === 0 ? {paddingLeft: 14} : {}),
  });
  return (
    <div style={{width: '100%', fontSize, ...style}}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: rowHeight,
          background: head === 'primary' ? ERP.tableHead : ERP.raw,
          color: head === 'primary' ? ERP.tableHeadText : ERP.textSecondary,
          fontWeight: 700,
          borderRadius: head === 'primary' ? '4px 4px 0 0' : 0,
          borderBottom: head === 'light' ? `1px solid ${ERP.divider}` : undefined,
        }}
      >
        {columns.map((column, i) => (
          <div key={i} style={cell(column, i)}>
            {column.label}
          </div>
        ))}
      </div>
      {rows.map((row, r) => {
        const at = rowsAt?.[r];
        if (at !== undefined && t < at) {
          return null;
        }
        return (
          <div
            key={r}
            style={{
              ...(at === undefined ? {} : enterStyle({frame, fps, at, lift: 8})),
              display: 'flex',
              alignItems: 'center',
              minHeight: rowHeight,
              background: row.tint ?? ERP.paper,
              borderBottom: `1px solid ${ERP.divider}`,
              fontWeight: row.bold ? 700 : 500,
              color: ERP.text,
            }}
          >
            {row.cells.map((content, i) => (
              <div key={i} style={{...cell(columns[i] ?? {label: ''}, i), whiteSpace: 'normal', lineHeight: 1.3}}>
                {content}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};
