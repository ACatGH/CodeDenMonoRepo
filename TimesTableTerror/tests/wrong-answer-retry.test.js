/**
 * Times Table Terror — Wrong answer copy vs. behaviour (GitHub #39)
 *
 * Bug: the wrong-answer overlay said "Ouch! One more try! The answer is N."
 * but handleWrongAnswer() takes a life immediately and then always calls
 * pickNewQuestion() after 1200 ms. The player never gets a second attempt on
 * the same question, so the copy promised a retry that never happens.
 *
 * Fix: the wrong-answer copy no longer promises a retry (the issue allows
 * either this or a real retry). Passes once the copy is honest.
 *
 * Run: node --test tests/wrong-answer-retry.test.js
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

function extractWrongLines() {
  const m = html.match(/var ENCOURAGE_WRONG = \[([\s\S]*?)\];/);
  assert.ok(m, 'ENCOURAGE_WRONG should exist');
  return m[1].match(/'(?:[^'\\]|\\.)*'/g).map(s => s.slice(1, -1));
}

const RETRY_PROMISE = /one more try|try again|try (?:it )?next|next time|another (?:go|try|attempt)|get it next/i;

describe('Wrong answer copy matches behaviour (GitHub #39)', () => {
  it('wrong-answer copy does not promise a retry the game does not give', () => {
    const body = extractFunction('handleWrongAnswer');
    assert.ok(body.length > 0, 'handleWrongAnswer should exist');

    const promising = extractWrongLines().filter(l => RETRY_PROMISE.test(l));
    assert.deepEqual(promising, [],
      'wrong-answer lines promise a retry, but the question moves on and a life is lost immediately');
  });
});
