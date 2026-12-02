/**
 * Times Table Terror — New run after Game Over shows stale HUD (GitHub #40)
 *
 * Bug: restartGame() (Try Again) resets gameState but never refreshes the HUD.
 * Starting the new run via selectHero() -> startRoom() -> pickNewQuestion()
 * does not call updateHUD(), so the XP, coin, and monster HP text left over
 * from the previous run stay on screen until something else re-renders.
 *
 * This is a DOM-level check: it runs the page's own <script> inside a vm
 * context with a small stub DOM, plays a run that ends with 135 XP, 27 coins,
 * and monster HP 45, presses Try Again, picks a hero, and reads the HUD text.
 *
 * Run: node --test tests/new-run-stale-hud.test.js
 */

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'times-table-terror.html'), 'utf8');

// Pull the page's inline script out of the HTML.
const scriptStart = html.indexOf('<script>') + '<script>'.length;
const scriptEnd = html.lastIndexOf('</script>');
let script = html.slice(scriptStart, scriptEnd);

// Test-only hooks: expose internal state and updateHUD so the test can set up
// a finished run. These are added to the test's copy of the script only.
script = script.replace('  init();', '  window.__gs = gameState; window.__updateHUD = updateHUD; init();');

// Minimal stub DOM: every element is a plain object that records what the
// game writes to it and keeps its click/keydown handlers.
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

function buildSandbox() {
  const elements = {};
  const byId = id => (elements[id] = elements[id] || makeElement(id));
  const storage = {};
  const document = {
    getElementById: byId,
    createElement: () => makeElement(''),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
    body: makeElement('body'),
    documentElement: makeElement('html'),
  };
  const sandbox = {
    document,
    console,
    Math,
    JSON,
    Date,
    Number,
    String,
    Array,
    Object,
    parseInt,
    parseFloat,
    isNaN,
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
  return { sandbox, elements, byId };
}

describe('new run after Game Over starts with a fresh HUD (GitHub #40)', () => {
  it('shows 0 XP, 0 coins and full monster HP when a new hero is picked', () => {
    const { sandbox, byId } = buildSandbox();
    vm.runInContext(script, sandbox, { filename: 'times-table-terror.html' });

    // Play a run: the HUD shows the run's values.
    byId('hero-chickaletta').click();
    const gs = sandbox.__gs;
    gs.levelXp = 135;
    gs.coins = 27;
    gs.monster.hp = 45;
    gs.monster.maxHp = 95;
    sandbox.__updateHUD();
    assert.equal(byId('xp-text').textContent, 'XP: 135 / 25', 'precondition: HUD shows the run values');

    // Game Over -> Try Again -> pick a hero again.
    sandbox._tttRestart();
    byId('hero-chickaletta').click();

    // The new run's first frame must not show the old run's values.
    assert.equal(byId('xp-text').textContent, 'XP: 0 / 25', 'XP text should reset for the new run');
    assert.equal(byId('coin-display').textContent, '🪙 0', 'coin text should reset for the new run');
    assert.equal(byId('monster-hp-text').textContent, 'Monster HP: 50/50', 'monster HP text should reset for the new run');
  });
});
