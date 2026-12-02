/**
 * Times Table Terror — Number entry module (DOM-free)
 *
 * Pure logic for the calculator-style number pad: appending digits,
 * backspace/clear, parsing the typed entry and comparing it to the answer.
 * The block between the markers is copied verbatim into
 * times-table-terror.html; tests/number-entry.test.js checks that it matches.
 */

'use strict';

/* === TTT NUMBER ENTRY === */
var NumberEntry = (function () {
  var MAX_DIGITS = 3;

  // Append one digit (0-9). Ignored when not a digit or already at MAX_DIGITS.
  function append(entry, digit) {
    var d = String(digit);
    if (!/^[0-9]$/.test(d)) return entry;
    if (entry.length >= MAX_DIGITS) return entry;
    if (entry === '0') return d; // no leading zeros
    return entry + d;
  }

  function backspace(entry) { return entry.slice(0, -1); }

  function clear() { return ''; }

  // Returns the typed number, or null when the entry is empty or not digits.
  function parse(entry) {
    if (!entry || !/^[0-9]+$/.test(entry)) return null;
    return parseInt(entry, 10);
  }

  // Compare a typed entry with question.answer.
  // submit is false for an empty entry (nothing should happen then).
  function check(question, entry) {
    var value = parse(entry);
    if (value === null || !question) return { submit: false, correct: false };
    return { submit: true, correct: value === question.answer };
  }

  // Map a keyboard key to a pad action.
  function keyAction(key) {
    if (/^[0-9]$/.test(key)) return { type: 'digit', digit: key };
    if (key === 'Backspace') return { type: 'backspace' };
    if (key === 'Delete') return { type: 'clear' };
    if (key === 'Enter') return { type: 'submit' };
    return { type: 'none' };
  }

  return {
    MAX_DIGITS: MAX_DIGITS,
    append: append,
    backspace: backspace,
    clear: clear,
    parse: parse,
    check: check,
    keyAction: keyAction
  };
})();
/* ===/TTT NUMBER ENTRY=== */

// Export for Node (tests)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NumberEntry;
}
