import { pairInfo } from '../engine/helpers.js';

export default {
  name: 'Investigator',
  team: 'townsfolk',
  ability: 'On your first night, you learn 2 players, one of whom is a particular Minion.',
  firstNight: {
    order: 40,
    resolve: (ctx) => pairInfo(ctx, { team: 'minion' }),
  },
};
