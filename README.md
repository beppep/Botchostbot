# Botc Host Bot

A Storyteller in everyone's pocket, for in-person social deduction games
(the "Blood on the Clocktower" style: good vs. evil, a Demon, Minions, night abilities, nominations and executions).

Everyone sits together and talks as usual. The phones do the Storyteller's job:

* **Secret characters** on each player's phone.
* **The night**: everyone looks at their own phone and *everyone taps something*, every night,
  so nobody can tell who has a real ability. Results are shown when everyone is done.
* **The automatic Storyteller**: night order, poison, drunkenness, protection, misregistration,
  deaths, and false info for drunk/poisoned players.
* **Evil bluffs**: evil players can tell the app which character they're claiming.
  When a drunk/poisoned player gets false info, the app backs up that bluff where it can.
* **The day**: nominations, voting (with ghost votes), executions, and public "claim" abilities
  that anyone can use — or fake.
* **Win conditions**, and the full grimoire revealed at the end.

## Characters

Characters are small files in [`characters/`](characters/). The ones included are **examples** —
make your own! See the guide: **[docs/CHARACTERS.md](docs/CHARACTERS.md)**.

Scripts (which characters are in a game) live in [`scripts/`](scripts/).

## Run it

Needs [Node.js](https://nodejs.org) 20+.

```sh
npm install
npm start          # http://localhost:3000
npm test
```

Everyone must reach the same server. On the same Wi-Fi, open `http://<your-computer's-IP>:3000` on each phone.

## Put it online (free)

[Render](https://render.com) works well and is free (the server sleeps when unused; the first load takes ~30 s):

1. Sign in to Render with GitHub.
2. **New → Blueprint**, pick this repository. It reads [`render.yaml`](render.yaml).
3. You get a URL like `https://botchostbot.onrender.com` — share it with your friends.

Games live in memory: if the server restarts, running games are lost.

## How a game goes

1. One person **creates a game** and gets a 4-letter code; the others **join** with it.
2. The host sorts the **seat order** (as you sit around the table) and picks the characters.
3. **Night 1**: everyone sees their character, then everyone answers a prompt, then everyone reads what they learnt.
4. **Day**: talk! Nominate and vote on the phones. The host ends the day.
5. Repeat until good or evil wins.

## Project layout

```
engine/       game rules (the Storyteller) — no character knowledge
  game.js     phases, night rounds, voting, deaths, wins
  context.js  the `ctx` API characters use
  helpers.js  ready-made info abilities with false-info + bluff support
characters/   one file per character
scripts/      character lists
server/       web + websocket server
public/       the phone app
test/         tests
```
