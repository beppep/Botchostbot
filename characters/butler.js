const ability = {
  order: 40,
  prompt: {
    type: 'choosePlayers',
    count: 1,
    allowSelf: false,
    allowDead: false,
    text: 'Choose a player to be your Master.',
  },
  resolve(ctx, [masterId]) {
    if (!ctx.impaired) ctx.data.butlerMaster = masterId;
  },
};

export default {
  name: 'Butler',
  team: 'outsider',
  ability: 'Each night, choose a player (not yourself): you may only vote if they vote.',
  firstNight: ability,
  otherNights: ability,
};
