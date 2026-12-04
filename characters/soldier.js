export default {
  name: 'Soldier',
  team: 'townsfolk',
  ability: 'You are safe from the Demon.',
  preventDeath(ctx, { cause }) {
    return !ctx.impaired && cause === 'demon';
  },
};
