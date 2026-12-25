// רישום 27 המשחקים: 26 מיני-משחקים וחדר הבריחה "ננעלנו במרפסת" (15 פרקים)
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
import brim from './brim.js';
import poison from './poison.js';
import liar from './liar.js';
import horses from './horses.js';
import mines from './mines.js';
import wire from './wire.js';
import hotcold from './hotcold.js';
import roulette from './roulette.js';
import escapeRoom from './escape.js';

export const GAMES = [reverse, clock, forehead, taboo, drawing, twister, typing, battleship,
  bomb, reflex, simon, knowme, trivia, bottle, steady, tower, balloon, truths,
  brim, poison, liar, horses, mines, wire, hotcold, roulette, escapeRoom];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
