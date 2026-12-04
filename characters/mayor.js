export default {
  name: 'Mayor',
  team: 'townsfolk',
  ability: 'If you are alive when there are 3 players left and no execution occurs today, good wins.',
  checkWin(ctx) {
    if (!ctx.impaired && ctx.me.alive && ctx.alivePlayers().length === 3 && ctx.dayEndedWithoutExecution) {
      return { winner: 'good', reason: 'The Mayor survived with three players and nobody was executed.' };
    }
  },
};
