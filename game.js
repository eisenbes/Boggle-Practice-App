// Boggle rules, with no page code, so they can be tested in Node.
var Boggle = (function () {
  const SIZE = 4;
  const MIN_LENGTH = 3;

  // The 16 dice of the modern (1987 onwards) 4x4 set. Q is always "Qu".
  const DICE = [
    "AAEEGN", "ABBJOO", "ACHOPS", "AFFKPS",
    "AOOTTW", "CIMOTU", "DEILRX", "DELRVY",
    "DISTTY", "EEGHNW", "EEINSU", "EHRTVW",
    "EIOSST", "ELRTTY", "HIMNQU", "HLNNRZ",
  ];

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

  // "Qu" counts as two letters.
  function score(word) {
    const n = word.length;
    if (n < MIN_LENGTH) return 0;
    if (n <= 4) return 1;
    if (n === 5) return 2;
    if (n === 6) return 3;
    if (n === 7) return 5;
    return 11;
  }

  function total(words) {
    return words.reduce((sum, word) => sum + score(word), 0);
  }

  return { SIZE, MIN_LENGTH, DICE, NEIGHBORS, roll, findPath, solve, score, total };
})();

if (typeof module !== "undefined") module.exports = Boggle;
