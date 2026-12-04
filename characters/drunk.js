export default {
  name: 'Drunk',
  team: 'outsider',
  ability: 'You do not know you are the Drunk. You think you are a Townsfolk character, but you are not.',
  onSetup(ctx) {
    const options = ctx.scriptCharacters('townsfolk').filter((id) => !ctx.isInPlay(id));
    const believedCharacter = ctx.pick(options);
    if (believedCharacter) ctx.makeBelieve(ctx.me, believedCharacter);
  },
};
