// Test fixture (copy of an original example) — tests depend on it, don't change.
export default {
  name: 'Shade',
  team: 'demon',
  ability: 'Each night except the first, choose a player: they die.',
  otherNights: {
    order: 20,
    prompt: { type: 'choosePlayers', count: 1, allowSelf: true, allowDead: true, text: 'Choose a player to kill.' },
    resolve(ctx, [targetId]) {
      ctx.kill(targetId, { cause: 'demon' }); // 'demon' kills are blocked by protect()
    },
  },
};
