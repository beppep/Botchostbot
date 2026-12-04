// EXAMPLE character — replace or delete freely.
export default {
  name: 'Guard',
  team: 'townsfolk',
  ability: 'Each night except the first, choose a player (not yourself), but not the same as last night: they are safe from the Demon tonight.',
  otherNights: {
    order: 10, // before the Demon
    prompt: { type: 'choosePlayers', count: 1, allowSelf: false, allowDead: false, text: 'Choose another player to protect tonight (not the same as last night).' },
    resolve(ctx, [targetId]) {
      if (ctx.data.lastProtected === targetId) {
        ctx.tell('You cannot protect the same player two nights in a row — nobody is protected.');
        ctx.data.lastProtected = null;
        return;
      }
      ctx.data.lastProtected = targetId;
      ctx.protect(targetId); // does nothing automatically if drunk/poisoned
    },
  },
};
