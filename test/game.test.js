const test = require("node:test");
const assert = require("node:assert");
const Boggle = require("../game.js");
const words = require("../words.js");
const newWords = require("../new-words.js");

const board = "c a t s  r e d o  qu i n g  z u e t".split(/\s+/);

test("roll uses every die once", () => {
  for (let n = 0; n < 200; n++) {
    const faces = Boggle.roll().map((f) => (f === "qu" ? "Q" : f.toUpperCase()));
    assert.strictEqual(faces.length, 16);
    // Match faces to distinct dice.
    const owner = Array(16).fill(-1);
    const place = (face, seen) => Boggle.DICE.some((die, d) => {
      if (!die.includes(faces[face]) || seen.has(d)) return false;
      seen.add(d);
      if (owner[d] >= 0 && !place(owner[d], seen)) return false;
      owner[d] = face;
      return true;
    });
    assert.ok(faces.every((_, i) => place(i, new Set())));
  }
});

test("playable boards are balanced and have plenty of words", () => {
  const all = [...words, ...newWords];
  const balanced = (text) => Boggle.isBalanced(text.split(" "));
  assert.ok(balanced("t e e s a r o n i l d u g c h m")); // one EE
  assert.ok(balanced("t e e s a r o n i l l u g c h m")); // EE and LL
  assert.ok(!balanced("t e e s a r o s i l l u g c h m")); // EE, SS and LL
  assert.ok(!balanced("t e e e a r o n i l d u g c h m")); // three Es in a row
  assert.ok(!balanced("t u u s a r o n i l d e g c h m")); // UU
  assert.ok(!balanced("e t e s a r o n e l d u g c h e")); // four Es
  assert.ok(!balanced("t r s n b c d f g h k l a e i o")); // too few vowels
  for (let n = 0; n < 40; n++) {
    const b = Boggle.rollPlayable(all);
    assert.ok(Boggle.isBalanced(b));
    const found = Boggle.solve(b, all);
    assert.ok(found.length >= 80 && found.length <= 150, String(found.length));
    assert.ok(found[0].length >= 7);
  }
});

test("paths touch, diagonals included, and never reuse a tile", () => {
  assert.deepStrictEqual(Boggle.findPath(board, "cat"), [0, 1, 2]);
  assert.strictEqual(Boggle.findPath(board, "ceg"), null);
  assert.deepStrictEqual(Boggle.findPath(board, "cen"), [0, 5, 10]);
  assert.strictEqual(Boggle.findPath(board, "tat"), null);
  assert.strictEqual(Boggle.findPath(board, "cts"), null);
  assert.strictEqual(Boggle.findPath(board, ""), null);
});

test("Qu is one tile and two letters", () => {
  assert.strictEqual(Boggle.findPath(board, "quit"), null);
  assert.deepStrictEqual(Boggle.findPath(board, "quin"), [8, 9, 10]);
  assert.strictEqual(Boggle.findPath(board, "q"), null);
  assert.strictEqual(Boggle.score("qu"), 10);
});

test("words score the sum of their Scrabble letter values", () => {
  const groups = { 1: "aeilnorstu", 2: "dg", 3: "bcmp", 4: "fhvwy", 5: "k", 8: "jx", 10: "qz" };
  for (const [value, letters] of Object.entries(groups))
    for (const letter of letters) assert.strictEqual(Boggle.score(letter), Number(value), letter);
  assert.strictEqual(Object.values(groups).join("").length, 26);
  assert.strictEqual(Boggle.score("quiet"), 13);
  assert.strictEqual(Boggle.score("jazzy"), 33);
  assert.strictEqual(Boggle.total(["cat", "quiet"]), 18);
});

test("the word list is everyday English", () => {
  const list = new Set(words);
  for (const word of ["cat", "quiet", "senator", "color", "colour"]) assert.ok(list.has(word), word);
  for (const word of ["kheth", "nidi", "edhs", "lithias", "tewed"]) assert.ok(!list.has(word), word);
  assert.ok(words.every((word) => /^[a-z]{3,17}$/.test(word)));
});

test("the added words are usable and not already listed", () => {
  const list = new Set(words);
  for (const word of newWords) {
    assert.match(word, /^[a-z]{3,17}$/);
    assert.ok(!list.has(word), `${word} is already in words.js`);
  }
  assert.strictEqual(new Set(newWords).size, newWords.length);
});

test("solve agrees with an exhaustive walk of the board", () => {
  const dictionary = new Set(words), prefixes = new Set();
  for (const w of words) for (let i = 1; i <= w.length; i++) prefixes.add(w.slice(0, i));
  for (let n = 0; n < 25; n++) {
    const b = Boggle.roll(), expected = new Set();
    const walk = (i, used, text) => {
      text += b[i];
      if (!prefixes.has(text)) return;
      if (dictionary.has(text)) expected.add(text);
      for (let j = 0; j < 16; j++) {
        const close = Math.abs((i >> 2) - (j >> 2)) <= 1 && Math.abs((i & 3) - (j & 3)) <= 1;
        if (close && !(used & (1 << j))) walk(j, used | (1 << j), text);
      }
    };
    for (let i = 0; i < 16; i++) walk(i, 1 << i, "");
    assert.deepStrictEqual(Boggle.solve(b, words).sort(), [...expected].sort());
  }
});
