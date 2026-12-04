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
      if (botStep(g, ids, rnd, i * 60000).acted) continue; // pretend a minute passes each step
      if (g.phase === 'day') {
        // Act as a human: nominate someone once a day, then end the day.
        const alive = g.alive();
        const nominator = alive.find((p) => !g.day.nominators.includes(p.id));
        const nominee = alive.find((p) => !g.day.nominees.includes(p.id));
        if (g.day.vote) g.closeVote();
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

test('bots claim their character in the chat, evil bots claim their bluff, and bots nominate', () => {
  let seed = 4242;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const players = Array.from({ length: 6 }, (_, i) => ({ id: `b${i}`, name: `Bot${i}` }));
  const g = new Game({ players, characters, rng: rnd });
  g.start();
  const ids = players.map((p) => p.id);
  let t = 0;
  while (g.phase !== 'day' && t < 100) botStep(g, ids, rnd, (t += 1) * 60000);
  for (let i = 0; i < 40 && !g.day.nominators.length; i++) botStep(g, ids, rnd, (t += 1) * 60000);
  const alive = g.alive();
  for (const p of alive) {
    const line = g.chat.find((m) => m.from === p.id && m.text.startsWith("I'm the "));
    assert.ok(line, `${p.name} claimed`);
    const claimed = line.text.match(/I'm the (.+?)\./)[1];
    if (p.alignment === 'evil') assert.equal(claimed, g.def(g.bluffs[p.id].character).name, 'evil claims bluff');
    else assert.equal(claimed, g.def(g.shownCharacter(p)).name, 'good claims (believed) character');
    if (p.alignment === 'evil') assert.notEqual(g.def(g.bluffs[p.id].character).team, 'demon');
  }
  assert.ok(g.day.nominators.length >= 1, 'a bot nominated');
});
