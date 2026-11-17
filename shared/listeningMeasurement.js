'use strict';

const CONTRACT = Object.freeze({ version: 'listening-v1.0.0', maxGapMs: 2000, positionToleranceSeconds: 0.15, qualifiedSeconds: 30, qualifiedFraction: 0.8, completionFraction: 0.9, maxIntervals: 512 });
const MODES = new Set(['playing', 'pause', 'buffering', 'seeking', 'stalled']);
const TERMINALS = new Set(['ended', 'skip', 'navigation', 'source-replaced', 'error']);
const finite = value => typeof value === 'number' && Number.isFinite(value);
function createAttempt({ attemptId, sessionId = null, sourceId, sourceKind, durationSeconds = null, realmId = null }) {
  if (typeof attemptId !== 'string' || !attemptId || typeof sourceId !== 'string' || !sourceId) throw Error('Attempt and source IDs required');
  if (sessionId !== null && (typeof sessionId !== 'string' || !sessionId)) throw Error('Invalid session ID');
  if (!['preview', 'full'].includes(sourceKind)) throw Error('Explicit source kind required');
  if (durationSeconds !== null && (!finite(durationSeconds) || durationSeconds <= 0)) throw Error('Invalid duration');
  if (![null, 0, 44, 55, 101, 202, 303].includes(realmId)) throw Error('Invalid Realm');
  return { version: CONTRACT.version, attemptId, sessionId, sourceId, sourceKind, durationSeconds, realmId,
    mode: 'idle', terminal: null, lastSeq: -1, lastAtMs: null, anchor: null,
    started: false, listeningSeconds: 0, intervals: [], coverageSeconds: 0,
    qualified: false, completed: false, evidenceLimited: false };
}
function merge(intervals, from, to) {
  const result = [];
  for (const pair of [...intervals, [from, to]].sort((a, b) => a[0] - b[0])) {
    const previous = result[result.length - 1];
    if (previous && pair[0] <= previous[1]) previous[1] = Math.max(previous[1], pair[1]);
    else result.push([...pair]);
  }
  return result;
}
/** Events use monotonic elapsed milliseconds, increasing sequence numbers and canonical source IDs.
 * Samples represent advancing-capable media at normal (1x) speed, not play-button intentions.
 * Controls invalidate the anchor; samples following controls establish a new baseline.
 */
function reduceAttempt(state, event) {
  if (state.terminal) return state;
  if (!event || event.attemptId !== state.attemptId || event.sourceId !== state.sourceId || !Number.isSafeInteger(event.seq) || event.seq <= state.lastSeq ||
      !finite(event.atMs) || event.atMs < 0 || (state.lastAtMs !== null && event.atMs <= state.lastAtMs)) return state;
  if (event.type !== 'sample' && !MODES.has(event.type) && !TERMINALS.has(event.type)) return state;
  if (event.type === 'skip' && event.userInitiated !== true) return state;
  const next = { ...state, lastSeq: event.seq, lastAtMs: event.atMs, anchor: null };
  if (TERMINALS.has(event.type)) return { ...next, terminal: event.type, mode: 'closed' };
  if (MODES.has(event.type)) return { ...next, mode: event.type };
  const position = event.positionSeconds;
  if (!finite(position) || position < 0 || (state.durationSeconds !== null && position > state.durationSeconds)) return next;
  if (state.mode !== 'playing') return next;
  next.anchor = { atMs: event.atMs, position };
  if (!state.anchor) return next;
  const wall = (event.atMs - state.anchor.atMs) / 1000;
  const delta = position - state.anchor.position;
  if (wall > CONTRACT.maxGapMs / 1000 || delta <= 0 || Math.abs(delta - wall) > CONTRACT.positionToleranceSeconds) return next;
  const credited = Math.min(delta, wall);
  const intervals = merge(state.intervals, state.anchor.position, state.anchor.position + credited);
  if (intervals.length > CONTRACT.maxIntervals) return { ...next, evidenceLimited: true };
  const coverageSeconds = intervals.reduce((sum, [a, b]) => sum + b - a, 0);
  const listeningSeconds = state.listeningSeconds + credited;
  const threshold = state.durationSeconds === null ? CONTRACT.qualifiedSeconds : Math.min(CONTRACT.qualifiedSeconds, CONTRACT.qualifiedFraction * state.durationSeconds);
  return { ...next, started: true, listeningSeconds, intervals, coverageSeconds,
    qualified: listeningSeconds >= threshold,
    completed: state.durationSeconds !== null && coverageSeconds >= CONTRACT.completionFraction * state.durationSeconds };
}
/** Replay never resets or overwrites the old attempt. Caller must retain it separately. */
function replayAttempt(previous, { attemptId, reason }) {
  if (attemptId === previous.attemptId || !['restart', 'after-ended'].includes(reason) ||
      (reason === 'after-ended' && previous.terminal !== 'ended')) throw Error('Replay requires a new ID and explicit restart or ending');
  return createAttempt({ ...previous, attemptId });
}
module.exports = { CONTRACT, createAttempt, reduceAttempt, replayAttempt };
