/**
 * Times Table Terror — Number entry logic tests (pure, DOM-free)
 *
 * Covers the typed-answer rules: digits append, max 3 digits, no leading
 * zeros, backspace/clear, empty entry ignored, numeric compare (12 typed as
 * "1" then "2"), and that the inline copy in times-table-terror.html matches
 * src/number-entry.js.
 *
 * Run: node --test tests/number-entry.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const NumberEntry = require('../src/number-entry.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'times-table-terror.html'), 'utf8');
const src = fs.readFileSync(path.join(root, 'src', 'number-entry.js'), 'utf8');

describe('NumberEntry.append', () => {
  it('appends digits in order', () => {
    let e = '';
    e = NumberEntry.append(e, '1');
    e = NumberEntry.append(e, '2');
    assert.equal(e, '12');
  });

  it('caps the entry at MAX_DIGITS (3)', () => {
    assert.equal(NumberEntry.MAX_DIGITS, 3);
    assert.equal(NumberEntry.append('123', '4'), '123');
  });

  it('ignores anything that is not a single digit', () => {
    assert.equal(NumberEntry.append('5', 'a'), '5');
    assert.equal(NumberEntry.append('5', 'Enter'), '5');
    assert.equal(NumberEntry.append('5', '10'), '5');
  });

  it('replaces a lone leading zero instead of building "07"', () => {
    assert.equal(NumberEntry.append('0', '7'), '7');
    assert.equal(NumberEntry.append('', '0'), '0');
  });
});

describe('NumberEntry.backspace and clear', () => {
  it('backspace removes the last digit', () => {
    assert.equal(NumberEntry.backspace('12'), '1');
    assert.equal(NumberEntry.backspace('1'), '');
    assert.equal(NumberEntry.backspace(''), '');
  });

  it('clear empties the entry', () => {
    assert.equal(NumberEntry.clear(), '');
  });
});

describe('NumberEntry.check (submit compare)', () => {
  const q = { a: 4, b: 3, answer: 12 };

  it('empty entry does not submit at all', () => {
    assert.deepEqual(NumberEntry.check(q, ''), { submit: false, correct: false });
  });

  it('a typed multi-digit answer is compared numerically: "1" then "2" is 12', () => {
    const typed = NumberEntry.append(NumberEntry.append('', '1'), '2');
    assert.deepEqual(NumberEntry.check(q, typed), { submit: true, correct: true });
  });

  it('a different number is submitted and marked wrong', () => {
    assert.deepEqual(NumberEntry.check(q, '1'), { submit: true, correct: false });
    assert.deepEqual(NumberEntry.check(q, '120'), { submit: true, correct: false });
  });

  it('no question means nothing is submitted', () => {
    assert.deepEqual(NumberEntry.check(null, '12'), { submit: false, correct: false });
  });
});

describe('NumberEntry.keyAction (physical keys)', () => {
  it('maps 0-9 to digit actions', () => {
    for (const d of '0123456789') {
      assert.deepEqual(NumberEntry.keyAction(d), { type: 'digit', digit: d });
    }
  });

  it('maps Backspace, Delete and Enter', () => {
    assert.equal(NumberEntry.keyAction('Backspace').type, 'backspace');
    assert.equal(NumberEntry.keyAction('Delete').type, 'clear');
    assert.equal(NumberEntry.keyAction('Enter').type, 'submit');
  });

  it('leaves other keys alone (P, Escape, letters)', () => {
    for (const k of ['p', 'Escape', 'a', ' ']) {
      assert.equal(NumberEntry.keyAction(k).type, 'none');
    }
  });

  it('no longer treats 1-4 as answer picks: they are digits to type', () => {
    assert.equal(NumberEntry.keyAction('1').type, 'digit');
    assert.equal(NumberEntry.keyAction('4').type, 'digit');
  });
});

describe('inline copy in times-table-terror.html', () => {
  it('matches src/number-entry.js exactly (ignoring indentation)', () => {
    const block = s => s
      .slice(s.indexOf('/* === TTT NUMBER ENTRY === */'), s.indexOf('/* ===/TTT NUMBER ENTRY=== */'))
      .split('\n').map(l => l.trim()).join('\n');
    assert.ok(html.includes('/* === TTT NUMBER ENTRY === */'), 'marker present in HTML');
    assert.equal(block(html), block(src));
  });
});
