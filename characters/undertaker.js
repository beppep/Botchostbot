import { characterInfo } from '../engine/helpers.js';

export default {
  name: 'Undertaker',
  team: 'townsfolk',
  ability: 'Each night except the first, you learn which character died by execution today.',
  otherNights: {
    order: 50,
    condition: (ctx) => !!ctx.globalData.lastExecutedId,
    resolve(ctx) {
      characterInfo(ctx, ctx.globalData.lastExecutedId);
    },
  },
};
