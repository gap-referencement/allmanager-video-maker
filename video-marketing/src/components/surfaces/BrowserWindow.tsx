import React from 'react';
import {COLORS, DEVICE, SHADOW} from '../../brand';
import type {CameraKey, Rect, Size} from '../../montage';
import {Camera} from '../focus/Camera';

/** La hauteur de l'onglet au-dessus du corps de la fenêtre. */
export const TAB_HEIGHT = 44;

/**
 * La fenêtre de navigateur qui porte un écran de l'ERP : une carte blanche du site
 * (rayon 22, ombre portée), avec, en haut à gauche, un onglet aux trois pastilles —
 * la forme « dossier » de la vidéo de référence. `rect` est le **corps** de la
 * fenêtre, en pixels de composition : l'écran (`screen`, ses pixels) le remplit ;
 * l'onglet dépasse au-dessus. La caméra zoome DANS le corps (`zoom`).
 */
export const BrowserWindow: React.FC<{
  rect: Rect;
  screen: Size;
  zoom?: CameraKey[];
  tab?: boolean;
  children: React.ReactNode;
}> = ({rect, screen, zoom = [], tab = true, children}) => {
  const scale = rect.width / screen.width;
  return (
    <div
      style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y - TAB_HEIGHT,
        width: rect.width,
        height: rect.height + TAB_HEIGHT,
        filter: SHADOW.windowDrop,
      }}
    >
      {tab ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '46%',
            height: TAB_HEIGHT + 2,
            background: COLORS.card,
            borderRadius: '22px 22px 0 0',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '0 24px',
            boxSizing: 'border-box',
          }}
        >
          {[DEVICE.dotRed, DEVICE.dotYellow, DEVICE.dotGreen].map((dot) => (
            <span key={dot} style={{width: 13, height: 13, borderRadius: '50%', background: dot}} />
          ))}
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: TAB_HEIGHT,
          width: rect.width,
          height: rect.height,
          background: COLORS.card,
          borderRadius: tab ? '0 22px 22px 22px' : 22,
          overflow: 'hidden',
        }}
      >
        <Camera keys={zoom} viewport={{width: rect.width, height: rect.height}}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: screen.width,
              height: screen.height,
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
            }}
          >
            {children}
          </div>
        </Camera>
      </div>
    </div>
  );
};
