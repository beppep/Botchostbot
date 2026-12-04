// Test fixture (copy of an original example) — tests depend on it, don't change.
export default {
  name: 'Outcast',
  team: 'outsider',
  ability: 'You have no ability. Abilities might see you as an evil Minion.',
  // How this player appears to other abilities. Return nothing for "the truth".
  registration(ctx) {
    if (ctx.chance(0.5)) {
      const minion = ctx.pick(ctx.scriptCharacters('minion'));
      if (minion) return { character: minion, alignment: 'evil' };
    }
  },
};
