// Owner Songs: confirm deletes, and upload songs one file per request with progress.
(function () {
  "use strict";
  var MiB = 1024 * 1024;
  var LIMITS = { mp3: 30 * MiB, wav: 150 * MiB, cover: 12 * MiB };

  document.querySelectorAll("form[data-song-confirm]").forEach(function (f) {
    f.addEventListener("submit", function (ev) { if (!window.confirm(f.getAttribute("data-song-confirm"))) ev.preventDefault(); });
  });

  function kindOf(file) {
    var n = file.name.toLowerCase();
    if (/\.mp3$/.test(n) || file.type === "audio/mpeg" || file.type === "audio/mp3") return "mp3";
    if (/\.wav$/.test(n) || /audio\/(x-)?wav|audio\/wave/.test(file.type)) return "wav";
    return "";
  }
  function titleFrom(name) { return name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "Untitled song"; }
  function mb(n) { return (n / MiB).toFixed(1) + " MB"; }

  document.querySelectorAll("form[data-song-form]").forEach(function (form) {
    var mode = form.getAttribute("data-song-form");
    var errBox = form.querySelector("[data-song-error]");
    var progress = form.querySelector("[data-song-progress]");
    var listEl = form.querySelector("[data-song-files]");
    var audioIn = form.querySelector("[data-song-audio]");
    var coverIn = form.querySelector("[data-song-cover]");
    var animationIn = form.querySelector("[data-song-animation]");
    var titleIn = form.querySelector("[data-song-title]");
    var preparedAnimation = null;
    var done = {}; // file key -> true, so succeeded files are never sent twice
    var uploadKeys = {};
    var busy = false;
    if (audioIn && titleIn) audioIn.addEventListener("change", function () {
      titleIn.required = false;
    });

    function key(f) { return f.name + "|" + f.size + "|" + f.lastModified; }
    function showError(t) { errBox.textContent = t; errBox.hidden = !t; if (t) errBox.focus && errBox.setAttribute("tabindex", "-1"); }
    function lock(on) {
      busy = on;
      form.querySelectorAll("input, select, textarea, button").forEach(function (el) { if (el.type !== "hidden") el.disabled = on; });
      form.setAttribute("aria-busy", on ? "true" : "false");
    }
    function check() {
      var genre = form.elements.genre && form.elements.genre.value;
      if (mode !== "replace" && !genre) return "Please choose a genre.";
      if (coverIn && coverIn.files[0]) {
        var c = coverIn.files[0];
        if (!/^image\/(jpeg|png|webp)$/.test(c.type)) return "The cover must be a JPG, PNG or WebP picture.";
        if (c.size > LIMITS.cover) return "The cover is " + mb(c.size) + "; please choose one under 12 MB.";
      }
      if (animationIn && animationIn.files[0]) {
        if (!window.SongUpload) return "Refresh this page to load the resumable uploader.";
        var animationProblem = window.SongUpload.checkFile(animationIn.files[0], "cover");
        if (animationProblem) return animationProblem;
      }
      if (mode === "edit") { if (!titleIn.value.trim()) return "Please give the song a title."; return ""; }
      var files = audioIn ? Array.prototype.slice.call(audioIn.files) : [];
      if (!files.length) return "Please choose at least one audio or video recording.";
      for (var i = 0; i < files.length; i++) {
        if (window.SongUpload) { var fileProblem = window.SongUpload.checkFile(files[i]); if (fileProblem) return files[i].name + ": " + fileProblem; }
      }
      return "";
    }

    function send(fd, row) {
      if (row && !window.SongUpload) return Promise.resolve({ ok: false, error: "The resumable uploader did not load. Refresh this page before trying again; no recording was sent." });
      if (row && window.SongUpload) {
        return window.SongUpload.upload(fd, {
          prefix: "/owner/songs/uploads",
          progress: function (loaded, total, message, preparing) {
            var bar = row.querySelector("progress"), stage = row.querySelector(".stage");
            if (preparing) bar.removeAttribute("value");
            else { bar.max = total; bar.value = loaded; }
            stage.textContent = message === "Uploading" ? "Uploading " + Math.round(loaded / total * 100) + "% (" + mb(loaded) + " of " + mb(total) + ")" : message;
          },
        });
      }
      return new Promise(function (resolve) {
        var x = new XMLHttpRequest();
        x.open("POST", form.action);
        x.setRequestHeader("Accept", "application/json");
        x.withCredentials = true;
        var bar = row && row.querySelector("progress"), stage = row && row.querySelector(".stage");
        if (x.upload && row) {
          x.upload.onprogress = function (e) {
            if (e.lengthComputable) { bar.max = e.total; bar.value = e.loaded; stage.textContent = "Uploading " + Math.round(e.loaded / e.total * 100) + "% (" + mb(e.loaded) + " of " + mb(e.total) + ")"; }
          };
          x.upload.onload = function () { bar.removeAttribute("value"); stage.textContent = "Converting and saving…"; };
        }
        x.onload = function () {
          var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
          if (x.status >= 200 && x.status < 300 && j && j.ok) resolve({ ok: true, data: j });
          else resolve({ ok: false, error: (j && j.error) || (x.status === 413 ? "The file was too large for the server." : x.status === 401 ? "Please sign in again (open the owner page in a new tab), then try again." : "The server could not save it (" + x.status + ").") });
        };
        x.onerror = function () { resolve({ ok: false, error: "The connection was lost. Please check your internet and try again." }); };
        x.ontimeout = x.onerror;
        x.send(fd);
      });
    }

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (busy) return;
      var problem = check();
      if (problem) { showError(problem); return; }
      showError("");
      if (mode === "edit") return saveEdit();
      upload();
    });

    async function animationUpload(fd) {
      fd.delete("animatedCover"); // Never send a 50 MB cover through the website request.
      if (!animationIn || !animationIn.files[0]) return;
      var file = animationIn.files[0], mark = key(file);
      if (!preparedAnimation || preparedAnimation.key !== mark) {
        progress.hidden = false;
        var row = document.createElement("li"); row.className = "owner-songs-file";
        var label = document.createElement("strong"); label.textContent = "Animated cover: " + file.name;
        var bar = document.createElement("progress"); bar.max = 100; bar.value = 0;
        var stage = document.createElement("span"); stage.className = "stage";
        row.appendChild(label); row.appendChild(bar); row.appendChild(stage); listEl.prepend(row);
        var media = new FormData(); media.set("audio", file, file.name);
        var result = await window.SongUpload.upload(media, { prefix: "/owner/songs/uploads", purpose: "cover",
          progress: function (loaded, total, message, preparing) {
            if (preparing) bar.removeAttribute("value"); else { bar.max = 100; bar.value = Math.round(loaded / total * 100); }
            stage.textContent = message === "Uploading" ? "Uploading… " + Math.round(loaded / total * 100) + "%" : message;
          } });
        if (!result.ok) { row.classList.add("is-failed"); stage.textContent = result.error; throw new Error(result.error); }
        row.classList.add("is-done");
        preparedAnimation = { key: mark, id: result.data.uploadId };
      }
      fd.set("animatedUploadId", preparedAnimation.id);
    }
    async function saveEdit() {
      var fd = new FormData(form);
      lock(true);
      try { await animationUpload(fd); } catch (error) { lock(false); showError(error.message); return; }
      send(fd, null).then(function (r) {
        lock(false);
        if (r.ok) location.href = "/owner/songs?done=" + encodeURIComponent("Song saved.");
        else showError(r.error);
      });
    }

    async function upload() {
      var files = Array.prototype.slice.call(audioIn.files);
      var batch = files.length > 1;
      var base = new FormData(form); // snapshot of the owner's typed metadata
      listEl.innerHTML = "";
      progress.hidden = false;
      var rows = files.map(function (f) {
        var li = document.createElement("li"); li.className = "owner-songs-file";
        var name = document.createElement("strong"); name.textContent = f.name;
        var p = document.createElement("progress"); p.max = 1; p.value = 0;
        var s = document.createElement("span"); s.className = "stage";
        if (done[key(f)]) { li.classList.add("is-done"); s.textContent = "Already saved"; p.value = 1; } else s.textContent = "Waiting";
        li.appendChild(name); li.appendChild(p); li.appendChild(s); listEl.appendChild(li);
        return li;
      });
      lock(true);
      try { await animationUpload(base); } catch (error) { lock(false); showError(error.message); return; }
      var failed = [], saved = 0, i = 0;
      (function nextFile() {
        if (i >= files.length) return finish();
        var f = files[i], row = rows[i]; i++;
        if (done[key(f)]) { saved++; return nextFile(); }
        var fd = new FormData();
        base.forEach(function (v, k) { if (k !== "audio" && !(v instanceof File)) fd.append(k, v); });
        fd.set("title", batch ? titleFrom(f.name) : (base.get("title") || "").toString().trim());
        if (batch || !(base.get("title") || "").toString().trim()) fd.set("titleSource", "filename");
        if (!uploadKeys[key(f)]) uploadKeys[key(f)] = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2);
        fd.set("uploadKey", uploadKeys[key(f)]);
        if (coverIn && coverIn.files[0]) fd.append("cover", coverIn.files[0]);
        fd.append("audio", f, f.name);
        send(fd, row).then(function (r) {
          var st = row.querySelector(".stage"), pr = row.querySelector("progress");
          if (r.ok) { done[key(f)] = true; saved++; row.classList.add("is-done"); pr.max = 1; pr.value = 1; st.textContent = "Ready"; }
          else { failed.push(f.name + ": " + r.error); row.classList.add("is-failed"); st.textContent = "Not saved: " + r.error; }
          nextFile();
        });
      })();
      function finish() {
        lock(false);
        if (!failed.length) {
          location.href = "/owner/songs?done=" + encodeURIComponent(mode === "replace" ? "Recording replaced. Song details, plays and likes kept." : saved + " song" + (saved === 1 ? "" : "s") + " added.");
          return;
        }
        showError((saved ? saved + " saved already (they will not be sent again). " : "") + failed.length + " not saved — " + failed.join(" | ") + ". Press Upload to try the ones that failed again.");
      }
    }
  });
})();
