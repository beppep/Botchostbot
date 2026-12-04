const ability = {
  order: 5,
  prompt: {
    type: 'choosePlayers',
    count: 1,
    allowSelf: true,
    allowDead: false,
    text: 'Choose a player to poison.',
  },
  resolve(ctx, [targetId]) {
    ctx.poison(targetId);
  },
};

export default {
  name: 'Poisoner',
  team: 'minion',
  ability: 'Each night, choose a player: they are poisoned tonight and tomorrow day.',
  firstNight: ability,
  otherNights: ability,
};
