export default {
  name: 'Baron',
  team: 'minion',
  ability: 'There are +2 Outsiders in play.',
  modifyCounts(counts) {
    counts.outsider += 2;
    counts.townsfolk -= 2;
  },
};
