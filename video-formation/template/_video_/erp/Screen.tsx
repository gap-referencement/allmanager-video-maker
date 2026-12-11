import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../../src/animation';
import {ERP} from '../../../src/erp';
import '../../../src/erp/fonts';
import {ACTIVE_STEP, LINES, ORDER, STEPS, SUMMARY} from './data';
import type {ScreenEvents} from './events';
import {APP_BAR_HEIGHT, MAIN_PADDING, ROWS, SCREEN, SIDEBAR_WIDTH, TARGETS} from './layout';

/**
 * Un écran de l'ERP, reconstitué tel qu'il existe — à remplacer par la page de la
 * démo : même structure (barre, colonne, zone principale), mêmes mots que l'UI, les
 * couleurs de `ERP` (jamais un hexadécimal ici), et tout ce qui bouge est daté par
 * `events`.
 */
const AppBar: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: SCREEN.width,
      height: APP_BAR_HEIGHT,
      background: ERP.paper,
      borderBottom: `1px solid ${ERP.divider}`,
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '0 18px',
      fontSize: 14,
      color: ERP.text,
    }}
  >
    <span
      style={{
        width: 30,
        height: 30,
        border: `1px solid ${ERP.divider}`,
        borderRadius: 6,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 18,
      }}
    >
      ‹
    </span>
    <span style={{fontWeight: 800, fontSize: 16}}>Commande {ORDER.reference}</span>
    <span style={{color: ERP.textSecondary, fontWeight: 600}}>{ORDER.customer}</span>
    <span
      style={{
        background: ERP.statusBg,
        color: ERP.secondary,
        borderRadius: 14,
        padding: '5px 12px',
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      ● {ORDER.status}
    </span>
    <span style={{flex: 1}} />
    <span
      style={{border: `1px solid ${ERP.divider}`, borderRadius: 4, padding: '6px 12px', fontSize: 13, fontWeight: 600}}
    >
      Messagerie
    </span>
  </div>
);

const Sidebar: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: APP_BAR_HEIGHT,
      width: SIDEBAR_WIDTH,
      height: SCREEN.height - APP_BAR_HEIGHT,
      background: ERP.raw,
      borderRight: `1px solid ${ERP.divider}`,
      padding: '20px 0',
      fontSize: 13,
      color: ERP.text,
    }}
  >
    <div style={{padding: '0 18px 12px', fontSize: 11, fontWeight: 800, letterSpacing: 0.8, color: ERP.textSecondary}}>
      ÉTAPES
    </div>
    {STEPS.map((step, i) => (
      <div
        key={step}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          background: i === ACTIVE_STEP ? ERP.ai : 'transparent',
          borderLeft: `3px solid ${i === ACTIVE_STEP ? ERP.secondary : 'transparent'}`,
          fontWeight: i === ACTIVE_STEP ? 700 : 500,
        }}
      >
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: i < ACTIVE_STEP ? ERP.success : i === ACTIVE_STEP ? ERP.primary : ERP.stepInactive,
            color: ERP.onColor,
            fontSize: 11,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {i < ACTIVE_STEP ? '✓' : i + 1}
        </span>
        {step}
      </div>
    ))}
  </div>
);

export const Screen: React.FC<{events: ScreenEvents}> = ({events}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const pressed = t >= events.clickAt && t < events.clickAt + 0.35;
  const button = TARGETS.button;

  return (
    <div
      style={{
        position: 'relative',
        width: SCREEN.width,
        height: SCREEN.height,
        background: ERP.background,
        fontFamily: ERP.font,
        overflow: 'hidden',
        color: ERP.text,
      }}
    >
      <AppBar />
      <Sidebar />

      <div
        style={{
          position: 'absolute',
          left: SIDEBAR_WIDTH + MAIN_PADDING,
          top: ROWS.header,
          fontSize: 22,
          fontWeight: 800,
        }}
      >
        {STEPS[ACTIVE_STEP]}
      </div>
      <div
        style={{
          position: 'absolute',
          left: button.x,
          top: button.y,
          width: button.width,
          height: button.height,
          boxSizing: 'border-box',
          background: pressed ? ERP.primaryPressed : ERP.primary,
          color: ERP.onColor,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          fontSize: 14,
          fontWeight: 700,
          transform: pressed ? 'scale(0.97)' : 'none',
        }}
      >
        ✓ Valider le contrôle
      </div>

      <div
        style={{
          position: 'absolute',
          left: SIDEBAR_WIDTH + MAIN_PADDING,
          right: MAIN_PADDING,
          top: ROWS.card,
          height: ROWS.cardHeight,
          background: ERP.paper,
          border: `1px solid ${ERP.divider}`,
          borderRadius: 6,
          padding: '8px 0',
        }}
      >
        {LINES.map((line) => (
          <div
            key={line.name}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '14px 20px',
              borderBottom: `1px solid ${ERP.divider}`,
              fontSize: 14,
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                border: `1.5px solid ${ERP.divider}`,
                background: ERP.paper,
              }}
            />
            <span style={{flex: 1}}>
              <div style={{fontWeight: 600}}>{line.name}</div>
              <div style={{fontSize: 11, color: ERP.textSecondary}}>{line.detail}</div>
            </span>
            <span style={{fontWeight: 700}}>{line.price}</span>
          </div>
        ))}
      </div>

      {t >= events.summaryAt ? (
        <div
          style={{
            ...enterStyle({frame, fps, at: events.summaryAt, lift: 12}),
            position: 'absolute',
            left: TARGETS.summary.x,
            top: TARGETS.summary.y,
            width: TARGETS.summary.width,
            height: TARGETS.summary.height,
            boxSizing: 'border-box',
            background: ERP.paper,
            border: `1px solid ${ERP.divider}`,
            borderRadius: 6,
            overflow: 'hidden',
          }}
        >
          <div style={{background: ERP.elevation, padding: '10px 20px', fontSize: 14, fontWeight: 700}}>
            {SUMMARY.title}
          </div>
          {SUMMARY.lines.map((line, i) => (
            <div
              key={line}
              style={{
                ...enterStyle({frame, fps, at: events.summaryAt + 0.3 + i * 0.2, lift: 6}),
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 20px',
                fontSize: 13,
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: ERP.success,
                  color: ERP.onColor,
                  fontSize: 11,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ✓
              </span>
              {line}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};
