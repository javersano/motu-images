# Play Justin

A chess game for justinaversano.com. Visitors play an AI that opens the way
Justin Aversano does (from his chess.com games) and then plays like Maia-3,
a human-like chess model, at its lowest rating. Everything runs in the
visitor's browser.

- `widget.js`: the game, bundled and minified. Its source is in `src/`.
- `src/book.json`: Justin's moves in early positions from 761 of his games.
- `maia-worker.js`, `maia3-int8.onnx`: Maia-3 from CSSLab, University of Toronto
  (https://github.com/CSSLab/maia-platform-frontend), GPL-3.0, with its weights
  stored as 8-bit numbers to halve the download (same top move 95.5% of the time).
- `ort/`: ONNX Runtime Web 1.23.0, MIT License, Microsoft.
- The board is chessground (lichess, GPL-3.0); rules are chess.js (BSD-2-Clause).

This game is free software under the GNU General Public License v3.0 or later.
