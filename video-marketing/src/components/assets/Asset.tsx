import type {CSSProperties} from 'react';
import React from 'react';
import {Img, OffthreadVideo, getStaticFiles, staticFile, useVideoConfig} from 'remotion';
import type {AssetSpec} from '../../assets/manifest';
import {COLORS, SANS} from '../../brand';
import {Icon} from '../icons/Icon';

/**
 * Un média venu d'ailleurs que de l'ERP, déclaré dans le manifeste d'assets de la
 * vidéo. S'il est dans `public/`, il s'affiche ; sinon, un emplacement lavande
 * bordé de pointillés dit ce qu'on attend — la vidéo se construit sans lui, et
 * `npm run assets -- <slug>` liste ce qui manque.
 */
export const hasAsset = (spec: AssetSpec) => getStaticFiles().some((file) => file.name === spec.file);

export const Asset: React.FC<{
  spec: AssetSpec;
  width?: number | string;
  height?: number | string;
  fit?: 'contain' | 'cover';
  style?: CSSProperties;
  /** Pour une vidéo : la seconde du fichier à laquelle commencer. */
  startFrom?: number;
  label?: string;
}> = ({spec, width = '100%', height = '100%', fit = 'contain', style, startFrom = 0, label}) => {
  const {fps} = useVideoConfig();
  const present = hasAsset(spec);
  if (!present) {
    return (
      <div
        style={{
          width,
          height,
          boxSizing: 'border-box',
          borderRadius: 16,
          border: `2px dashed ${COLORS.blueLight}`,
          background: `${COLORS.lavender}99`,
          color: COLORS.navy,
          fontFamily: SANS,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: 12,
          textAlign: 'center',
          fontSize: 16,
          fontWeight: 600,
          overflow: 'hidden',
          ...style,
        }}
      >
        <Icon name={spec.kind === 'video' ? 'video' : 'image'} size={28} color={COLORS.action} />
        <span>{label ?? spec.file.split('/').pop()}</span>
        <span style={{fontSize: 12, fontWeight: 500, color: COLORS.text}}>{spec.note}</span>
      </div>
    );
  }
  if (spec.kind === 'video') {
    return (
      <OffthreadVideo
        src={staticFile(spec.file)}
        muted
        startFrom={Math.round(startFrom * fps)}
        style={{width, height, objectFit: fit, display: 'block', ...style}}
      />
    );
  }
  return <Img src={staticFile(spec.file)} style={{width, height, objectFit: fit, display: 'block', ...style}} />;
};
