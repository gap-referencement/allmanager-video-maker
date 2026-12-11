import React from 'react';
import {Html5Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import type {Spoken} from '../../montage';

/**
 * La voix off : une `<Sequence>` par phrase, posée à l'instant que le plan lui donne.
 * Chaque phrase est un fichier à elle (`public/<slug>/voice/`), déjà mise au niveau par
 * `cli voice` — c'est ce qui permet d'en refaire une seule sans retoucher les autres.
 *
 * Une phrase encore estimée n'a pas de fichier : elle occupe sa place dans le montage
 * et dans les sous-titres, et reste muette. Le rendu final la refuse.
 */
export const Voice: React.FC<{track: Spoken[]}> = ({track}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      {track.map((line) =>
        line.file ? (
          <Sequence
            key={line.id}
            name={`🎙 ${line.id}`}
            from={Math.round(line.at * fps)}
            durationInFrames={Math.ceil(line.duration * fps) + 2}
            layout="none"
          >
            <Html5Audio src={staticFile(line.file)} />
          </Sequence>
        ) : null
      )}
    </>
  );
};
