(function () {
  const LENGTH_KEY = "boggle-round-seconds";
  const $ = (id) => document.getElementById(id);
  const dictionary = new Set(BOGGLE_WORDS);

  let board = [];
  let phase = "ready"; // ready, playing, done
  let deadline = 0;
  let ticker = null;
  let found = [];
  let entry = "";   // the word being built
  let path = [];    // the tiles that spell it; empty if it isn't on the board
  let dragging = false;
  let dragged = false;

  const tiles = Array.from({ length: Boggle.SIZE * Boggle.SIZE }, (_, i) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.disabled = true;
    // Mouse and touch use pointer events below; this is Space on a focused tile.
    tile.addEventListener("click", (event) => { if (event.detail === 0) tapTile(i); });
    $("board").append(tile);
    return tile;
  });

  // ---- Round length ----

  const lengths = [...document.getElementsByName("length")];

  function roundSeconds() {
    return Number(lengths.find((option) => option.checked).value);
  }

  // Storage can be unavailable; then the choice just isn't remembered.
  function restoreLength() {
    try {
      const saved = localStorage.getItem(LENGTH_KEY);
      const option = lengths.find((o) => o.value === saved);
      if (option) option.checked = true;
    } catch {}
    showTime(roundSeconds());
  }

  function chooseLength() {
    try { localStorage.setItem(LENGTH_KEY, roundSeconds()); } catch {}
    showTime(roundSeconds());
  }

  function showTime(seconds) {
    $("time").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    $("time").classList.toggle("low", seconds <= 15);
  }

  // ---- Round ----

  function start() {
    board = Boggle.roll();
    phase = "playing";
    found = [];
    tiles.forEach((tile, i) => {
      tile.textContent = board[i][0].toUpperCase() + board[i].slice(1);
      tile.disabled = false;
    });
    setEntry("");
    say("");
    $("help").hidden = $("length").hidden = $("results").hidden = $("start").hidden = true;
    $("found").hidden = $("submit").hidden = $("clear").hidden = $("end").hidden = false;
    document.activeElement.blur();
    renderFound();
    deadline = Date.now() + roundSeconds() * 1000;
    clearInterval(ticker);
    ticker = setInterval(tick, 200);
    tick();
  }

  function tick() {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    showTime(seconds);
    if (seconds === 0) finish("Time's up!");
  }

  function finish(message) {
    clearInterval(ticker);
    phase = "done";
    dragging = false;
    tiles.forEach((tile) => { tile.disabled = true; });
    setEntry("");
    say(message);
    $("submit").hidden = $("clear").hidden = $("end").hidden = true;
    $("start").hidden = $("length").hidden = $("results").hidden = false;
    $("start").textContent = "New round";
    renderFound();
    renderResults();
  }

  // ---- Building a word ----

  function setEntry(word, tilePath) {
    entry = word;
    path = tilePath || Boggle.findPath(board, word) || [];
    $("word").textContent = entry;
    $("word").classList.toggle("off", entry !== "" && path.length === 0);
    showPath(path);
  }

  function setPath(tilePath) {
    setEntry(tilePath.map((i) => board[i]).join(""), tilePath);
  }

  function showPath(tilePath) {
    tiles.forEach((tile, i) => tile.classList.toggle("on", tilePath.includes(i)));
    $("trace").firstElementChild.setAttribute("points", tilePath
      .map((i) => `${(i % Boggle.SIZE) * 100 + 50},${Math.floor(i / Boggle.SIZE) * 100 + 50}`)
      .join(" "));
  }

  function touches(i) {
    return path.length > 0 && Boggle.NEIGHBORS[path[path.length - 1]].includes(i);
  }

  // Tapping the last tile takes it back; tapping one that can't follow starts over.
  function tapTile(i) {
    if (phase !== "playing") return;
    if (path[path.length - 1] === i) setPath(path.slice(0, -1));
    else if (touches(i) && !path.includes(i)) setPath([...path, i]);
    else setPath([i]);
  }

  function submit() {
    const word = entry;
    if (phase !== "playing" || !word) return;
    const shown = word.toUpperCase();
    const onBoard = path.length > 0;
    setEntry("");
    if (word.length < Boggle.MIN_LENGTH) say(`${shown} is too short`, "bad");
    else if (!onBoard) say(`${shown} is not on the board`, "bad");
    else if (found.includes(word)) say(`You already have ${shown}`, "bad");
    else if (!dictionary.has(word)) say(`${shown} is not in the word list`, "bad");
    else {
      found.unshift(word);
      const points = Boggle.score(word);
      say(`${shown}: ${points} ${points === 1 ? "point" : "points"}`, "good");
      renderFound();
    }
  }

  // ---- Output ----

  function say(text, kind) {
    $("message").textContent = text;
    $("message").className = kind || "";
  }

  function chips(list, words) {
    list.replaceChildren(...words.map((word) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = word;
      button.disabled = phase !== "done";
      button.addEventListener("click", () => {
        document.querySelectorAll('.chips [aria-pressed="true"]')
          .forEach((other) => other.removeAttribute("aria-pressed"));
        button.setAttribute("aria-pressed", "true");
        setEntry(word);
      });
      item.append(button);
      return item;
    }));
  }

  function renderFound() {
    $("score").textContent = Boggle.total(found);
    $("count").textContent = found.length;
    chips($("found-list"), found);
    if (found.length === 0) {
      const item = document.createElement("li");
      item.className = "empty";
      item.textContent = phase === "done" ? "None this round." : "None yet.";
      $("found-list").append(item);
    }
  }

  function renderResults() {
    const all = Boggle.solve(board, BOGGLE_WORDS);
    const missed = all.filter((word) => !found.includes(word));
    $("summary").textContent =
      `You found ${found.length} of ${all.length} words, for ${Boggle.total(found)} of ${Boggle.total(all)} points.`;
    $("missed").replaceChildren();
    for (const length of new Set(missed.map((word) => word.length))) {
      const heading = document.createElement("h3");
      heading.textContent = `${length} letters`;
      const list = document.createElement("ul");
      list.className = "chips";
      chips(list, missed.filter((word) => word.length === length));
      $("missed").append(heading, list);
    }
  }

  // ---- Input ----

  // The tile under the pointer. While dragging, only its middle counts, so that
  // a diagonal move doesn't pick up the tiles on either side.
  function tileAt(event, reach) {
    return tiles.findIndex((tile) => {
      const box = tile.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      return Math.hypot(dx, dy) <= box.width * reach;
    });
  }

  $("board").addEventListener("pointerdown", (event) => {
    if (phase !== "playing" || event.button !== 0 || !event.isPrimary) return;
    const i = tileAt(event, 0.7);
    if (i < 0) return;
    event.preventDefault();
    dragging = true;
    dragged = false;
    tapTile(i);
  });

  document.addEventListener("pointermove", (event) => {
    if (!dragging || !event.isPrimary) return;
    const i = tileAt(event, 0.42);
    if (i < 0 || i === path[path.length - 1]) return;
    if (i === path[path.length - 2]) setPath(path.slice(0, -1)); // backing up
    else if (touches(i) && !path.includes(i)) setPath([...path, i]);
    else return;
    dragged = true;
  });

  document.addEventListener("pointerup", (event) => {
    if (!dragging || !event.isPrimary) return;
    dragging = false;
    if (dragged) submit();
  });
  document.addEventListener("pointercancel", () => { dragging = false; });

  document.addEventListener("keydown", (event) => {
    if (phase !== "playing" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[a-z]$/i.test(event.key)) setEntry(entry + event.key.toLowerCase());
    else if (event.key === "Backspace") setEntry(entry.slice(0, -1));
    else if (event.key === "Escape") setEntry("");
    else if (event.key === "Enter" && entry) submit();
    else return;
    event.preventDefault();
  });

  lengths.forEach((option) => option.addEventListener("change", chooseLength));
  $("start").addEventListener("click", start);
  $("submit").addEventListener("click", submit);
  $("clear").addEventListener("click", () => setEntry(""));
  $("end").addEventListener("click", () => finish("Round ended."));

  restoreLength();
})();
