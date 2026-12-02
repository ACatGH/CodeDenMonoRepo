/**
 * Times Table Terror — HUD hearts at zero lives (GitHub #38)
 *
 * Bug: updateHUD() computes `var heartCount = gameState.lives || 3;`.
 * Since `0 || 3` is `3`, a run with 0 lives left renders three hearts
 * behind the Game Over overlay instead of none.
 *
 * Run: node --test tests/hud-zero-lives.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

// Pull the heartCount declaration out of updateHUD() and evaluate it against a
// given gameState, so the test exercises the real expression, not a copy of it.
function evalHeartCount(gameState) {
  const line = html.split('\n').find(l => /var\s+heartCount\s*=/.test(l));
  assert.ok(line, 'updateHUD should declare heartCount');
  const expr = line.replace(/^.*?var\s+heartCount\s*=\s*/, '').replace(/;\s*$/, '');
  // eslint-disable-next-line no-new-func
  return new Function('gameState', `return (${expr});`)(gameState);
}

describe('HUD hearts at zero lives (GitHub #38)', () => {
  it('shows no hearts when lives are 0', () => {
    assert.equal(evalHeartCount({ lives: 0 }), 0);
  });

  it('shows one heart per life for a normal count', () => {
    assert.equal(evalHeartCount({ lives: 2 }), 2);
    assert.equal(evalHeartCount({ lives: 5 }), 5);
  });

  it('falls back to 3 hearts only when lives is unset', () => {
    assert.equal(evalHeartCount({}), 3);
    assert.equal(evalHeartCount({ lives: null }), 3);
    assert.equal(evalHeartCount({ lives: undefined }), 3);
  });
});
