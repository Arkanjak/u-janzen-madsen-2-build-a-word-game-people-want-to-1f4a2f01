// FROSTSTEP screen rendering and input: entry boxes, letter pad, keyboard.

import { LEVELS } from './words.mjs';
import { changedIndex } from './engine.mjs';

export class GameUI {
  constructor(handlers) {
    this.handlers = handlers;
    this.entry = ['', '', '', ''];
    this.cursor = 0;
    this.els = {
      level: document.getElementById('stat-level'),
      score: document.getElementById('stat-score'),
      moves: document.getElementById('stat-moves'),
      frost: document.getElementById('stat-frost'),
      start: document.getElementById('screen-start'),
      play: document.getElementById('screen-play'),
      end: document.getElementById('screen-end'),
      goalStart: document.getElementById('goal-start'),
      goalTarget: document.getElementById('goal-target'),
      goalNote: document.getElementById('goal-note'),
      chain: document.getElementById('chain'),
      message: document.getElementById('message'),
      currentLabel: document.getElementById('current-word-label'),
      entry: document.getElementById('entry'),
      pad: document.getElementById('pad'),
      levelsPreview: document.getElementById('levels-preview'),
      endTitle: document.getElementById('end-title'),
      endText: document.getElementById('end-text'),
      endChain: document.getElementById('end-chain'),
      endResults: document.getElementById('end-results'),
      btnNext: document.getElementById('btn-next'),
      btnRetry: document.getElementById('btn-retry'),
      btnAgain: document.getElementById('btn-again'),
    };
    this.buildPad();
    this.bindButtons();
    this.bindKeyboard();
    this.els.levelsPreview.textContent =
      'Five ladders: ' + LEVELS.map((l) => `${l.start} → ${l.target}`).join('  ·  ');
  }

