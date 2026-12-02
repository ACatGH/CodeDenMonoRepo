/**
 * Times Table Terror — Settings screen reproduction (issue #29)
 *
 * Checks the settings screen markup and wiring in times-table-terror.html.
 * The file has no DOM harness, so these are source-level checks.
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

describe('settings screen (issue #29)', () => {
  it('has a Reset to Defaults button on the settings screen', () => {
    assert.ok(/id="settings-reset-btn"/.test(html), 'expected a #settings-reset-btn button in the settings markup');
  });

  it('updateSlidersFromSettings writes the ×N labels for min and max', () => {
    const fn = html.slice(html.indexOf('function updateSlidersFromSettings'));
    const body = fn.slice(0, fn.indexOf('\n  }\n'));
    assert.match(body, /range-min-val/);
    assert.match(body, /range-max-val/);
  });
});

describe('reset to defaults (issue #29)', () => {
  const { DEFAULT_SETTINGS, clampSettings } = require('../src/settings.js');

  it('defaults are Min=1, Max=5, QPL=10, Time=15, Lives=3', () => {
    const s = clampSettings(DEFAULT_SETTINGS);
    assert.equal(s.range.min, 1);
    assert.equal(s.range.max, 5);
    assert.equal(s.questionsPerLevel, 10);
    assert.equal(s.timeLimitSec, 15);
    assert.equal(s.lives, 3);
  });

  it('the reset button is wired to restore DEFAULT_SETTINGS and refresh the UI', () => {
    const start = html.indexOf("getElementById('settings-reset-btn')");
    assert.ok(start !== -1, 'reset button handler must exist');
    const handler = html.slice(start, html.indexOf('});', start));
    assert.match(handler, /TTT_Settings\.DEFAULT_SETTINGS/);
    assert.match(handler, /updateSlidersFromSettings\(\)/);
  });

  it('dragging min above max updates the max label without reverting the min slider', () => {
    const start = html.indexOf("getElementById('range-min').addEventListener");
    const handler = html.slice(start, html.indexOf("var rangeMaxSlider", start));
    assert.doesNotMatch(handler, /updateSlidersFromSettings\(\)/);
  });
});
