// Simple bot players. They run on the host's phone and act through the same
// game methods as humans. At night they answer and confirm. By day they say
// their character and what they learnt in the table talk (evil bots lie, using
// their bluff), nominate, and vote.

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
  if (game.phase === 'night' && game.teamOf(me) === 'demon') {
    // Don't waste kills: skip players who claim an unkillable character, and anyone who survived an attack.
    const claimed = claims(game);
    const survived = (me.data.botAttacks ?? []).filter((id) => game.player(id).alive);
    const tough = (p) => {
      const def = Object.values(game.defs).find((d) => d.name === claimed[p.id]);
      return !!def?.preventDeath || survived.includes(p.id);
    };
    const soft = options.filter((p) => !tough(p));
    if (soft.length >= n) options = soft;
  }
  const chosen = [...options].sort(() => rnd() - 0.5).slice(0, n).map((p) => p.id);
  if (game.phase === 'night' && game.teamOf(me) === 'demon') (me.data.botAttacks ??= []).push(...chosen);
  return chosen;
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
  return rnd() < (suspicious(game).has(nominee.id) ? 0.8 : 0.35);
}

// ---------- table talk ----------

const claimRe = /I'm the (.+?)\./;

/** Who claimed which character in the chat: playerId -> character name. */
function claims(game) {
  const out = {};
  for (const m of game.chat ?? []) {
    const c = m.text.match(claimRe);
    if (c) out[m.from] = c[1];
  }
  return out;
}

/** Players a good bot finds suspicious: two people claiming the same character. */
function suspicious(game) {
  const byName = {};
  for (const [id, name] of Object.entries(claims(game))) (byName[name] ??= []).push(id);
  return new Set(Object.values(byName).filter((ids) => ids.length > 1).flat());
}

/** What the bluffed character would have learnt last night — false, like a drunk's info. */
function fakeInfo(game, me, characterId, rnd) {
  const def = game.def(characterId);
  const ab = game.dayNumber === 1 ? def.firstNight : def.otherNights;
  if (!ab?.resolve) return [];
  const tells = [];
  const noop = () => {};
  // A sandboxed ctx: impaired (so info is false and effects do nothing), and nothing leaks into the game.
  const ctx = game.context(me, { characterId, fake: true });
  Object.assign(ctx, { tell: (t) => tells.push(t), announce: noop, ask: noop, changeCharacter: noop, setAlignment: noop, makeBelieve: noop, endGame: noop, markUsed: noop, removeStatus: noop });
  const store = ((me.data.botFakeData ??= {})[characterId] ??= {});
  Object.defineProperty(ctx, 'data', { value: store });
  Object.defineProperty(ctx, 'globalData', { value: {} });
  try {
    const prompt = typeof ab.prompt === 'function' ? ab.prompt(ctx) : ab.prompt;
    ab.resolve(ctx, prompt ? answerFor(game, me, prompt, rnd) : null);
  } catch {
    return [];
  }
  return tells;
}

/** The bot's message for today, or null if it has nothing to say. */
function talk(game, me, firstTime, rnd) {
  let characterId;
  let info;
  if (me.alignment === 'evil') {
    characterId = game.bluffs[me.id]?.character;
    if (!characterId) return null;
    info = fakeInfo(game, me, characterId, rnd);
  } else {
    characterId = game.shownCharacter(me); // a drunk bot believes its fake character
    info = me.inbox.filter((m) => m.when === `Night ${game.dayNumber}` && !m.text.startsWith('⚠️')).map((m) => m.text);
  }
  const name = game.def(characterId).name;
  const learnt = info.length ? `${game.dayNumber === 1 ? 'I learnt' : 'Last night I learnt'}: ${info.join(' ')}` : '';
  if (firstTime) return `I'm the ${name}.${learnt ? ` ${learnt}` : ''}`;
  return learnt || null;
}

