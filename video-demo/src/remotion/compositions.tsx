import React from 'react';
import {Composition, Still} from 'remotion';
import type {SocialModule} from '../social';
import {SOCIAL_FORMATS, SOCIAL_FORMAT_KEYS} from '../social';
import type {VideoModule} from './video-contract';

/**
 * Déclare une `<Composition>` Remotion par vidéo trouvée dans `videos/<slug>/video.tsx`.
 *
 * Ce dossier est invisible pour git : on découvre donc les vidéos au bundling au lieu
 * de les lister ici. Créer une vidéo ne modifie aucun fichier versionné, et `git
 * status` reste propre. `require.context` est une fonctionnalité de webpack, le
 * bundler de Remotion.
 */
const videos = require.context('../../videos', true, /^\.\/[^/]+\/video\.tsx$/);
const socials = require.context('../../videos', true, /^\.\/[^/]+\/social\.tsx$/);

/** Le nom du dossier, rendu acceptable comme id de composition. */
const slugOf = (key: string) =>
  key
    .replace(/^\.\//, '')
    .replace(/\/(video|social)\.tsx$/, '')
    .replace(/[^a-zA-Z0-9-]/g, '-');

type Entry = {key: string; slug: string} & ({module: VideoModule} | {error: Error});

/**
 * Chargées une seule fois, ici, et pas pendant le rendu React : un `plan.ts` qui refuse
 * son montage (`assertTimeline`, `assertCursor`, `windowFor`) lève à l'import, et React
 * réessaie le rendu — webpack lui rend alors le module à moitié initialisé, et l'erreur
 * visible devient « Cannot access 'config' before initialization » au lieu de la vraie.
 *
 * Une vidéo refusée ne bloque que sa propre composition : elle reste dans la liste du
 * studio, et l'ouvrir (ou la rendre) affiche son vrai message. Les autres vidéos ne la
 * voient pas.
 */
const load = (key: string): Entry => {
  const slug = slugOf(key);
  try {
    return {key, slug, module: videos(key) as VideoModule};
  } catch (thrown) {
    const error = thrown instanceof Error ? thrown : new Error(String(thrown));
    console.error(`[video-demo] ${slug} refusée : ${error.message}`);
    return {key, slug, error};
  }
};

/** La composition d'une vidéo refusée : elle lève le vrai message dès qu'on la regarde. */
const refused = (slug: string, error: Error): React.FC => {
  const Refused: React.FC = () => {
    throw new Error(`${slug} : ${error.message}`, {cause: error});
  };
  return Refused;
};

const entries = videos.keys().map(load);

type SocialEntry = {key: string; slug: string} & ({module: SocialModule} | {error: Error});

/**
 * Les images de contexte de la vidéo (`videos/<slug>/social.tsx`), découvertes comme
 * elle, et refusées comme elle : une seule `<Still>` qui lève le vrai message plutôt
 * qu'un dossier d'images silencieusement vide.
 */
const loadSocial = (key: string): SocialEntry => {
  const slug = slugOf(key);
  try {
    return {key, slug, module: socials(key) as SocialModule};
  } catch (thrown) {
    const error = thrown instanceof Error ? thrown : new Error(String(thrown));
    console.error(`[video-demo] ${slug} : social.tsx refusé — ${error.message}`);
    return {key, slug, error};
  }
};

const socialEntries = socials.keys().map(loadSocial);

/** Les neuf `<Still>` d'une vidéo : trois propositions × trois formats. */
const stillsOf = (entry: SocialEntry) => {
  if ('error' in entry) {
    return [
      <Still
        key={entry.key}
        id={`${entry.slug}-social`}
        component={refused(`${entry.slug} (social.tsx)`, entry.error)}
        width={1200}
        height={630}
      />,
    ];
  }
  return entry.module.SOCIAL.flatMap((proposition) =>
    SOCIAL_FORMAT_KEYS.map((format) => (
      <Still
        key={`${entry.key}-${proposition.key}-${format}`}
        id={`${entry.slug}-social-${proposition.key}-${format}`}
        component={proposition.Image}
        width={SOCIAL_FORMATS[format].width}
        height={SOCIAL_FORMATS[format].height}
        defaultProps={{format, title: proposition.title, note: proposition.note}}
      />
    ))
  );
};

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
          id={config.id}
          component={Video}
          durationInFrames={Math.round(config.durationInSeconds * fps)}
          fps={fps}
          width={config.width ?? 1920}
          height={config.height ?? 1080}
        />
      );
    })}
    {socialEntries.flatMap(stillsOf)}
  </>
);
