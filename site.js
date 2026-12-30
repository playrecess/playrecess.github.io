{
const $ = id => document.getElementById(id);
const grid = $("grid"), frame = $("frame");
document.querySelectorAll(".logo").forEach(a => a.textContent = SITE_NAME);

// On GitHub Pages the address is <owner>.github.io/<repo>/, so the ideas link works itself out.
const owner = location.hostname.endsWith(".github.io") && location.hostname.split(".")[0];
const first = location.pathname.split("/")[1];
const repo = !first || first.endsWith(".html") ? owner + ".github.io" : first;
const ideas = owner && `https://github.com/${owner}/${repo}/issues/new?template=game-idea.yml`;
const linkIdeas = a => ideas ? a.href = ideas : a.title = "This link works once the site is on GitHub";

function tile(game) {
  const a = document.createElement("a"), img = new Image(), name = document.createElement("b");
  a.className = "tile";
  a.href = "play.html?game=" + encodeURIComponent(game.id);
  // games.js can name the picture type with thumb: "svg", "jpg" or "png". Without it, each is tried in turn.
  const kinds = ["svg", "jpg", "png"].filter((kind, i, all) => !all.includes(game.thumb) || kind === game.thumb);
  const next = () => { const kind = kinds.shift(); if (kind) img.src = `games/${game.id}/thumb.${kind}`; else img.remove(); };
  img.alt = ""; img.loading = "lazy"; img.onerror = next; next();
  name.textContent = game.title;
  a.append(img, name);
  return a;
}

// Recently opened games, newest first. Storage can be blocked, damaged or out of date, so only games in the list count.
const RECENT = "recess.recent";
function recent() {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT));
    return Array.isArray(ids) ? [...new Set(ids)].map(id => GAMES.find(g => g.id === id)).filter(Boolean).slice(0, 4) : [];
  } catch { return []; }
}
function remember(game) {
  try { localStorage.setItem(RECENT, JSON.stringify([game, ...recent().filter(g => g !== game)].slice(0, 4).map(g => g.id))); } catch {}
}

if (frame) {
  const game = GAMES.find(g => g.id === new URLSearchParams(location.search).get("game"));
  // The panel over the game: loading, taking a while, or failed.
  let failed = false;
  const say = (text, help) => { $("loadText").textContent = text; $("loadHelp").hidden = !help; $("load").hidden = false; };
  const fail = text => { failed = true; $("stage").classList.add("bad"); $("full").hidden = true; say(text, true); };
  $("retry").onclick = () => location.reload();
  if (!game) {
    document.title = SITE_NAME;
    $("info").hidden = $("retry").hidden = true;
    fail("We couldn't find that game. The link may be wrong, or the game may have moved.");
  } else {
    document.title = `${game.title} - ${SITE_NAME}`;
    $("title").textContent = game.title;
    $("about").textContent = game.about;
    $("controls").textContent = "Controls: " + game.controls;
    $("by").textContent = "Made by " + game.by;
    frame.title = game.title;
    const src = `games/${game.id}/index.html`, online = location.protocol !== "file:";
    say(`Loading ${game.title}...`);
    // Only a hint: the game keeps loading behind it and still opens when it is ready.
    const slow = setTimeout(() => say("This is taking a while. It may still be loading, or your connection may be slow.", true), 25000);
    const broken = () => { clearTimeout(slow); fail(`${game.title} didn't load. Check your connection and try again.`); };
    frame.onload = () => {
      const page = frame.contentDocument; // always empty when opened straight from a folder
      if (failed || (page && page.URL === "about:blank")) return;
      if (online && !page) return broken(); // the browser is showing its own error page
      clearTimeout(slow);
      $("load").hidden = true;
      remember(game);
      frame.contentWindow.focus();
    };
    frame.src = src;
    if (online) fetch(src, { method: "HEAD" }).then(r => { if (!r.ok) broken(); }, () => {}); // a missing page still counts as loaded, so ask
    // Keys pressed while the page (not the game) has focus still reach the game.
    for (const kind of ["keydown", "keyup"]) addEventListener(kind, e => {
      if (failed || e.ctrlKey || e.metaKey || e.altKey || !/^(Space|Arrow|Key[WASD]$)/.test(e.code)) return;
      if (e.code === "Space" && e.target.closest && e.target.closest("a,button")) return;
      e.preventDefault();
      const w = frame.contentWindow;
      w.focus();
      try { w.dispatchEvent(new w.KeyboardEvent(kind, { code: e.code, key: e.key, repeat: e.repeat, cancelable: true })); } catch {} // blocked when opened straight from a folder
    });
    // iPhones have no full screen for pages, so there the game fills the window instead.
    const stage = $("stage"), open = stage.requestFullscreen || stage.webkitRequestFullscreen;
    const fill = on => { stage.classList.toggle("fill", on); document.body.classList.toggle("filled", on); $("exit").hidden = !on; frame.contentWindow.focus(); };
    $("exit").onclick = () => fill(false);
    $("full").onclick = () => {
      if (!open) return fill(true);
      const p = open.call(stage);
      if (p) p.catch(() => fill(true));
      frame.contentWindow.focus();
    };
  }
  // Play next: up to two of the same type, then others. Starts after this game in the list and leaves recent ones for last.
  const at = GAMES.indexOf(game), old = recent();
  const rest = [...GAMES.slice(at + 1), ...GAMES.slice(0, Math.max(at, 0))].sort((a, b) => old.includes(a) - old.includes(b));
  const same = game ? rest.filter(g => g.type === game.type && !old.includes(g)).slice(0, 2) : [];
  grid.append(...[...same, ...rest.filter(g => !same.includes(g))].slice(0, 4).map(g => tile(g)));
} else {
  document.title = SITE_NAME;
  const tiles = new Map(GAMES.map(g => [g, tile(g)])); // made once, so searching does not fetch pictures again
  let type = "All";
  const draw = () => {
    const q = $("search").value.trim().toLowerCase();
    const list = GAMES.filter(g => (type === "All" || g.type === type) && `${g.title} ${g.type} ${g.about}`.toLowerCase().includes(q));
    grid.textContent = ""; grid.append(...list.map((g, i) => { const a = tiles.get(g); a.classList.toggle("big", i === 0); return a; }));
    $("none").textContent = type === "All" ? "No games match that. Try another word." : `No ${type} games match that. Try another word, or choose All.`;
    $("none").hidden = list.length > 0;
    const played = !q && type === "All" ? recent() : [];
    $("recent").hidden = !played.length;
    $("recentGrid").textContent = ""; $("recentGrid").append(...played.map(g => tile(g)));
    if (!q && type === "All") {
      const box = document.createElement("section");
      box.className = "idea";
      box.innerHTML = '<h2>What should we make next?</h2><p>Post your idea and we might build it.</p><a class="btn">Post an idea</a>';
      linkIdeas(box.querySelector("a"));
      grid.append(box);
    }
  };
  for (const t of ["All", ...new Set(GAMES.map(g => g.type))]) {
    const b = document.createElement("button");
    b.textContent = t; b.setAttribute("aria-pressed", t === type);
    b.onclick = () => { type = t; for (const x of $("types").children) x.setAttribute("aria-pressed", x === b); draw(); };
    $("types").append(b);
  }
  $("search").oninput = draw;
  addEventListener("pageshow", e => { if (e.persisted || $("search").value) draw(); }); // going Back can restore the search text
  draw();
}
document.querySelectorAll("[data-idea]").forEach(linkIdeas);
}
