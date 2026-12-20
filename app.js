"use strict";

const view = document.getElementById("view");
const homeBtn = document.getElementById("homeBtn");
let current = null, activeId = null, gameTime = null, stopStageMotion = null;

function destroyCurrent() {
  removeSetup();
  removePause();
  if (stopStageMotion) stopStageMotion();
  stopStageMotion = null;
  if (current && typeof current.destroy === "function") current.destroy();
  current = null;
  if (gameTime) gameTime.destroy();
  gameTime = null;
}

function art(id) {
  const image = h("span", { class: "game-art", "aria-hidden": "true" });
  image.innerHTML = illustration(id);
  return image;
}
function showHome() {
  destroyCurrent(); activeId = null;
  sound.setScene("home");
  delete document.body.dataset.game;
  document.body.classList.add("on-home");
  view.className = "home";
  const grid = h("div", { class: "catalog-grid" });
  window.GAMES.filter(g=>catalogFilter==="all"||(gameProfiles[g.id]?.teams||[]).includes(Number(catalogFilter))).forEach(g => {
    const tile = h("button", { class: "catalog-tile", "data-game": g.id, onclick: () => nav(g.id) },
      art(g.id), h("span", { class: "card-title" }, g.name));
    tile.style.setProperty("--card-color", (gameArt[g.id] || gameArt.orbit)[0]);
    grid.append(tile);
  });
  view.replaceChildren(catalogFilters(id=>{catalogFilter=id;showHome();}),grid);
}
function showGame(id, useCurrentOptions = false) {
  const g = window.GAMES.find(x => x.id === id);
  if (!g) return showHome();
  destroyCurrent(); activeId = id;
  sound.setScene(id);
  document.body.classList.remove("on-home");
  document.body.dataset.game = id;
  view.className = "game";
  const root = h("section", { class: "game-wrap" });
  view.replaceChildren(root);
  const decor = stageDecor(id);
  if (decor) { root.classList.add("decorated-stage"); root.append(decor); }
  stopStageMotion = installStageMotion(root);
  const launch=()=>{
    gameTime = gameClock();
    current = g.mount(root, { goHome: () => nav(null) }) || {};
    installPause(id, current, gameTime);
  };
  if(useCurrentOptions)launch();else setupGame(id,launch);
}
function nav(id) {
  if (id === activeId) return;
  history.pushState({ id }, "", id ? "#" + id : location.pathname + location.search);
  if (id) showGame(id); else showHome();
  // Entrance/exit stings stay gentle; players found the old ones too loud.
  sound.play(id ? "open" : "close", {ui:true,level:id?.14:.11,rate:id?1.03:.97});
  window.scrollTo(0, 0);
}
homeBtn.addEventListener("click", () => {
  if (activeId) nav(null); else sound.play("click");
});
homeBtn.addEventListener("keydown", e => e.stopPropagation());
window.addEventListener("popstate", e => {
  const id = e.state && e.state.id;
  if (id) showGame(id); else showHome();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && activeId) nav(null);
});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
}
const initialId = location.hash.slice(1);
history.replaceState({ id: window.GAMES.some(g => g.id === initialId) ? initialId : null }, "");
if (window.GAMES.some(g => g.id === initialId)) showGame(initialId); else showHome();
