// Test fixture (copy of an original example) — tests depend on it, don't change.
import { pairInfo } from '../../../engine/helpers.js';

export default {
  name: 'Witness',
  team: 'townsfolk',
  ability: 'On your first night, you learn 2 players, one of whom is a particular character (any team).',
  firstNight: {
    order: 40,
    resolve: (ctx) => pairInfo(ctx, { team: null }),
  },
};
