import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../engine/game.js';
import { loadCharacters } from '../tools/load-characters.js';
import { fileURLToPath } from 'node:url';

// Tests use their own copies of the example characters, so editing characters/ never breaks them.
const FIXTURES = fileURLToPath(new URL('./fixtures/characters', import.meta.url));
import { botStep } from '../public/bots.js';

const characters = await loadCharacters(FIXTURES);

test('bots can play whole games to the end', () => {
  for (let n = 5; n <= 8; n++) {
    let seed = n * 99;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const players = Array.from({ length: n }, (_, i) => ({ id: `b${i}`, name: `Bot${i}` }));
    const g = new Game({ players, characters, rng: rnd });
    g.start();
    const ids = players.map((p) => p.id);
    for (let i = 0; i < 500 && !g.winner; i++) {
      if (botStep(g, ids, rnd)) continue;
      if (g.phase === 'day') {
        // Act as a human: nominate someone once a day, then end the day.
        const alive = g.alive();
        const nominator = alive.find((p) => !g.day.nominators.includes(p.id));
        const nominee = alive.find((p) => !g.day.nominees.includes(p.id));
        if (!g.day.vote && g.day.nominators.length === 0 && nominator && nominee) g.nominate(nominator.id, nominee.id);
        else g.endDay();
      }
    }
    assert.ok(g.winner, `game with ${n} bots finished`);
  }
});

test('every file in characters/ loads', async () => {
  const real = await loadCharacters();
  assert.ok(Object.keys(real).length > 0);
});