  buildPad() {
    this.padButtons = new Map();
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = letter;
      btn.addEventListener('click', () => this.typeLetter(letter));
      this.els.pad.appendChild(btn);
      this.padButtons.set(letter, btn);
    }
  }

  bindButtons() {
    document.getElementById('btn-start').addEventListener('click', () => this.handlers.onStart());
    document.getElementById('btn-submit').addEventListener('click', () => this.submit());
    document.getElementById('btn-hint').addEventListener('click', () => this.handlers.onHint());
    document.getElementById('btn-undo').addEventListener('click', () => this.handlers.onUndo());
    document.getElementById('btn-clear').addEventListener('click', () => this.clearEntry());
    this.els.btnNext.addEventListener('click', () => this.handlers.onNext());
    this.els.btnRetry.addEventListener('click', () => this.handlers.onRetry());
    this.els.btnAgain.addEventListener('click', () => this.handlers.onStart());
  }

  bindKeyboard() {
    document.addEventListener('keydown', (event) => {
      if (this.els.play.hidden) return;
      if (/^[a-zA-Z]$/.test(event.key)) {
        this.typeLetter(event.key.toUpperCase());
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        this.backspace();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        this.submit();
      }
    });
  }

  typeLetter(letter) {
    this.entry[this.cursor] = letter;
    if (this.cursor < 3) this.cursor += 1;
    this.renderEntry(this.lastFrost);
  }

  backspace() {
    if (this.entry[this.cursor] !== '') {
      this.entry[this.cursor] = '';
    } else if (this.cursor > 0) {
      this.cursor -= 1;
      this.entry[this.cursor] = '';
    }
    this.renderEntry(this.lastFrost);
  }

  clearEntry() {
    this.entry = ['', '', '', ''];
    this.cursor = 0;
    this.renderEntry(this.lastFrost);
  }

  setEntry(word) {
    this.entry = [0, 1, 2, 3].map((i) => word[i] || '');
    this.cursor = Math.min(word.length, 3);
    this.renderEntry(this.lastFrost);
  }

  entryWord() {
    return this.entry.join('');
  }

  submit() {
    this.handlers.onSubmit(this.entryWord());
  }

  renderEntry(frost) {
    this.lastFrost = frost;
    this.els.entry.innerHTML = '';
    this.entry.forEach((letter, i) => {
      const box = document.createElement('div');
      box.className = 'box';
      if (i === this.cursor) box.classList.add('selected');
      if (frost && letter === frost) box.classList.add('frozen');
      box.textContent = letter || '·';
      box.addEventListener('click', () => {
        this.cursor = i;
        this.renderEntry(frost);
      });
      this.els.entry.appendChild(box);
    });
    for (const [letter, btn] of this.padButtons) {
      btn.classList.toggle('banned', Boolean(frost) && letter === frost);
    }
  }

  chainHTML(chain, target) {
    return chain.map((word, i) => {
      const prev = i > 0 ? chain[i - 1] : null;
      const at = prev ? changedIndex(prev, word) : -1;
      const letters = word.split('').map((ch, j) =>
        j === at ? `<span class="changed">${ch}</span>` : ch).join('');
      const cls = ['chip'];
      if (i === chain.length - 1) cls.push('current');
      if (word === target) cls.push('target-chip');
      const arrow = i > 0 ? '<span class="chain-arrow">→</span>' : '';
      return `${arrow}<span class="${cls.join(' ')}">${letters}</span>`;
    }).join('');
  }

  render(state) {
    this.els.level.textContent = state.status === 'start' ? '–' : `${state.levelIndex + 1} / ${LEVELS.length}`;
    this.els.score.textContent = String(state.score);
    this.els.moves.textContent = state.status === 'start' ? '–' : String(state.movesLeft);
    this.els.frost.textContent = state.frost || 'none';
    this.els.start.hidden = state.status !== 'start';
    this.els.play.hidden = state.status !== 'playing';
    const ended = ['levelWon', 'gameWon', 'gameLost'].includes(state.status);
    this.els.end.hidden = !ended;
    if (state.status === 'playing') {
      const level = LEVELS[state.levelIndex];
      this.els.goalStart.textContent = level.start;
      this.els.goalTarget.textContent = level.target;
      this.els.goalNote.textContent =
        `Level ${state.levelIndex + 1} “${level.name}” · shortest route ${state.par} steps · ` +
        (state.frost ? `frost bans ${state.frost} this step` : 'no frost ban this step');
      this.els.chain.innerHTML = this.chainHTML(state.chain, state.target);
      this.els.message.textContent = state.message;
      this.els.message.className = `message ${state.messageKind}`;
      this.els.currentLabel.textContent = state.current;
      this.renderEntry(state.frost);
    }
    if (ended) this.renderEnd(state);
  }

  renderEnd(state) {
    if (state.status === 'levelWon') {
      this.els.endTitle.textContent = `Level ${state.levelIndex + 1} complete`;
      this.els.endText.textContent =
        `You reached ${state.target} and earned ${state.lastEarned} points on this ladder. Total score ${state.score}.`;
      this.els.btnNext.hidden = false;
      this.els.btnRetry.hidden = true;
    } else if (state.status === 'gameWon') {
      this.els.endTitle.textContent = 'You win — all five ladders climbed';
      this.els.endText.textContent =
        `Final score ${state.score} points with ${state.hintsUsed} hints used. Every frozen detour below was one letter at a time.`;
      this.els.btnNext.hidden = true;
      this.els.btnRetry.hidden = true;
    } else {
      this.els.endTitle.textContent = 'Frozen out';
      this.els.endText.textContent =
        `Moves ran out at ${state.current}; the target was ${state.target}. Retry the ladder or start a new game.`;
      this.els.btnNext.hidden = true;
      this.els.btnRetry.hidden = false;
    }
    this.els.endChain.innerHTML = this.chainHTML(state.chain, state.target);
    this.els.endResults.innerHTML = state.results.map((r) =>
      `<p>Level ${r.level}: ${r.chain.join(' → ')} (+${r.earned})</p>`).join('');
  }
}
