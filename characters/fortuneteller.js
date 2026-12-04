import { yesNoInfo } from '../engine/helpers.js';

const ability = {
  order: 50,
  prompt: {
    type: 'choosePlayers',
    count: 2,
    allowSelf: true,
    allowDead: false,
    text: 'Choose 2 players: learn whether either is the Demon.',
  },
  resolve(ctx, targetIds) {
    const demonSeen = targetIds.some((id) => ctx.registersAs(id, { team: 'demon' }));
    yesNoInfo(ctx, demonSeen, {
      yes: 'At least one of them is the Demon.',
      no: 'Neither of them is the Demon.',
    });
  },
};

export default {
  name: 'Fortune Teller',
  team: 'townsfolk',
  ability: 'Each night, choose 2 players: you learn if either is the Demon. One good player registers as the Demon to you.',
  firstNight: ability,
  otherNights: ability,
  onSetup(ctx) {
    const goodPlayers = ctx.players().filter((p) => ctx.alignmentOf(p) === 'good');
    const redHerring = ctx.pick(goodPlayers);
    if (redHerring) {
      ctx.globalData.fortuneTellerRedHerring ??= {};
      ctx.globalData.fortuneTellerRedHerring[ctx.me.id] = redHerring.id;
    }
  },
};
