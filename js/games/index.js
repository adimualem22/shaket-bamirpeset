// רישום 26 המשחקים: 25 מיני-משחקים וחדר הבריחה "ננעלנו במרפסת" (15 פרקים)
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
import rhythm from './rhythm.js';
import tower from './tower.js';
import balloon from './balloon.js';
import truths from './truths.js';
import changed from './changed.js';
import escapeRoom from './escape.js';

export const GAMES = [reverse, story, clock, forehead, taboo, drawing, twister, typing, vote, battleship,
  bomb, reflex, simon, knowme, trivia, sprint, nolaugh, safe, bottle, steady, rhythm, tower, balloon, truths, changed, escapeRoom];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
