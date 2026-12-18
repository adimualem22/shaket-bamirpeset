// רישום 20 המיני-משחקים: 10 המקוריים, 7 שנוספו, ו-3 עם חיישנים ורטט (כספת, בקבוק, יד יציבה)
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
import bomb from './bomb.js';
import reflex from './reflex.js';
import simon from './simon.js';
import knowme from './knowme.js';
import trivia from './trivia.js';
import sprint from './sprint.js';
import nolaugh from './nolaugh.js';
import safe from './safe.js';
import bottle from './bottle.js';
import steady from './steady.js';

export const GAMES = [reverse, story, clock, forehead, taboo, drawing, twister, typing, vote, battleship,
  bomb, reflex, simon, knowme, trivia, sprint, nolaugh, safe, bottle, steady];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
