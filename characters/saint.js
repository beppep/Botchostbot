export default {
  name: 'Saint',
  team: 'outsider',
  ability: 'If you are executed, your team loses.',
  onExecuted(ctx) {
    if (ctx.impaired) return;
    ctx.kill(ctx.me, { cause: 'execution' });
    ctx.endGame('evil', 'The Saint was executed.');
    return false;
  },
};
