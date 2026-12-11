import {registerRoot} from 'remotion';
import {Compositions} from './compositions';

/**
 * Point d'entrée Remotion (déclaré dans `remotion.config.ts`, à la racine). Il ne fait qu'une
 * chose : enregistrer la liste des compositions.
 */
registerRoot(Compositions);
