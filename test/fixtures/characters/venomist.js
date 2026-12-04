// Test fixture (copy of an original example) — tests depend on it, don't change.
const ability = {
  order: 5, // very early, so the poison affects everyone acting after
  prompt: { type: 'choosePlayers', count: 1, allowSelf: true, allowDead: false, text: 'Choose a player to poison.' },
  resolve(ctx, [targetId]) {
    ctx.poison(targetId); // lasts tonight + tomorrow; ends if you die
  },
};

export default {
  name: 'Venomist',
  team: 'minion',
  ability: 'Each night, choose a player: they are poisoned tonight and tomorrow day.',
  firstNight: ability,
  otherNights: ability,
};
