// FROSTSTEP rules engine: one-letter word ladders with a rotating frost ban.
// Pure logic with no DOM access, so the same code drives play and tests.

import { LEVELS, WORDS } from './words.mjs';

export const WORD_SET = new Set(WORDS);
export const STEP_POINTS = 10;
export const HINT_COST = 20;
export const SPARE_MOVES = 4;

const neighborCache = new Map();

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function diffCount(a, b) {
  let n = 0;
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) n++;
  return n;
}

export function changedIndex(a, b) {
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return i;
  return -1;
}

export function neighborsOf(word) {
  if (!neighborCache.has(word)) {
    neighborCache.set(word, WORDS.filter((w) => diffCount(w, word) === 1));
  }
  return neighborCache.get(word);
}

export function shortestPath(from, to, blocked = new Set()) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nxt of neighborsOf(cur)) {
      if (prev.has(nxt)) continue;
      if (blocked.has(nxt) && nxt !== to) continue;
      prev.set(nxt, cur);
      if (nxt === to) {
        const path = [to];
        let p = cur;
        while (p !== null) {
          path.unshift(p);
          p = prev.get(p);
        }
        return path;
      }
      queue.push(nxt);
    }
  }
  return null;
}

export function createGame(seed = 1) {
  const state = {
    seed,
    rng: mulberry32(seed),
    status: 'start',
    levelIndex: 0,
    score: 0,
    scoreAtLevelStart: 0,
    chain: [],
    current: '',
    target: '',
    par: 0,
    movesLeft: 0,
    frost: null,
    message: '',
    messageKind: 'info',
    hintsUsed: 0,
    history: [],
    results: [],
    lastEarned: 0,
  };
  return state;
}

export function startLevelAt(state, index) {
  const level = LEVELS[index];
  const path = shortestPath(level.start, level.target);
  state.levelIndex = index;
  state.scoreAtLevelStart = state.score;
  state.chain = [level.start];
  state.current = level.start;
  state.target = level.target;
  state.par = path ? path.length - 1 : 0;
  state.movesLeft = state.par + SPARE_MOVES;
  state.history = [];
  state.status = 'playing';
  state.frost = chooseFrost(state);
  state.message = `Level ${index + 1}: ${level.name}. Reach ${level.target} in ${state.movesLeft} moves or fewer.`;
  state.messageKind = 'info';
  return state;
}

export function beginGame(state) {
  state.score = 0;
  state.results = [];
  state.hintsUsed = 0;
  return startLevelAt(state, 0);
}

export function legalMoves(state, frost = state.frost) {
  return neighborsOf(state.current).filter((w) => {
    if (state.chain.includes(w)) return false;
    if (frost && w.includes(frost)) return false;
    return true;
  });
}

export function chooseFrost(state) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const blocked = new Set(state.chain);
  let fallback = null;
  for (const letter of letters) {
    const moves = legalMoves(state, letter);
    if (moves.length === 0) continue;
    if (fallback === null) fallback = letter;
    const keepsRoute = moves.some((m) => {
      const path = shortestPath(m, state.target, blocked);
      return path !== null && path.length - 1 <= state.movesLeft - 1;
    });
    if (keepsRoute) return letter;
  }
  return fallback;
}

function reject(state, text) {
  state.message = text;
  state.messageKind = 'bad';
  return { ok: false, reason: text };
}

export function submitWord(state, raw) {
  if (state.status !== 'playing') return reject(state, 'Start a level first.');
  const word = String(raw || '').trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(word)) return reject(state, 'Enter a four-letter word.');
  if (diffCount(word, state.current) !== 1) {
    return reject(state, `Change exactly one letter of ${state.current}.`);
  }
  if (!WORD_SET.has(word)) return reject(state, `${word} is not in the word list. Try another step.`);
  if (state.chain.includes(word)) return reject(state, `${word} is already in your chain.`);
  if (state.frost && word.includes(state.frost)) {
    return reject(state, `The frost bans ${state.frost} this step. Pick a word without it.`);
  }
  state.history.push({
    chain: [...state.chain],
    current: state.current,
    movesLeft: state.movesLeft,
    score: state.score,
    frost: state.frost,
  });
  state.chain.push(word);
  state.current = word;
  state.movesLeft -= 1;
  state.score += STEP_POINTS;
  if (word === state.target) {
    const bonus = 100 + 20 * state.movesLeft;
    state.score += bonus;
    state.lastEarned = state.score - state.scoreAtLevelStart;
    state.results.push({
      level: state.levelIndex + 1,
      start: LEVELS[state.levelIndex].start,
      target: state.target,
      chain: [...state.chain],
      earned: state.lastEarned,
    });
    state.frost = null;
    state.message = `Target reached. Bonus ${bonus} points for ${state.movesLeft} spare moves.`;
    state.messageKind = 'good';
    state.status = state.levelIndex + 1 >= LEVELS.length ? 'gameWon' : 'levelWon';
    return { ok: true, won: true };
  }
  if (state.movesLeft <= 0) {
    state.frost = null;
    state.message = `Out of moves at ${word}. The target was ${state.target}.`;
    state.messageKind = 'bad';
    state.status = 'gameLost';
    return { ok: true, won: false };
  }
  state.frost = chooseFrost(state);
  state.message = state.frost
    ? `Good step to ${word}. The frost now bans ${state.frost}.`
    : `Good step to ${word}. The frost melts — no ban this step.`;
  state.messageKind = 'good';
  return { ok: true, won: false };
}

