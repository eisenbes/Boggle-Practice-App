# Boggle Practice App

A solo Boggle game for practice. You get a shaken 4×4 board and a round of 2, 2½ or 3 minutes. When the round ends, the app lists every word you missed and shows you where each one was.

## Play

**[Play it in your browser](https://eisenbes.github.io/Boggle-Practice-App/)**. There is nothing to download or install.

There are two ways to enter a word:

- **Type it** and press Enter. Backspace removes a letter and Esc clears the word.
- **Drag** from letter to letter and let go. The cursor stays on the board until you do. Drag back a letter to undo it, or press Esc to cancel.

## Rules

- Each letter must touch the next one horizontally, vertically or diagonally.
- A tile can be used only once in a word.
- Words need at least 3 letters. "Qu" is one tile but counts as two letters.
- A word scores the total of its Scrabble letter values, with no bonuses for length or position. "Qu" is worth 10.

## Boards

The game shakes the 16 standard Boggle dice, then skips boards that would be no fun. Every board you get has:

- 80 to 150 words, with at least one of 7 letters or more
- 5 to 7 vowels
- at most 3 Es, and at most 2 of any other letter
- at most 2 pairs of matching letters touching, never three in a row, and only letters that English words often double (so EE or LL, but not UU)

To make boards easier or harder, change `MIN_WORDS` and `MAX_WORDS` in `game.js`.

## Files

- `game.js`: dice, word finding and scoring
- `app.js`: the timer, input and results
- `words.js`: about 76,000 everyday English words, taken from the public-domain ENABLE list and kept only if the [SCOWL](http://wordlist.aspell.net/) dictionary also has them at size 60 or below
- `new-words.js`: newer words, such as "email" and "selfie". Add your own here
- `words-copyright.txt`: credits and license for SCOWL

Run the tests with `node --test` (Node 20 or later).
