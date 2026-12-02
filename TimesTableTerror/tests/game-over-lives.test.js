/**
 * Times Table Terror — Lives / game-over reproduction (GitHub #28)
 *
 * Bug: handleWrongAnswer() only shows the game-over screen when the hero is
 * ALSO defeated (`result.defeated && gameState.lives <= 0`). When the player
 * runs out of lives while the hero still has health, the lives counter sits at 0
 * and the game keeps going, so "game over when lives reach zero" never happens.
 *
 * Run: node --test tests/game-over-lives.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

function extractFunction(name) {
  const lines = html.split('\n');
  const start = lines.findIndex(l => l.includes(`function ${name}(`));
  if (start === -1) return '';
  let depth = 0;
  for (let j = start; j < lines.length; j++) {
    for (const ch of lines[j]) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    if (depth <= 0) return lines.slice(start, j + 1).join('\n');
  }
  return '';
}

describe('Game over when lives run out (GitHub #28)', () => {
  it('handleWrongAnswer shows game over whenever lives reach zero', () => {
    const body = extractFunction('handleWrongAnswer');
    assert.ok(body.length > 0, 'handleWrongAnswer should exist');
    // BUG: game over is gated on `result.defeated` as well as lives.
    // Expected: a lives <= 0 check on its own ends the run.
    const gatedOnlyOnDefeat = /result\.defeated\s*&&\s*gameState\.lives\s*<=\s*0/.test(body);
    const lifeCheckAlone = /if\s*\(\s*gameState\.lives\s*<=\s*0\s*\)/.test(body);
    assert.ok(lifeCheckAlone,
      'game over must trigger on gameState.lives <= 0 by itself, not only when the hero is also defeated');
    assert.ok(!gatedOnlyOnDefeat || lifeCheckAlone,
      'game-over branch is gated on result.defeated');
  });
});
