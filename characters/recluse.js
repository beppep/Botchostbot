export default {
  name: 'Recluse',
  team: 'outsider',
  ability: 'You might register as evil and as a Minion or Demon, even if dead.',
  registration(ctx) {
    if (ctx.impaired || !ctx.chance(0.5)) return;
    const options = [
      ...ctx.scriptCharacters('minion'),
      ...ctx.scriptCharacters('demon'),
    ];
    const character = ctx.pick(options);
    if (character) return { character };
  },
};