function pickNominee(game, me, rnd) {
  const d = game.day;
  const options = game.alive().filter((p) => p.id !== me.id && !d.nominees.includes(p.id));
  if (me.alignment === 'evil') {
    const good = options.filter((p) => p.alignment === 'good');
    return pick(good.length ? good : options, rnd);
  }
  const sus = suspicious(game);
  const claimed = claims(game);
  const shady = options.filter((p) => sus.has(p.id));
  const silent = options.filter((p) => !claimed[p.id]);
  return pick(shady.length ? shady : rnd() < 0.5 && silent.length ? silent : options, rnd);
}

/**
 * Let the bots do whatever they are waiting to do.
 * Returns { acted, wakeIn }: wakeIn = ms until a bot wants to act again although nothing changed.
 */
export function botStep(game, botIds, rnd = Math.random, now = Date.now()) {
  let acted = false;
  const act = (fn) => {
    try { fn(); acted = true; } catch (e) { console.warn('bot:', e.message); }
  };
  const bots = botIds.map((id) => game.players.find((p) => p.id === id)).filter(Boolean);
  const mem = (game.data.bots ??= { spoke: {}, nominations: {}, nextNominationAt: 0 });

  for (const me of bots) {
    if (game.winner) break;
    const id = me.id;
    if (game.phase === 'night') {
      const n = game.night;
      if (['reveal', 'results'].includes(n.stage) && !n.acks[id]) act(() => game.ack(id));
      else if (n.stage === 'choices' && n.prompts[id] && n.answers[id] === undefined) act(() => game.answer(id, answerFor(game, me, n.prompts[id], rnd)));
    } else if (game.phase === 'day') {
      if (me.alignment === 'evil' && !game.bluffs[id]) {
        const taken = Object.values(game.bluffs).map((b) => b.character);
        const good = game.script.filter((c) => ['townsfolk', 'outsider'].includes(game.def(c).team));
        let options = (game.demonBluffs.length ? game.demonBluffs : good).filter((c) => !taken.includes(c));
        if (!options.length) options = good.filter((c) => !taken.includes(c));
        if (options.length) act(() => game.setBluff(id, pick(options, rnd), true));
      }
      const v = game.day?.vote;
      if (v && v.votes[id] === undefined && game.canSubmitVote(me)) {
        act(() => game.vote(id, wantsToVote(game, me, game.player(v.nominee), rnd)));
      }
    }
  }
  if (acted || game.phase !== 'day' || game.winner) return { acted, wakeIn: null };

  const d = game.day;
  if (d.vote) return { acted: false, wakeIn: null };

  // Talk: one bot at a time, so it reads like a conversation.
  const key = `day${game.dayNumber}`;
  const spoke = (mem.spoke[key] ??= []);
  const speaker = bots.find((b) => b.alive && !spoke.includes(b.id));
  if (speaker) {
    spoke.push(speaker.id);
    const firstTime = !Object.entries(mem.spoke).some(([k, ids]) => k !== key && ids.includes(speaker.id));
    const text = talk(game, speaker, firstTime, rnd);
    if (text) game.say(speaker.id, text);
    mem.nextNominationAt = now + 8000; // give humans time to talk before nominating
    return { acted: true, wakeIn: null };
  }

  // Nominate: a couple of times a day, with pauses in between.
  const done = mem.nominations[key] ?? 0;
  const limit = (mem.limit ??= {})[key] ??= 1 + Math.floor(rnd() * 2);
  const nominator = bots.find((b) => b.alive && !d.nominators.includes(b.id));
  if (done >= limit || !nominator) return { acted: false, wakeIn: null };
  if (now < mem.nextNominationAt) return { acted: false, wakeIn: mem.nextNominationAt - now + 50 };
  const target = pickNominee(game, nominator, rnd);
  if (!target) return { acted: false, wakeIn: null };
  mem.nominations[key] = done + 1;
  mem.nextNominationAt = now + 12000;
  act(() => {
    game.nominate(nominator.id, target.id); // throws (and says nothing) if not allowed
    game.say(nominator.id, pick([`I nominate ${target.name}.`, `${target.name}, I don't trust you. Nominating.`, `Let's hear from ${target.name} — I nominate them.`], rnd));
  });
  return { acted: true, wakeIn: null };
}
