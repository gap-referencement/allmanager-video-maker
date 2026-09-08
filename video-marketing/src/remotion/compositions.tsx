import React from 'react';
import {Composition, Still} from 'remotion';
import type {SocialModule} from '../social';
import {SOCIAL_FORMATS, SOCIAL_FORMAT_KEYS} from '../social';
import type {VideoModule} from './video-contract';

/**
 * Une `<Composition>` par vidéo trouvée dans `videos/<slug>/video.tsx`. Le dossier est
 * invisible pour git : on découvre les vidéos au bundling au lieu de les lister.
 *
 * Le squelette (`template/_video_`) est enregistré avec elles, sous l'id `squelette` :
 * un dépôt fraîchement cloné a donc toujours quelque chose à ouvrir dans le studio, et
 * ce que le squelette montre est ce qu'une vidéo neuve montrera.
 *
 * Ses images de contexte (`videos/<slug>/social.tsx`) sont découvertes de la même façon,
 * et donnent une `<Still>` par proposition et par format : `<slug>-social-a-linkedin`.
 * `npm run social` ne cherche pas plus loin que ce préfixe.
 */
const videos = require.context('../../videos', true, /^\.\/[^/]+\/video\.tsx$/);
const templates = require.context('../../template', true, /^\.\/[^/]+\/video\.tsx$/);
const socials = require.context('../../videos', true, /^\.\/[^/]+\/social\.tsx$/);
const socialTemplates = require.context('../../template', true, /^\.\/[^/]+\/social\.tsx$/);

/** Remotion n'accepte qu'un id en a-z, A-Z, 0-9 et tiret. */
const idOf = (raw: string) =>
  raw
    .replace(/^\.\//, '')
    .replace(/\/(video|social)\.tsx$/, '')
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

type SocialEntry = {key: string; slug: string} & ({module: SocialModule} | {error: Error});

const socialEntries: SocialEntry[] = [
  ...socialTemplates.keys().map((key) => load(`template${key}`, TEMPLATE_ID, () => socialTemplates(key))),
  ...socials.keys().map((key) => load(key, idOf(key), () => socials(key))),
] as SocialEntry[];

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
          id={entry.slug === TEMPLATE_ID ? TEMPLATE_ID : idOf(config.id)}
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
