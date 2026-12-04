export default {
  name: 'Virgin',
  team: 'townsfolk',
  ability: 'The first time you are nominated, if the nominator is a Townsfolk, they are executed immediately.',
  onNominated(ctx, { nominator }) {
    if (ctx.data.nominated) return;
    ctx.data.nominated = true;
    if (ctx.impaired || !ctx.registersAs(nominator, { team: 'townsfolk' })) return;
    ctx.announce(`${nominator.name} is executed!`);
    ctx.kill(nominator, { cause: 'execution' });
    return false;
  },
};
