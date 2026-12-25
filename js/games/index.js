// רישום 19 המשחקים: 18 מיני-משחקים וחדר הבריחה "ננעלנו במרפסת" (15 פרקים)
import reverse from './reverse.js';
import clock from './clock.js';
import forehead from './forehead.js';
import taboo from './taboo.js';
import drawing from './drawing.js';
import twister from './twister.js';
import typing from './typing.js';
import battleship from './battleship.js';
import bomb from './bomb.js';
import reflex from './reflex.js';
import simon from './simon.js';
import knowme from './knowme.js';
import trivia from './trivia.js';
import bottle from './bottle.js';
import steady from './steady.js';
import tower from './tower.js';
import balloon from './balloon.js';
import truths from './truths.js';
import escapeRoom from './escape.js';

export const GAMES = [reverse, clock, forehead, taboo, drawing, twister, typing, battleship,
  bomb, reflex, simon, knowme, trivia, bottle, steady, tower, balloon, truths, escapeRoom];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
