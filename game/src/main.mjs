// FROSTSTEP boot: wires the rules engine to the screen and handles shot modes
// used to capture the entry screenshots (start, play, end).

import {
  beginGame, createGame, makeDemoState, nextLevel, retryLevel,
  submitWord, undo, useHint,
} from './engine.mjs';
import { GameUI } from './ui.mjs';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

let state = shot === 'play' || shot === 'end'
  ? makeDemoState(shot, seed)
  : createGame(seed);

const ui = new GameUI({
  onStart() {
    beginGame(state);
    ui.clearEntry();
    ui.render(state);
  },
  onSubmit(word) {
    const before = state.status;
    const result = submitWord(state, word);
    if (result.ok && state.status === 'playing') ui.clearEntry();
    if (result.ok && before === 'playing' && state.status !== 'playing') ui.clearEntry();
    ui.render(state);
  },
  onHint() {
    const word = useHint(state);
    if (word) ui.setEntry(word);
    ui.render(state);
    if (word) ui.setEntry(word);
  },
  onUndo() {
    undo(state);
    ui.clearEntry();
    ui.render(state);
  },
  onNext() {
    nextLevel(state);
    ui.clearEntry();
    ui.render(state);
  },
  onRetry() {
    retryLevel(state);
    ui.clearEntry();
    ui.render(state);
  },
});

ui.render(state);
if (shot === 'play') ui.setEntry('WOR');
