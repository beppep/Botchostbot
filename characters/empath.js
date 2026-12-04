import { numberInfo } from '../engine/helpers.js';

const ability = {
  order: 50,
  resolve(ctx) {
    const evilNeighbours = ctx.neighbours().filter((p) => (
      ctx.registersAs(p, { alignment: 'evil' })
    )).length;
    numberInfo(ctx, evilNeighbours, {
      min: 0,
      max: 2,
      format: (count) => `${count} of your living neighbours are evil.`,
    });
  },
};

export default {
  name: 'Empath',
  team: 'townsfolk',
  ability: 'Each night, you learn how many of your living neighbours are evil.',
  firstNight: ability,
  otherNights: ability,
};