export function useHint(state) {
  if (state.status !== 'playing') return null;
  const blocked = new Set(state.chain);
  let best = null;
  let bestDist = Infinity;
  for (const move of legalMoves(state)) {
    const path = shortestPath(move, state.target, blocked);
    const dist = path ? path.length - 1 : Infinity;
    if (dist < bestDist) {
      bestDist = dist;
      best = move;
    }
  }
  if (!best) {
    state.message = 'No legal step right now. Undo to thaw the route.';
    state.messageKind = 'bad';
    return null;
  }
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintsUsed += 1;
  state.message = `Hint: try ${best}. It keeps a route to ${state.target}.`;
  state.messageKind = 'info';
  return best;
}

export function undo(state) {
  const snap = state.history.pop();
  if (!snap) {
    state.message = 'Nothing to undo yet.';
    state.messageKind = 'info';
    return false;
  }
  state.chain = snap.chain;
  state.current = snap.current;
  state.movesLeft = snap.movesLeft;
  state.score = snap.score;
  state.frost = snap.frost;
  state.status = 'playing';
  state.message = `Stepped back to ${state.current}.`;
  state.messageKind = 'info';
  return true;
}

export function nextLevel(state) {
  return startLevelAt(state, state.levelIndex + 1);
}

export function retryLevel(state) {
  state.score = state.scoreAtLevelStart;
  return startLevelAt(state, state.levelIndex);
}

export function solutionPath(state) {
  return shortestPath(LEVELS[state.levelIndex].start, state.target);
}

export function makeDemoState(kind, seed = 1) {
  const state = createGame(seed);
  if (kind === 'play') {
    beginGame(state);
    startLevelAt(state, 1);
    state.chain = ['COLD', 'CORD', 'WORD'];
    state.current = 'WORD';
    state.movesLeft = state.par + SPARE_MOVES - 2;
    state.score = 20;
    state.frost = 'E';
    state.message = 'Good step to WORD. The frost now bans E.';
    state.messageKind = 'good';
    state.status = 'playing';
  } else if (kind === 'end') {
    beginGame(state);
    state.results = [
      { level: 1, start: 'WIND', target: 'FIRE', chain: ['WIND', 'WINE', 'FINE', 'FIRE'], earned: 175 },
      { level: 2, start: 'COLD', target: 'WARM', chain: ['COLD', 'CORD', 'WORD', 'WORM', 'WARM'], earned: 185 },
      { level: 3, start: 'HEAD', target: 'TAIL', chain: ['HEAD', 'HEAL', 'TEAL', 'TELL', 'TALL', 'TAIL'], earned: 195 },
      { level: 4, start: 'LOVE', target: 'HATE', chain: ['LOVE', 'MOVE', 'MORE', 'MARE', 'HARE', 'HATE'], earned: 195 },
      { level: 5, start: 'FISH', target: 'BIRD', chain: ['FISH', 'FIST', 'MIST', 'MISS', 'MOSS', 'BOSS', 'BASS', 'BARS', 'BARD', 'BIRD'], earned: 230 },
    ];
    state.score = 980;
    state.levelIndex = 4;
    state.chain = state.results[4].chain;
    state.current = 'BIRD';
    state.target = 'BIRD';
    state.movesLeft = 4;
    state.frost = null;
    state.lastEarned = 230;
    state.message = 'Target reached.';
    state.messageKind = 'good';
    state.status = 'gameWon';
  }
  return state;
}
