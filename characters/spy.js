const ability = {
  order: 60,
  resolve(ctx) {
    const players = ctx.players().map((p) => {
      const character = ctx.characterName(ctx.trueCharacter(p));
      const believes = p.believes ? ` (thinks they are ${ctx.characterName(p.believes)})` : '';
      const statuses = p.statuses.map((status) => status.kind);
      const state = [p.alive ? 'alive' : 'dead', ...statuses].join(', ');
      return `${p.name}: ${character}${believes} (${state})`;
    });
    ctx.tell(`Grimoire: ${players.join('; ')}.`);
  },
};

export default {
  name: 'Spy',
  team: 'minion',
  ability: 'Each night, you see the Grimoire. You might register as good and as a Townsfolk or Outsider, even if dead.',
  firstNight: ability,
  otherNights: ability,
  registration(ctx) {
    if (ctx.impaired || !ctx.chance(0.5)) return;
    const character = ctx.pick([
      ...ctx.scriptCharacters('townsfolk'),
      ...ctx.scriptCharacters('outsider'),
    ]);
    if (character) return { character };
  },
};
