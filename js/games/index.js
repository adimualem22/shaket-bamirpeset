// רישום 37 המשחקים: 36 מיני-משחקים וחדר הבריחה "ננעלנו במרפסת" (15 פרקים)
import reverse from './reverse.js';
import clock from './clock.js';
import forehead from './forehead.js';
import taboo from './taboo.js';
import drawing from './drawing.js';
import twister from './twister.js';
import typing from './typing.js';
import battleship from './battleship.js';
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
import horses from './horses.js';
import mines from './mines.js';
import wire from './wire.js';
import hotcold from './hotcold.js';
import roulette from './roulette.js';
import scale from './scale.js';
import halves from './halves.js';
import penalty from './penalty.js';
import hockey from './hockey.js';
import highlow from './highlow.js';
import tug from './tug.js';
import fishing from './fishing.js';
import tray from './tray.js';
import catmouse from './catmouse.js';
import blindmaze from './blindmaze.js';
import backdraw from './backdraw.js';
import auction from './auction.js';
import lips from './lips.js';
import barman from './barman.js';
import tictac from './tictac.js';
import snakes from './snakes.js';
import sumo from './sumo.js';
import lastline from './lastline.js';
import heist from './heist.js';
import telepathy from './telepathy.js';
import touchwhat from './touchwhat.js';
import pulse from './pulse.js';
import mission from './mission.js';
import escapeRoom from './escape.js';

export const GAMES = [reverse, clock, forehead, taboo, drawing, twister, typing, battleship,
  reflex, simon, knowme, trivia, bottle, steady, tower, balloon, truths,
  brim, poison, horses, mines, wire, hotcold, roulette,
  scale, halves, penalty, hockey, highlow, tug, fishing, tray, catmouse, blindmaze, backdraw, auction,
  lips, barman, tictac, snakes, sumo, lastline, heist, telepathy, touchwhat, pulse, mission, escapeRoom];
export const byId = Object.fromEntries(GAMES.map((gm) => [gm.id, gm]));
