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

function tile(game, big) {
  const a = document.createElement("a"), img = new Image(), name = document.createElement("b");
  a.className = big ? "tile big" : "tile";
  a.href = "play.html?game=" + encodeURIComponent(game.id);
  img.alt = ""; img.src = `games/${game.id}/thumb.svg`;
  const kinds = ["jpg", "png"]; // a picture can be thumb.svg, thumb.jpg or thumb.png
  img.onerror = () => { const kind = kinds.shift(); if (kind) img.src = `games/${game.id}/thumb.${kind}`; else img.remove(); };
  name.textContent = game.title;
  a.append(img, name);
  return a;
}

if (frame) {
  const game = GAMES.find(g => g.id === new URLSearchParams(location.search).get("game"));
  if (!game) location.replace("index.html");
  else {
    document.title = `${game.title} - ${SITE_NAME}`;
    $("title").textContent = game.title;
    $("about").textContent = game.about;
    $("controls").textContent = "Controls: " + game.controls;
    $("by").textContent = "Made by " + game.by;
    frame.title = game.title;
    frame.onload = () => frame.contentWindow.focus();
    frame.src = `games/${game.id}/index.html`;
    // Keys pressed while the page (not the game) has focus still reach the game.
    for (const kind of ["keydown", "keyup"]) addEventListener(kind, e => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^(Space|Arrow|Key[WASD]$)/.test(e.code)) return;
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
    grid.append(...GAMES.filter(g => g !== game).map(g => tile(g)));
  }
} else {
  document.title = SITE_NAME;
  let type = "All";
  const draw = () => {
    const q = $("search").value.trim().toLowerCase();
    const list = GAMES.filter(g => (type === "All" || g.type === type) && `${g.title} ${g.type} ${g.about}`.toLowerCase().includes(q));
    grid.textContent = ""; grid.append(...list.map((g, i) => tile(g, i === 0)));
    $("none").hidden = list.length > 0;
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
  addEventListener("pageshow", draw); // going Back can restore the search text
  draw();
}
document.querySelectorAll("[data-idea]").forEach(linkIdeas);
}
