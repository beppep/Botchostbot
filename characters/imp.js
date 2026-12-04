// EXAMPLE character — replace or delete freely.
export default {
  name: 'Imp',
  team: 'demon',
  ability: 'Each night* choose a player: they die. If you kill yourself, a Minion becomes the Imp.',
  otherNights: {
    order: 20,
    prompt: { type: 'choosePlayers', count: 1, allowSelf: true, allowDead: false, text: 'Choose a player to kill.' },
    resolve(ctx, [targetId]) {
      ctx.kill(targetId, { cause: 'demon' });
    },
  },
  onDeath(ctx, { cause, by }) {
    if (cause === 'demon' && by === ctx.me.id) {
      if (ctx.impaired) return;
      const minions = ctx.alivePlayers().filter((p) => ctx.teamOf(p) === 'minion');
      const scarletWoman = ctx.alivePlayers().length >= 4
        ? minions.find((p) => ctx.trueCharacter(p) === 'scarletwoman')
        : null;
      const heir = scarletWoman ?? ctx.pick(minions);
      if (heir) ctx.changeCharacter(heir, ctx.characterId);
      return;
    }

    if (ctx.alivePlayers().length < 4) return;
    const scarletWoman = ctx.alivePlayers().find((p) => (
      ctx.trueCharacter(p) === 'scarletwoman' && !ctx.isImpaired(p)
    ));
    if (scarletWoman) ctx.changeCharacter(scarletWoman, ctx.characterId);
  },
};
