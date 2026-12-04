// Test fixture (copy of an original example) — tests depend on it, don't change.
import { yesNoInfo } from '../../../engine/helpers.js';

const ability = {
  order: 45,
  prompt: { type: 'choosePlayers', count: 1, allowSelf: false, allowDead: false, text: 'Choose a player: learn whether they are a Minion.' },
  resolve(ctx, [targetId]) {
    const target = ctx.player(targetId);
    yesNoInfo(ctx, ctx.registersAs(target, { team: 'minion' }), {
      yes: `${target.name} is a Minion.`,
      no: `${target.name} is not a Minion.`,
    });
  },
};

export default {
  name: 'Lookout',
  team: 'townsfolk',
  ability: 'Each night, choose a player: you learn whether they are a Minion.',
  firstNight: ability,
  otherNights: ability,
};
