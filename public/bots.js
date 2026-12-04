// Simple bot players. They run on the host's phone and act through the same
// game methods as humans. They answer night prompts, confirm results, vote,
// and evil bots register a bluff. They don't nominate (humans drive the day).

export const BOT_NAMES = ['Alva', 'Bosse', 'Cissi', 'Dante', 'Edith', 'Frans', 'Greta', 'Hugo', 'Ines', 'Julius', 'Klara', 'Love', 'Maja', 'Nils', 'Olga'];

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

function choosePlayers(game, me, prompt, rnd) {
  const n = prompt.count ?? 1;
  let options = game.players.filter((p) => (prompt.allowSelf || p.id !== me.id) && (prompt.allowDead || p.alive));
  // Prefer other players; evil bots prefer targeting good players.
  const others = options.filter((p) => p.id !== me.id);
  if (others.length >= n) options = others;
  if (me.alignment === 'evil') {
    const good = options.filter((p) => p.alignment === 'good');
    if (good.length >= n) options = good;
  }
  const shuffled = [...options].sort(() => rnd() - 0.5);
  return shuffled.slice(0, n).map((p) => p.id);
}

function answerFor(game, me, prompt, rnd) {
  switch (prompt.type) {
    case 'choosePlayers': return choosePlayers(game, me, prompt, rnd);
    case 'chooseCharacter': return pick(prompt.options ?? game.script, rnd);
    case 'chooseOption': return pick(prompt.options, rnd);
    case 'yesNo': return rnd() < 0.5;
    default: return true;
  }
}

function wantsToVote(game, me, nominee, rnd) {
  if (!me.alive) return rnd() < 0.2; // save the ghost vote, mostly
  if (me.alignment === 'evil') return nominee.alignment !== 'evil' && rnd() < 0.7;
  return rnd() < 0.45;
}

/** Let every bot do whatever it is waiting to do. Returns true if anything happened. */
export function botStep(game, botIds, rnd = Math.random) {
  let acted = false;
  const act = (fn) => {
    try { fn(); acted = true; } catch (e) { console.warn('bot:', e.message); }
  };
  for (const id of botIds) {
    if (game.winner) break;
    const me = game.players.find((p) => p.id === id);
    if (!me) continue;
    if (game.phase === 'night') {
      const n = game.night;
      if (['reveal', 'results'].includes(n.stage) && !n.acks[id]) act(() => game.ack(id));
      else if (n.stage === 'choices' && n.prompts[id] && n.answers[id] === undefined) act(() => game.answer(id, answerFor(game, me, n.prompts[id], rnd)));
    } else if (game.phase === 'day') {
      if (me.alignment === 'evil' && !game.bluffs[id]) {
        const good = game.script.filter((c) => ['townsfolk', 'outsider'].includes(game.def(c).team));
        const options = game.demonBluffs.length ? game.demonBluffs : good;
        if (options.length) act(() => game.setBluff(id, pick(options, rnd), true));
      }
      const v = game.day?.vote;
      if (v && v.votes[id] === undefined && game.canSubmitVote(me)) {
        act(() => game.vote(id, wantsToVote(game, me, game.player(v.nominee), rnd)));
      }
    }
  }
  return acted;
}
