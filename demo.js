// A tiny level of Word Albums. Same rules as the game: two albums are open, cards for a
// closed one wait in the tray, and a finished album makes room for the next.
(() => {
  const ALBUMS = { Fruits: ["Apple", "Banana", "Cherry"], Music: ["Guitar", "Trumpet", "Drums"], Space: ["Rocket", "Moon", "Saturn"] };
  const STACKS = [["Drums", "Apple", "Rocket"], ["Moon", "Guitar", "Banana"], ["Cherry", "Saturn", "Trumpet"]]; // last = front
  const TRAY = 4;
  const $ = id => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const albumOf = w => Object.keys(ALBUMS).find(a => ALBUMS[a].includes(w));
  const pic = w => `<img src="img/cards/${w.toLowerCase()}.webp" alt="" width="128" height="128">`;
  let stacks, open, waiting, placed, tray, busy;

  function start() {
    stacks = STACKS.map(s => [...s]); open = ["Fruits", "Music"]; waiting = ["Space"];
    placed = { Fruits: [], Music: [], Space: [] }; tray = []; busy = false;
    $("won").hidden = true;
    draw();
  }

  function draw() {
    $("albums").innerHTML = open.map(a => a
      ? `<div class="album" data-a="${a}"><b>${a}<span>${placed[a].length}/3</span></b><div class="slots">${[0, 1, 2].map(i => `<i>${placed[a][i] ? pic(placed[a][i]) : ""}</i>`).join("")}</div></div>`
      : `<div class="album done">Complete</div>`).join("");
    $("next").textContent = waiting.length ? `Up next: ${waiting.join(", ")}` : "";
    $("tray").innerHTML = Array.from({ length: TRAY }, (_, i) => tray[i] ? `<i class="full">${pic(tray[i])}</i>` : "<i></i>").join("");
    $("stacks").innerHTML = stacks.map((s, i) => `<div class="stack">${s.map((w, k) => k === s.length - 1
      ? `<button type="button" class="card" data-i="${i}">${pic(w)}${w}</button>`
      : `<div class="card behind" aria-hidden="true">${pic(w)}</div>`).join("")}</div>`).join("");
  }

  async function take(i, button) {
    if (busy) return;
    busy = true;
    const word = stacks[i].at(-1), album = albumOf(word), isOpen = open.includes(album);
    const goal = isOpen
      ? document.querySelector(`.album[data-a="${album}"] .slots`).children[placed[album].length]
      : $("tray").children[tray.length];
    await fly(button, goal);
    stacks[i].pop();
    let said;
    if (isOpen) { placed[album].push(word); said = `${word} goes to ${album}, ${placed[album].length} of 3.`; }
    else { tray.push(word); said = `${word} waits in the tray. The ${album} album isn't open yet.`; }
    // A full album makes room for the next, which pulls its cards from the tray.
    for (let s = open.findIndex(a => a && placed[a].length === 3); s >= 0; s = open.findIndex(a => a && placed[a].length === 3)) {
      said += ` ${open[s]} is complete.`;
      open[s] = waiting.shift() || null;
      if (open[s]) {
        const now = open[s];
        placed[now].push(...tray.filter(w => albumOf(w) === now));
        tray = tray.filter(w => albumOf(w) !== now);
        said += ` ${now} opens.`;
      }
    }
    draw();
    busy = false;
    if (open.every(a => !a)) { $("won").hidden = false; said += " Level clear!"; $("again").focus({ preventScroll: true }); }
    else if (document.activeElement === document.body) {
      ($("stacks").querySelector(`[data-i="${i}"]`) || $("stacks").querySelector("button"))?.focus({ preventScroll: true, focusVisible: false });
    }
    $("say").textContent = said;
  }

  function fly(card, goal) {
    if (calm.matches || !card.animate) return Promise.resolve();
    const a = card.getBoundingClientRect(), b = goal.getBoundingClientRect(), copy = card.cloneNode(true);
    copy.className = "card fly"; copy.removeAttribute("data-i"); copy.setAttribute("aria-hidden", "true"); copy.tabIndex = -1;
    Object.assign(copy.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px" });
    document.body.append(copy);
    card.style.visibility = "hidden";
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = b.width / a.width;
    return copy.animate([
      { transform: "none" },
      { transform: `translate(${dx * .5}px, ${dy * .55 - 18}px) rotate(${dx > 0 ? 7 : -7}deg) scale(${(1 + k) / 2 + .1})` },
      { transform: `translate(${dx}px, ${dy}px) scale(${k})` }
    ], { duration: 300, easing: "cubic-bezier(.3,.7,.3,1)" }).finished.catch(() => {}).then(() => copy.remove());
  }

  $("stacks").addEventListener("click", e => { const b = e.target.closest("button"); if (b) take(+b.dataset.i, b); });
  $("again").addEventListener("click", start);
  start();

  // The gameplay film: plays by itself when it comes into view, unless motion is reduced.
  const film = document.querySelector(".phone video"), knob = $("film");
  const label = () => { knob.textContent = film.paused ? "Play video" : "Pause video"; };
  let stopped = calm.matches;
  film.addEventListener("play", label); film.addEventListener("pause", label);
  knob.addEventListener("click", () => { stopped = !film.paused; film.paused ? film.play().catch(() => {}) : film.pause(); });
  new IntersectionObserver(([seen]) => {
    if (!seen.isIntersecting) film.pause(); else if (!stopped) film.play().catch(() => {});
  }, { threshold: .4 }).observe(film);
})();
