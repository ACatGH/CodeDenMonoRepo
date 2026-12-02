/**
 * Times Table Terror — XP level-up tests (GitHub #36)
 *
 * Bug: the XP bar never levelled up. levelXp only ever grew, while the HUD
 * threshold was recomputed from totalXp/100 and stayed at 25, so the bar
 * showed "XP: 135 / 25".
 *
 * Expected: when levelXp reaches the threshold the level advances, the
 * overflow carries over, and the threshold rises (25, 40, 55, ...).
 *
 * The tests extract nextLevelXp and applyXpGain from times-table-terror.html
 * so they exercise the code the game actually runs.
 *
 * Run: node --test tests/xp-level-up.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

// Pull a top-level `function name(...) {...}` out of the HTML by brace counting.
function extractFn(name) {
  const lines = html.split('\n');
  const start = lines.findIndex(l => l.includes(`function ${name}(`));
  assert.ok(start >= 0, `${name} not found in HTML`);
  let depth = 0, seen = false;
  const out = [];
  for (let i = start; i < lines.length; i++) {
    out.push(lines[i]);
    for (const ch of lines[i]) {
      if (ch === '{') { depth++; seen = true; }
      if (ch === '}') depth--;
    }
    if (seen && depth === 0) break;
  }
  return out.join('\n');
}

const nextLevelXp = new Function(extractFn('nextLevelXp') + '\nreturn nextLevelXp;')();
const applyXpGain = new Function(
  'nextLevelXp',
  extractFn('applyXpGain') + '\nreturn applyXpGain;'
)(nextLevelXp);

describe('XP thresholds', () => {
  it('rise per level: 25, 40, 55', () => {
    assert.equal(nextLevelXp(1), 25);
    assert.equal(nextLevelXp(2), 40);
    assert.equal(nextLevelXp(3), 55);
  });
});

describe('applyXpGain (#36)', () => {
  const fresh = () => ({ level: 1, totalXp: 0, levelXp: 0, maxLevelXp: 25 });

  it('reproduction: five 30-XP answers level up instead of showing "XP: 30 / 25"', () => {
    const g = fresh();
    for (const xp of [30, 30, 30, 30, 30]) {
      applyXpGain(g, xp);
      assert.ok(g.levelXp < g.maxLevelXp, `XP: ${g.levelXp} / ${g.maxLevelXp}`);
    }
    assert.ok(g.level > 1, 'hero should have levelled up');
    assert.equal(g.totalXp, 150);
  });

  it('levels up and carries overflow when the threshold is reached', () => {
    const g = applyXpGain(fresh(), 30);
    assert.equal(g.level, 2);
    assert.equal(g.levelXp, 5);
    assert.equal(g.maxLevelXp, 40);
    assert.equal(g.totalXp, 30);
  });

  it('keeps levelXp strictly below maxLevelXp across many answers', () => {
    const g = fresh();
    for (const xp of [30, 30, 30, 30, 30, 45, 60]) {
      applyXpGain(g, xp);
      assert.ok(g.levelXp < g.maxLevelXp, `XP: ${g.levelXp} / ${g.maxLevelXp}`);
    }
  });

  it('carries multi-level overflow in a single gain', () => {
    const g = applyXpGain(fresh(), 25 + 40 + 10); // clears level 1 and 2
    assert.equal(g.level, 3);
    assert.equal(g.levelXp, 10);
    assert.equal(g.maxLevelXp, 55);
  });

  it('normalises an old save whose levelXp exceeds the cap (no XP added)', () => {
    const g = applyXpGain({ level: 1, totalXp: 135, levelXp: 135, maxLevelXp: 25 }, 0);
    assert.ok(g.levelXp < g.maxLevelXp);
    assert.equal(g.totalXp, 135);
  });
});
