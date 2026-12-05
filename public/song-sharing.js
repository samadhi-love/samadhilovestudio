// Enhances the Share your song form: checks, upload progress, JSON reply. Without JS the form posts natively.
(function () {
  "use strict";
  var form = document.querySelector("[data-share-form]");
  if (!form || !window.FormData || !window.XMLHttpRequest) return;
  var err = form.querySelector("[data-share-error]"), prog = form.querySelector("[data-share-progress]"),
    bar = form.querySelector("[data-share-bar]"), stage = form.querySelector("[data-share-stage]"), btn = form.querySelector("button[type=submit]");
  var MB = 1024 * 1024;
  function fail(t) { err.textContent = t; err.hidden = false; prog.hidden = true; btn.disabled = false; err.focus && err.setAttribute("tabindex", "-1"); err.focus(); }
  function check() {
    var title = form.elements.title.value.trim(), name = form.elements.name.value.trim(), f = form.elements.audio.files[0];
    if (!title) return "Please give your song a title.";
    if (!form.elements.genre.value) return "Please choose a kind of song.";
    if (!name) return "Please add your name.";
    if (name.length > 100) return "Your name can be up to 100 characters.";
    if (form.elements.note.value.length > 500) return "The note can be up to 500 characters.";
    var em = form.elements.email.value.trim(); if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return "That email does not look right. You can leave it empty.";
    if (!f) return "Please choose the recording.";
    var n = f.name.toLowerCase();
    if (/\.mp3$/.test(n)) { if (f.size > 30 * MB) return "MP3 files can be up to 30 MB."; }
    else if (/\.wav$/.test(n)) { if (f.size > 150 * MB) return "WAV files can be up to 150 MB."; }
    else return "Please choose an MP3 or WAV file.";
    if (!form.elements.rights.checked) return "Please confirm the song is yours to share.";
    return "";
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    err.hidden = true;
    var problem = check(); if (problem) return fail(problem);
    btn.disabled = true; prog.hidden = false; bar.value = 0; stage.textContent = "Sending your song…";
    var x = new XMLHttpRequest();
    x.open("POST", form.getAttribute("action"));
    x.setRequestHeader("Accept", "application/json");
    x.setRequestHeader("X-Song-Token", form.elements.token.value);
    x.upload.onprogress = function (p) { if (p.lengthComputable) { bar.value = Math.round(p.loaded / p.total * 100); stage.textContent = "Sending your song… " + bar.value + "%"; } };
    x.upload.onload = function () { bar.value = 100; stage.textContent = "Received. Preparing it…"; };
    x.onload = function () {
      var r = null; try { r = JSON.parse(x.responseText); } catch (e) {}
      if (r && r.ok) { stage.textContent = "Thank you."; location.href = r.redirect || "/music/share/thanks"; return; }
      if (r && r.token) form.elements.token.value = r.token;
      fail((r && r.error) || "Your song could not be sent just now. Please try again.");
    };
    x.onerror = function () { fail("The connection was lost. Please try again."); };
    x.send(new FormData(form));
  });
})();
