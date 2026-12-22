import { meta } from './princess-path/meta.js';

export const games = [
  { ...meta, load: () => import('./princess-path/game.js') },
];
