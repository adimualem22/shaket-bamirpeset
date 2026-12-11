// רישום 10 המיני-משחקים — בדיוק אלה, בלי תוספות
import reverse from './reverse.js';
import story from './story.js';
import clock from './clock.js';
import forehead from './forehead.js';
import taboo from './taboo.js';
import drawing from './drawing.js';
import twister from './twister.js';
import typing from './typing.js';
import vote from './vote.js';
import battleship from './battleship.js';

export const GAMES = [reverse, story, clock, forehead, taboo, drawing, twister, typing, vote, battleship];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
