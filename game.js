// Boggle rules, with no page code, so they can be tested in Node.
var Boggle = (function () {
  const SIZE = 4;
  const MIN_LENGTH = 3;

  // The fewest words a board may hold. Raise it for easier boards. An unscreened
  // shake typically has about 57.
  const MIN_WORDS = 80;

  // The 16 dice of the modern (1987 onwards) 4x4 set. Q is always "Qu".
  const DICE = [
    "AAEEGN", "ABBJOO", "ACHOPS", "AFFKPS",
    "AOOTTW", "CIMOTU", "DEILRX", "DELRVY",
    "DISTTY", "EEGHNW", "EEINSU", "EHRTVW",
    "EIOSST", "ELRTTY", "HIMNQU", "HLNNRZ",
  ];

  // Scrabble letter values.
  const LETTER_VALUES = {
    a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
    n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
  };

  // NEIGHBORS[i] lists the tiles that touch tile i, diagonals included.
  const NEIGHBORS = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const row = Math.floor(i / SIZE), col = i % SIZE, result = [];
    for (let r = Math.max(0, row - 1); r <= Math.min(SIZE - 1, row + 1); r++)
      for (let c = Math.max(0, col - 1); c <= Math.min(SIZE - 1, col + 1); c++)
        if (r !== row || c !== col) result.push(r * SIZE + c);
    return result;
  });

  // Shake the dice: random positions, random faces.
  function roll(random = Math.random) {
    const dice = DICE.slice();
    for (let i = dice.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [dice[i], dice[j]] = [dice[j], dice[i]];
    }
    return dice.map((die) => {
      const face = die[Math.floor(random() * die.length)].toLowerCase();
      return face === "q" ? "qu" : face;
    });
  }

  // No letter piles up, no letter sits next to itself, and there are enough
  // vowels to work with but not a flood of them.
  function isBalanced(board) {
    const counts = {};
    for (const face of board) counts[face] = (counts[face] || 0) + 1;
    const vowels = board.filter((face) => "aeiou".includes(face)).length;
    return Object.keys(counts).every((face) => counts[face] <= (face === "e" ? 3 : 2))
      && vowels >= 5 && vowels <= 7
      && board.every((face, tile) => NEIGHBORS[tile].every((n) => board[n] !== face));
  }

  // Shake until the board is balanced and has plenty of words. That takes about
  // 45 shakes, nearly all rejected by the quick balance check.
  function rollPlayable(words, random = Math.random) {
    let board;
    do board = roll(random);
    while (!isBalanced(board) || solve(board, words).length < MIN_WORDS);
    return board;
  }

  // The tiles that spell `word` (each used once, each touching the next), or null.
  function findPath(board, word) {
    const path = [];
    function extend(tile, at) {
      if (path.includes(tile) || !word.startsWith(board[tile], at)) return false;
      path.push(tile);
      const next = at + board[tile].length;
      if (next === word.length || NEIGHBORS[tile].some((n) => extend(n, next))) return true;
      path.pop();
      return false;
    }
    return word && board.some((_, tile) => extend(tile, 0)) ? path : null;
  }

  // Every dictionary word on the board, longest first, then alphabetical.
  function solve(board, words) {
    const available = {};
    for (const letter of board.join("")) available[letter] = (available[letter] || 0) + 1;

    // Most words need a letter the board lacks, so rule those out cheaply.
    function hasLetters(word) {
      const used = {};
      for (const letter of word) {
        used[letter] = (used[letter] || 0) + 1;
        if (used[letter] > (available[letter] || 0)) return false;
      }
      return true;
    }

    return words
      .filter((word) => word.length >= MIN_LENGTH && hasLetters(word) && findPath(board, word))
      .sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  }

  // The sum of the letter values, for a word or a tile. "Qu" is one tile worth
  // the Q alone, so its U adds nothing.
  function score(letters) {
    return [...letters.replaceAll("qu", "q")].reduce((sum, letter) => sum + LETTER_VALUES[letter], 0);
  }

  function total(words) {
    return words.reduce((sum, word) => sum + score(word), 0);
  }

  return { SIZE, MIN_LENGTH, MIN_WORDS, DICE, LETTER_VALUES, NEIGHBORS, roll, isBalanced, rollPlayable, findPath, solve, score, total };
})();

if (typeof module !== "undefined") module.exports = Boggle;
