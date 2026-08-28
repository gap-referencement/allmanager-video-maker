import type {CSSProperties} from 'react';
import React, {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, SHADOW} from '../brand';
import type {FocusCue, FocusMode} from '../montage/focus';
import {focusStates} from '../montage/focus';

/**
 * Mettre en avant seulement des composants choisis. Un écran reconstitué enveloppe
 * chaque bloc qu'on pourra montrer seul dans un `<Part id>` ; le chapitre pose un
 * `<Focused cues>` autour de l'écran avec ses `FocusCue` (absolus). Quand une cue est
 * active, tout ce qui n'est pas dans `only` s'estompe (par opacité seulement : un
 * `filter: blur()` composité par le GPU rend les trames voisines non déterministes sur
 * un long rendu — le texte mis en avant « clignote ») ; ce qui y est reçoit un liseré
 * bleu d'action et, en mode `lift`, se soulève de la page.
 *
 * Hors de toute cue, `<Part>` est un simple `div` : l'écran se lit tel quel.
 */
type ActiveFocus = {only: string[]; mode: FocusMode; strength: number};

const FocusContext = createContext<ActiveFocus[]>([]);

export const Focused: React.FC<{cues: FocusCue[]; children: React.ReactNode}> = ({cues, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const active = focusStates(cues, frame / fps).map(({cue, strength}) => ({
    only: cue.only,
    mode: cue.mode ?? 'dim',
    strength,
  }));
  return <FocusContext.Provider value={active}>{children}</FocusContext.Provider>;
};

export const useFocus = () => useContext(FocusContext);

/**
 * Ce qu'un bloc reçoit des mises en avant actives : `dim`, la force du voile sur la
 * page (la plus forte des cues) ; `keep`, la force avec laquelle ce bloc est gardé net
 * (la plus forte des cues qui le nomment) ; `lift`, celle avec laquelle il se soulève.
 * Un bloc lâché par une cue pendant qu'une autre monte s'estompe en fondu, sans que la
 * page se ré-éclaire entre les deux.
 */
const partState = (active: ActiveFocus[], id: string) => {
  const dim = Math.max(0, ...active.map((a) => a.strength));
  const kept = active.filter((a) => a.only.includes(id));
  const keep = Math.max(0, ...kept.map((a) => a.strength));
  const lift = Math.max(0, ...kept.filter((a) => a.mode === 'lift').map((a) => a.strength));
  return {dim, keep, lift, fade: Math.max(0, dim - keep)};
};

export const Part: React.FC<{id: string; children: React.ReactNode; style?: CSSProperties; radius?: number}> = ({
  id,
  children,
  style,
  radius = 6,
}) => {
  const active = useFocus();
  if (active.length === 0) {
    return <div style={style}>{children}</div>;
  }
  const {keep, lift, fade} = partState(active, id);
  if (keep <= 0) {
    return <div style={{...style, opacity: 1 - 0.72 * fade}}>{children}</div>;
  }
  return (
    <div
      style={{
        ...style,
        position: style?.position ?? 'relative',
        zIndex: 2,
        borderRadius: radius,
        outline: `${3 * keep}px solid ${COLORS.action}`,
        outlineOffset: 6,
        opacity: 1 - 0.72 * fade,
        transform: lift > 0 ? `scale(${1 + 0.04 * lift})` : style?.transform,
        boxShadow: lift > 0 ? SHADOW.float : style?.boxShadow,
        background: lift > 0 ? COLORS.card : style?.background,
      }}
    >
      {children}
    </div>
  );
};
