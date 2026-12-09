(function (global) {
  "use strict";
  var KEY = "samadhi-song-queue-v1";
  function create(catalogue, storage) {
    var byId = Object.create(null), ids = [], listeners = [];
    catalogue.forEach(function (song) { byId[song.id] = song; });
    try {
      var saved = JSON.parse(storage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) ids = saved.filter(function (id) { return typeof id === "string" && !!byId[id]; });
    } catch (e) {}
    function save() { try { storage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} }
    function changed() { save(); listeners.forEach(function (fn) { fn(); }); }
    save(); // Drop removed songs from the persisted queue as soon as it is loaded.
    return {
      items: function () { return ids.map(function (id) { return byId[id]; }); },
      add: function (id, next) {
        if (!byId[id]) return false;
        if (next) ids.unshift(id); else ids.push(id);
        changed(); return true;
      },
      takeNext: function () {
        if (!ids.length) return null;
        var song = byId[ids.shift()]; changed(); return song;
      },
      move: function (index, direction) {
        var target = index + direction;
        if (!Number.isInteger(index) || (direction !== -1 && direction !== 1) || index < 0 || index >= ids.length || target < 0 || target >= ids.length) return false;
        var id = ids[index]; ids[index] = ids[target]; ids[target] = id;
        changed(); return true;
      },
      remove: function (index) {
        if (!Number.isInteger(index) || index < 0 || index >= ids.length) return false;
        ids.splice(index, 1); changed(); return true;
      },
      clear: function () { ids = []; changed(); },
      subscribe: function (fn) { listeners.push(fn); fn(); }
    };
  }
  // A queued song has priority only over a forward step. Previous and the
  // existing filter/shuffle fallback are deliberately left to the shared player.
  function forward(model, direction) { return direction > 0 ? model.takeNext() : null; }
  function mount(model, doc, announce) {
    var root = doc.querySelector("[data-songbook]");
    if (!root) return;
    var section = root.querySelector("[data-bk-queue]"), list = root.querySelector("[data-bk-queue-list]");
    if (!section || !list) return;
    function button(text, label, action, index, disabled) {
      var b = doc.createElement("button");
      b.type = "button"; b.className = "bk-queue-button"; b.textContent = text;
      b.setAttribute("aria-label", label); b.setAttribute("data-queue-action", action);
      b.setAttribute("data-queue-index", String(index)); b.disabled = !!disabled;
      return b;
    }
    function render() {
      var items = model.items();
      section.hidden = !items.length; list.textContent = "";
      items.forEach(function (song, i) {
        var li = doc.createElement("li"), title = doc.createElement("span"), actions = doc.createElement("span");
        li.className = "bk-queued-song"; title.className = "bk-queued-title"; title.textContent = song.title; title.dir = "auto";
        actions.className = "bk-queued-actions";
        actions.appendChild(button("↑", "Move " + song.title + " up in queue", "up", i, i === 0));
        actions.appendChild(button("↓", "Move " + song.title + " down in queue", "down", i, i === items.length - 1));
        actions.appendChild(button("×", "Remove " + song.title + " from queue", "remove", i));
        li.appendChild(title); li.appendChild(actions); list.appendChild(li);
      });
    }
    model.subscribe(render);
    root.addEventListener("click", function (event) {
      var add = event.target.closest && event.target.closest("[data-song-queue]");
      if (add) {
        var next = add.getAttribute("data-song-queue") === "next";
        if (model.add(add.getAttribute("data-queue-song"), next)) {
          announce(next ? "Will play next ✓" : "Added to your queue ✓");
          var menu = add.closest(".bk-entry-actions");
          if (menu) { menu.open = false; menu.querySelector("summary").focus({ preventScroll: true }); }
        }
        return;
      }
      var control = event.target.closest && event.target.closest("[data-queue-action]");
      if (!control) return;
      var action = control.getAttribute("data-queue-action"), index = Number(control.getAttribute("data-queue-index"));
      if (action === "clear") model.clear();
      else if (action === "remove") model.remove(index);
      else model.move(index, action === "up" ? -1 : 1);
      var target = action === "up" ? index - 1 : action === "down" ? index + 1 : index;
      var row = list.children[Math.min(Math.max(0, target), list.children.length - 1)];
      var focus = row ? row.querySelector('button:not(:disabled)') : root.querySelector("[data-bk-list-head]");
      if (focus) focus.focus({ preventScroll: true });
    });
  }
  global.SamadhiSongQueue = { KEY: KEY, create: create, forward: forward, mount: mount };
})(typeof window !== "undefined" ? window : globalThis);
