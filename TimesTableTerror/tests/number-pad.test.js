/**
 * Times Table Terror — Number pad DOM-level tests
 *
 * Runs the page's own <script> in a vm context with a small stub DOM, starts a
 * run, then drives the number pad the way a player would: clicking pad keys and
 * pressing physical keys. Checks that the answer bar shows the pad (not the four
 * choice blocks), that typed digits build the entry, and that Enter routes a
 * correct entry to the correct-answer path and a wrong one to the wrong-answer path.
 *
 * Run: node --test tests/number-pad.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

// Page script, with test-only hooks exposing state and the document key handler.
const scriptStart = html.indexOf('<script>') + '<script>'.length;
const scriptEnd = html.lastIndexOf('</script>');
let script = html.slice(scriptStart, scriptEnd);
script = script.replace('  init();', '  window.__gs = gameState; init();');

function makeElement(id) {
  const handlers = {};
  return {
    id: id || '',
    textContent: '',
    innerHTML: '',
    value: '',
    className: '',
    style: {},
    children: [],
    dataset: {},
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    addEventListener(type, fn) { (handlers[type] = handlers[type] || []).push(fn); },
    removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    removeChild() {},
    insertBefore(c) { return c; },
    remove() {},
    setAttribute() {},
    getAttribute() { return null; },
    removeAttribute() {},
    focus() {},
    blur() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; },
    getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }); },
    click() { (handlers.click || []).forEach(fn => fn({ preventDefault() {}, target: this })); },
    _handlers: handlers,
  };
}

// Builds a page with stub elements; keeps the document-level keydown handlers.
function buildPage() {
  const elements = {};
  const docHandlers = { keydown: [] };
  const byId = id => (elements[id] = elements[id] || makeElement(id));
  const storage = {};
  const document = {
    getElementById: byId,
    createElement: () => makeElement(''),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener(type, fn) { if (docHandlers[type]) docHandlers[type].push(fn); },
    removeEventListener() {},
    body: makeElement('body'),
    documentElement: makeElement('html'),
  };
  const sandbox = {
    document, console, Math, JSON, Date, Number, String, Array, Object,
    parseInt, parseFloat, isNaN,
    performance: { now: () => 0 },
    localStorage: {
      getItem: k => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: k => { delete storage[k]; },
    },
    requestAnimationFrame() { return 0; },
    cancelAnimationFrame() {},
    setTimeout() { return 0; },
    clearTimeout() {},
    setInterval() { return 0; },
    clearInterval() {},
    addEventListener() {},
    removeEventListener() {},
    alert() {},
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(script, sandbox, { filename: 'times-table-terror.html' });

  // A pad key "click": the pad's delegated handler gets the key element as target.
  const padClick = key => {
    const el = { getAttribute: name => (name === 'data-key' ? key : null) };
    const target = { closest: sel => (sel === '.pad-key' ? el : null) };
    byId('number-pad')._handlers.click.forEach(fn => fn({ preventDefault() {}, target }));
  };
  const press = key => {
    docHandlers.keydown.forEach(fn => fn({ key, preventDefault() {} }));
  };
  return { sandbox, byId, padClick, press };
}

// Start a run (pick a hero) so a question is on screen.
function startRun(page) {
  page.byId('hero-chickaletta').click();
  const gs = page.sandbox.__gs;
  assert.equal(gs.screen, 'playing', 'precondition: game is playing');
  assert.ok(gs.currentQuestion, 'precondition: a question is on screen');
  return gs;
}

describe('number pad replaces the four answer choices', () => {
  it('no answer choice blocks are created during play', () => {
    const page = buildPage();
    startRun(page);
    const bar = page.byId('answer-blocks');
    assert.equal(bar.children.length, 0, 'the old .answer-block choices are not rendered');
    assert.ok(page.byId('number-pad'), 'the number pad exists in the answer bar');
    assert.ok(page.byId('entry-display'), 'the entry display exists');
  });

  it('the page no longer has a 1-4 answer key or answer-block click handler', () => {
    assert.ok(!/key\s*===\s*['"][1-4]['"]/.test(html), 'no key 1-4 answer checks');
    assert.ok(!html.includes("getElementById('answer-blocks').addEventListener"), 'no answer-block click wiring');
    assert.ok(!/answerBlocksEl\.addEventListener/.test(html), 'no answer-block click wiring');
  });
});

describe('typing the answer with the pad', () => {
  it('clicking pad digits fills the entry display; Clear empties it; Backspace removes a digit', () => {
    const page = buildPage();
    startRun(page);
    const display = page.byId('entry-display');

    page.padClick('1');
    page.padClick('2');
    assert.equal(display.textContent, '12');

    page.padClick('Backspace');
    assert.equal(display.textContent, '1');

    page.padClick('Delete');
    assert.equal(display.textContent, '');
  });

  it('physical keys 0-9 append, Backspace deletes, Delete clears', () => {
    const page = buildPage();
    startRun(page);
    const display = page.byId('entry-display');

    page.press('1');
    page.press('2');
    page.press('3');
    page.press('4'); // a 4th digit is ignored (max 3)
    assert.equal(display.textContent, '123');

    page.press('Backspace');
    assert.equal(display.textContent, '12');

    page.press('Delete');
    assert.equal(display.textContent, '');
  });

  it('pressing 1-4 types digits; it does not answer the question', () => {
    const page = buildPage();
    const gs = startRun(page);
    const before = gs.currentQuestion;
    page.press('1');
    assert.equal(page.byId('entry-display').textContent, '1');
    assert.equal(gs.currentQuestion, before, 'same question still showing');
  });
});

describe('Enter submits the typed answer', () => {
  it('a correct entry (typed as digits 1 then 2 for 12) takes the correct-answer path', () => {
    const page = buildPage();
    const gs = startRun(page);
    // Make the on-screen question 4 x 3 = 12 so the entry "1","2" is right.
    gs.currentQuestion = { a: 4, b: 3, answer: 12, choices: [12, 1, 2, 3], correctIndex: 0 };
    const livesBefore = gs.lives;
    const xpBefore = gs.levelXp;

    page.padClick('1');
    page.padClick('2');
    page.padClick('Enter');

    assert.ok(gs.levelXp > xpBefore, 'correct answer earns XP');
    assert.equal(gs.lives, livesBefore, 'correct answer costs no life');
    assert.equal(page.byId('entry-display').textContent, '', 'entry is cleared after submit');
  });

  it('a wrong entry takes the wrong-answer path (costs a life, no XP)', () => {
    const page = buildPage();
    const gs = startRun(page);
    gs.currentQuestion = { a: 4, b: 3, answer: 12, choices: [12, 1, 2, 3], correctIndex: 0 };
    const livesBefore = gs.lives;
    const xpBefore = gs.levelXp;

    page.press('7');
    page.press('Enter');

    assert.equal(gs.lives, livesBefore - 1, 'wrong answer costs a life');
    assert.equal(gs.levelXp, xpBefore, 'wrong answer earns no XP');
  });

  it('the physical Enter key also submits (correct path)', () => {
    const page = buildPage();
    const gs = startRun(page);
    gs.currentQuestion = { a: 2, b: 5, answer: 10, choices: [10, 1, 2, 3], correctIndex: 0 };
    const xpBefore = gs.levelXp;
    page.press('1');
    page.press('0');
    page.press('Enter');
    assert.ok(gs.levelXp > xpBefore, 'typing 10 then Enter scores');
  });

  it('an empty entry does nothing: no life lost, no XP, same question', () => {
    const page = buildPage();
    const gs = startRun(page);
    const q = { a: 4, b: 3, answer: 12, choices: [12, 1, 2, 3], correctIndex: 0 };
    gs.currentQuestion = q;
    const livesBefore = gs.lives;
    const xpBefore = gs.levelXp;

    page.padClick('Enter');
    page.press('Enter');

    assert.equal(gs.lives, livesBefore, 'no life lost on empty Enter');
    assert.equal(gs.levelXp, xpBefore, 'no XP on empty Enter');
    assert.equal(gs.currentQuestion, q, 'question unchanged');
  });
});

// ---- Number pad colours (CSS) -------------------------------------------------
// Reads the page's own stylesheet and checks the pad panel is red, not green,
// while the keys and entry display keep their existing styling.
function cssRule(selector) {
  const styleStart = html.indexOf('<style>');
  const styleEnd = html.indexOf('</style>');
  const css = html.slice(styleStart, styleEnd);
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp('(^|[}\\s])' + escaped + '\\s*\\{([^}]*)\\}', 'm'));
  return m ? m[2] : null;
}

describe('number pad colours', () => {
  it('the .number-pad panel has a light red gradient background', () => {
    const rule = cssRule('.number-pad');
    assert.ok(rule, '.number-pad rule exists');
    assert.match(rule, /background:\s*linear-gradient\(to bottom,\s*#FF8A8A,\s*#E85A5A\)/i);
  });

  it('the .number-pad panel has no green gradient stops or dark green border', () => {
    const rule = cssRule('.number-pad');
    assert.doesNotMatch(rule, /#5DAE4F|#3D7A34|#2D5A1E/i, 'no old green colours');
    assert.match(rule, /border:\s*3px solid #B83232/i, 'darker red border');
  });

  it('pad keys, Enter key and entry display keep their green/gold styling', () => {
    assert.match(cssRule('.pad-key'), /linear-gradient\(to bottom,\s*#7CCB62,\s*#4E9A3E\)/i);
    assert.match(cssRule('.pad-key'), /border:\s*3px solid #2D5A1E/i);
    assert.match(cssRule('.pad-key.pad-enter'), /linear-gradient\(to bottom,\s*#FFD700,\s*#E0A800\)/i);
    assert.match(cssRule('.entry-display'), /background:\s*#1b2e12/i);
  });
});
