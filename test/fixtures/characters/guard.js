// Test fixture (copy of an original example) — tests depend on it, don't change.
export default {
  name: 'Guard',
  team: 'townsfolk',
  ability: 'Each night except the first, choose a player (maybe yourself), but not the same as last night: they are safe from the Demon tonight.',
  otherNights: {
    order: 10, // before the Demon
    prompt: { type: 'choosePlayers', count: 1, allowSelf: true, allowDead: false, text: 'Choose a player to protect tonight (not the same as last night).' },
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
