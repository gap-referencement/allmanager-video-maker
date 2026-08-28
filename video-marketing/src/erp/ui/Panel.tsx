import type {CSSProperties} from 'react';
import React from 'react';
import {ERP} from '../theme';

/** Une carte MUI (Paper) de l'ERP : blanche, bordée, rayon 5, avec un titre et une ligne d'aide. */
export const Panel: React.FC<{
  title?: React.ReactNode;
  hint?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  style?: CSSProperties;
  padding?: number;
}> = ({title, hint, actions, children, style, padding = 16}) => (
  <div
    style={{
      background: ERP.paper,
      border: `1px solid ${ERP.divider}`,
      borderRadius: 5,
      boxSizing: 'border-box',
      padding,
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      ...style,
    }}
  >
    {title || actions ? (
      <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12}}>
        <div>
          {title ? <div style={{fontSize: 15, fontWeight: 800}}>{title}</div> : null}
          {hint ? <div style={{fontSize: 11.5, color: ERP.textMuted, marginTop: 3}}>{hint}</div> : null}
        </div>
        {actions}
      </div>
    ) : null}
    {children}
  </div>
);

/** Le titre d'une page et sa ligne d'actions à droite. */
export const PageHeader: React.FC<{title: React.ReactNode; actions?: React.ReactNode; style?: CSSProperties}> = ({
  title,
  actions,
  style,
}) => (
  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...style}}>
    <div style={{fontSize: 22, fontWeight: 800}}>{title}</div>
    <div style={{display: 'flex', gap: 10}}>{actions}</div>
  </div>
);

/** Le fil d'Ariane : « Accueil › Devis ». */
export const Breadcrumb: React.FC<{items: React.ReactNode[]; style?: CSSProperties}> = ({items, style}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: ERP.textSecondary, ...style}}>
    {items.map((item, i) => (
      <React.Fragment key={i}>
        {i > 0 ? <span style={{color: ERP.textMuted}}>›</span> : null}
        <span
          style={{
            fontWeight: i === items.length - 1 ? 700 : 500,
            color: i === items.length - 1 ? ERP.text : ERP.textSecondary,
          }}
        >
          {item}
        </span>
      </React.Fragment>
    ))}
  </div>
);

/** Un champ de recherche MUI, vide, avec sa loupe. */
export const Search: React.FC<{placeholder?: string; width?: number | string; style?: CSSProperties}> = ({
  placeholder = 'Rechercher',
  width = 320,
  style,
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      width,
      height: 36,
      padding: '0 12px',
      boxSizing: 'border-box',
      border: `1px solid ${ERP.divider}`,
      borderRadius: 5,
      background: ERP.paper,
      color: ERP.textMuted,
      fontSize: 12.5,
      ...style,
    }}
  >
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ERP.textMuted}
      strokeWidth={2.2}
      strokeLinecap="round"
    >
      <circle cx={11} cy={11} r={7} />
      <path d="M20 20l-3.5-3.5" />
    </svg>
    {placeholder}
  </div>
);

/** Une pastille de statut : fond teinté, texte de la couleur. */
export const StatusChip: React.FC<{
  children: React.ReactNode;
  color?: string;
  background?: string;
  style?: CSSProperties;
}> = ({children, color = ERP.secondary, background = ERP.statusBg, style}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      background,
      color,
      borderRadius: 14,
      padding: '4px 10px',
      fontSize: 11.5,
      fontWeight: 700,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </span>
);

/** Un avatar rond à initiales. */
export const Avatar: React.FC<{initials: string; color?: string; size?: number}> = ({
  initials,
  color = ERP.secondary,
  size = 26,
}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: size,
      height: size,
      borderRadius: '50%',
      background: color,
      color: ERP.onColor,
      fontSize: size * 0.4,
      fontWeight: 800,
      flex: 'none',
    }}
  >
    {initials}
  </span>
);

/** Une carte de compteur : une icône dans un rond teinté, un nombre, un libellé. */
export const StatCard: React.FC<{
  icon: React.ReactNode;
  value: React.ReactNode;
  label: React.ReactNode;
  tint: string;
  tintFaint: string;
  style?: CSSProperties;
  size?: 'small' | 'large';
}> = ({icon, value, label, tint, tintFaint, style, size = 'small'}) => {
  const large = size === 'large';
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: large ? 14 : 8,
        padding: large ? '22px 26px' : '14px 18px',
        background: ERP.paper,
        border: `1px solid ${ERP.divider}`,
        borderRadius: 5,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <div
        style={{
          width: large ? 64 : 34,
          height: large ? 64 : 34,
          borderRadius: '50%',
          background: tintFaint,
          color: tint,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: large ? 30 : 16,
          fontWeight: 800,
        }}
      >
        {icon}
      </div>
      <div style={{fontSize: large ? 22 : 12.5, fontWeight: 600, color: ERP.text, whiteSpace: 'nowrap'}}>
        {value} {label}
      </div>
    </div>
  );
};
