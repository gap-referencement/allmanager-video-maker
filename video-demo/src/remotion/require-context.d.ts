/**
 * Typage de `require.context`, fourni par webpack (le bundler de Remotion) et utilisé
 * par `compositions.tsx` pour découvrir les vidéos. TypeScript ne le connaît pas seul.
 */
declare const require: {
  context(
    directory: string,
    useSubdirectories?: boolean,
    regExp?: RegExp
  ): {
    keys(): string[];
    (id: string): unknown;
  };
};
