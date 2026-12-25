(function () {
  const LENGTH_KEY = "boggle-round-seconds";
  const $ = (id) => document.getElementById(id);
  const dictionary = new Set([...BOGGLE_WORDS, ...BOGGLE_NEW_WORDS]);

  let board = [];
  let phase = "ready"; // ready, playing, done
  let deadline = 0;
  let ticker = null;
  let found = [];
  let entry = "";   // the word being built
  let path = [];    // the tiles that spell it; empty if it isn't on the board
  let drag = null;  // the drag in progress: pointer id, last pointer position, cursor position

  const tiles = Array.from({ length: Boggle.SIZE * Boggle.SIZE }, () => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.innerHTML = '<span class="face"></span><span class="letter"></span><span class="value"></span>';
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
    board = Boggle.rollPlayable([...dictionary]);
    phase = "playing";
    $("tray").classList.add("playing");
    found = [];
    tiles.forEach((tile, i) => {
      tile.querySelector(".letter").textContent = board[i][0].toUpperCase() + board[i].slice(1);
      tile.querySelector(".value").textContent = Boggle.score(board[i]);
    });
    setEntry("");
    say("");
    $("help").hidden = $("length").hidden = $("results").hidden = $("start").hidden = true;
    $("found").hidden = $("end").hidden = false;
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
    $("tray").classList.remove("playing");
    stopDrag();
    setEntry("");
    say(message);
    $("end").hidden = true;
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
    clearTimeout(flashTimer);
    $("tray").classList.remove("good", "bad");
    tiles.forEach((tile, i) => tile.classList.toggle("on", tilePath.includes(i)));
    moveTrace(tilePath);
  }

  function submit() {
    const word = entry;
    if (phase !== "playing" || !word) return;
    const shown = word.toUpperCase();
    const tilePath = path;
    let accepted = false;
    if (word.length < Boggle.MIN_LENGTH) say(`${shown} is too short`, "bad");
    else if (tilePath.length === 0) say(`${shown} is not on the board`, "bad");
    else if (found.includes(word)) say(`You already have ${shown}`, "bad");
    else if (!dictionary.has(word)) say(`${shown} is not in the word list`, "bad");
    else {
      accepted = true;
      found.unshift(word);
      const points = Boggle.score(word);
      say(`${shown}: ${points} ${points === 1 ? "point" : "points"}`, "good");
      renderFound();
    }
    setEntry("");
    if (tilePath.length) flash(tilePath, accepted ? "good" : "bad");
  }

  // Leave the word on the board for a moment, colored by the result. Anything
  // the player does next replaces it at once.
  let flashTimer = null;
  function flash(tilePath, result) {
    showPath(tilePath);
    $("tray").classList.add(result);
    flashTimer = setTimeout(() => showPath([]), 280);
  }

  // ---- Trace ----

  // The line through the word, in units of 100 per tile. Each joint glides to
  // the middle of its tile, and during a drag the line ends at the cursor.
  const CELL = 100;
  const GLIDE_MS = 45;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let joints = [];
  let frame = 0;
  let lastFrame = 0;

  function center(tile) {
    return {
      x: (tile % Boggle.SIZE + 0.5) * CELL,
      y: (Math.floor(tile / Boggle.SIZE) + 0.5) * CELL,
    };
  }

  function moveTrace(tilePath) {
    let same = 0;
    while (same < joints.length && joints[same].tile === tilePath[same]) same++;
    joints.length = same;
    for (const tile of tilePath.slice(same)) {
      const from = drag ? drag.cursor : joints[joints.length - 1] || center(tile);
      joints.push({ tile, x: from.x, y: from.y });
    }
    requestDraw();
  }

  function requestDraw() {
    if (frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.max(0, now - lastFrame) / GLIDE_MS);
    lastFrame = now;
    let moving = false;
    for (const joint of joints) {
      const target = center(joint.tile);
      joint.x += (target.x - joint.x) * step;
      joint.y += (target.y - joint.y) * step;
      if (Math.hypot(target.x - joint.x, target.y - joint.y) < 0.3) Object.assign(joint, target);
      else moving = true;
    }
    const points = drag ? [...joints, drag.cursor] : joints;
    const [line, cursor] = $("trace").children;
    line.setAttribute("points", points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    if (drag) {
      cursor.setAttribute("cx", drag.cursor.x);
      cursor.setAttribute("cy", drag.cursor.y);
    }
    frame = moving ? requestAnimationFrame(draw) : 0;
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
      const points = document.createElement("small");
      points.textContent = Boggle.score(word);
      button.append(word, " ", points);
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
    const all = Boggle.solve(board, [...dictionary]);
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

  // A page can't pin the real mouse cursor. So a drag hides it and moves a drawn
  // one by the same amounts, stopping at the edges of the board.

  function toBoard(event) {
    const box = $("board").getBoundingClientRect();
    const scale = (Boggle.SIZE * CELL) / box.width;
    return { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale };
  }

  function clamp(value) {
    return Math.min(Boggle.SIZE * CELL, Math.max(0, value));
  }

  function touches(i) {
    return path.length > 0 && Boggle.NEIGHBORS[path[path.length - 1]].includes(i);
  }

  // While dragging, only the middle of a tile counts, so that a diagonal move
  // doesn't pick up the tiles on either side.
  function dragOver(point) {
    const i = Math.min(Boggle.SIZE - 1, Math.floor(point.y / CELL)) * Boggle.SIZE
      + Math.min(Boggle.SIZE - 1, Math.floor(point.x / CELL));
    const middle = center(i);
    if (Math.hypot(point.x - middle.x, point.y - middle.y) > 0.4 * CELL) return;
    if (i === path[path.length - 2]) setPath(path.slice(0, -1)); // backing up
    else if (touches(i) && !path.includes(i)) setPath([...path, i]);
  }

  function moveCursor(event) {
    const pointer = toBoard(event);
    const from = drag.cursor;
    // A finger is its own cursor, so follow it exactly.
    const to = event.pointerType === "touch"
      ? { x: clamp(pointer.x), y: clamp(pointer.y) }
      : { x: clamp(from.x + pointer.x - drag.pointer.x), y: clamp(from.y + pointer.y - drag.pointer.y) };
    drag.pointer = pointer;
    // Check the whole way along, so that a fast move doesn't skip a tile.
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 8);
    for (let n = 1; n <= steps; n++) {
      drag.cursor = { x: from.x + (to.x - from.x) * n / steps, y: from.y + (to.y - from.y) * n / steps };
      dragOver(drag.cursor);
    }
  }

  function stopDrag() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    document.documentElement.classList.remove("dragging");
    if ($("board").hasPointerCapture(id)) $("board").releasePointerCapture(id);
    requestDraw();
  }

  $("board").addEventListener("pointerdown", (event) => {
    if (phase !== "playing" || drag || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    const pointer = toBoard(event);
    const cursor = { x: clamp(pointer.x), y: clamp(pointer.y) };
    const column = Math.min(Boggle.SIZE - 1, Math.floor(cursor.x / CELL));
    const row = Math.min(Boggle.SIZE - 1, Math.floor(cursor.y / CELL));
    setEntry("");
    drag = { id: event.pointerId, pointer, cursor };
    $("board").setPointerCapture(event.pointerId);
    document.documentElement.classList.add("dragging");
    setPath([row * Boggle.SIZE + column]);
  });

  $("board").addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const moves = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
    for (const move of moves.length ? moves : [event]) moveCursor(move);
    requestDraw();
  });

  $("board").addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    stopDrag();
    if (path.length > 1) submit();
    else setEntry(""); // a click on one tile isn't a word
  });

  // Fires after pointerup too, but by then the drag is over.
  $("board").addEventListener("lostpointercapture", () => {
    if (!drag) return;
    stopDrag();
    setEntry("");
  });

  document.addEventListener("keydown", (event) => {
    if (phase !== "playing" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (drag) { // finish the drag before typing; Esc cancels it
      if (event.key === "Escape") { stopDrag(); setEntry(""); }
      event.preventDefault();
      return;
    }
    if (/^[a-z]$/i.test(event.key)) setEntry(entry + event.key.toLowerCase());
    else if (event.key === "Backspace") setEntry(entry.slice(0, -1));
    else if (event.key === "Escape") setEntry("");
    else if (event.key === "Enter" && entry) submit();
    else return;
    event.preventDefault();
  });

  lengths.forEach((option) => option.addEventListener("change", chooseLength));
  $("start").addEventListener("click", start);
  $("end").addEventListener("click", () => finish("Round ended."));

  restoreLength();
})();
