/** Typage de `require.context`, fourni par webpack (le bundler de Remotion), utilisé par `compositions.tsx`. */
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
