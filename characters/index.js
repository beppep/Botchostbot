// Loads every character file in this folder. You never need to edit this file:
// just add a new file like `my-character.js` and it appears in the app.
import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const TEAMS = ['townsfolk', 'outsider', 'minion', 'demon'];
const dir = path.dirname(fileURLToPath(import.meta.url));

export async function loadCharacters(folder = dir) {
  const files = (await readdir(folder)).filter((f) => f.endsWith('.js') && f !== 'index.js' && !f.startsWith('_')).sort();
  const characters = {};
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(folder, file)).href);
    const list = Array.isArray(mod.default) ? mod.default : [mod.default];
    for (const def of list) {
      if (!def) continue;
      def.id ??= path.basename(file, '.js');
      if (!def.name) throw new Error(`${file}: character needs a name`);
      if (!TEAMS.includes(def.team)) throw new Error(`${file}: team must be one of ${TEAMS.join(', ')}`);
      if (characters[def.id]) throw new Error(`${file}: duplicate character id "${def.id}"`);
      characters[def.id] = def;
    }
  }
  return characters;
}
