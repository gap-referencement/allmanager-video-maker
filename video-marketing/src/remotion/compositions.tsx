import React from 'react';
import {Composition} from 'remotion';
import type {VideoModule} from './video-contract';

/**
 * Une `<Composition>` par vidéo trouvée dans `videos/<slug>/video.tsx`. Le dossier est
 * invisible pour git : on découvre les vidéos au bundling au lieu de les lister.
 *
 * Le squelette (`template/_video_`) est enregistré avec elles, sous l'id `squelette` :
 * un dépôt fraîchement cloné a donc toujours quelque chose à ouvrir dans le studio, et
 * ce que le squelette montre est ce qu'une vidéo neuve montrera.
 */
const videos = require.context('../../videos', true, /^\.\/[^/]+\/video\.tsx$/);
const templates = require.context('../../template', true, /^\.\/[^/]+\/video\.tsx$/);

/** Remotion n'accepte qu'un id en a-z, A-Z, 0-9 et tiret. */
const idOf = (raw: string) =>
  raw
    .replace(/^\.\//, '')
    .replace(/\/video\.tsx$/, '')
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'sans-nom';

const TEMPLATE_ID = 'squelette';

type Entry = {key: string; slug: string} & ({module: VideoModule} | {error: Error});

/**
 * Chargées une seule fois, hors du rendu React : un `plan.ts` refusé par le lint lève
 * à l'import avec son vrai message, dans sa seule composition — les autres vidéos ne
 * la voient pas.
 */
const load = (key: string, slug: string, read: () => unknown): Entry => {
  try {
    return {key, slug, module: read() as VideoModule};
  } catch (thrown) {
    const error = thrown instanceof Error ? thrown : new Error(String(thrown));
    console.error(`[video-marketing] ${slug} refusée : ${error.message}`);
    return {key, slug, error};
  }
};

const refused = (slug: string, error: Error): React.FC => {
  const Refused: React.FC = () => {
    throw new Error(`${slug} : ${error.message}`, {cause: error});
  };
  return Refused;
};

const entries = [
  ...templates.keys().map((key) => load(`template${key}`, TEMPLATE_ID, () => templates(key))),
  ...videos.keys().map((key) => load(key, idOf(key), () => videos(key))),
];

export const Compositions: React.FC = () => (
  <>
    {entries.map((entry) => {
      if ('error' in entry) {
        return (
          <Composition
            key={entry.key}
            id={entry.slug}
            component={refused(entry.slug, entry.error)}
            durationInFrames={30}
            fps={30}
            width={1920}
            height={1080}
          />
        );
      }
      const {config, Video} = entry.module;
      const fps = config.fps ?? 30;
      return (
        <Composition
          key={entry.key}
          id={entry.slug === TEMPLATE_ID ? TEMPLATE_ID : idOf(config.id)}
          component={Video}
          durationInFrames={Math.round(config.durationInSeconds * fps)}
          fps={fps}
          width={config.width ?? 1920}
          height={config.height ?? 1080}
        />
      );
    })}
  </>
);
