// Enhances the Share your song form: checks, upload progress, JSON reply. Without JS the form posts natively.
(function () {
  "use strict";
  var form = document.querySelector("[data-share-form]");
  if (!form || !window.FormData || !window.XMLHttpRequest) return;
  var err = form.querySelector("[data-share-error]"), prog = form.querySelector("[data-share-progress]"),
    bar = form.querySelector("[data-share-bar]"), stage = form.querySelector("[data-share-stage]"), btn = form.querySelector("button[type=submit]");
  var MB = 1024 * 1024;
  function fail(t) { err.textContent = t; err.hidden = false; btn.disabled = false; err.focus && err.setAttribute("tabindex", "-1"); err.focus(); }
  function check() {
    var title = form.elements.title.value.trim(), name = form.elements.name.value.trim(), f = form.elements.audio.files[0];
    if (!title) return "Please give your song a title.";
    if (!form.elements.genre.value) return "Please choose a kind of song.";
    if (!name) return "Please add your name.";
    if (name.length > 100) return "Your name can be up to 100 characters.";
    if (form.elements.note.value.length > 500) return "The note can be up to 500 characters.";
    var em = form.elements.email.value.trim(); if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return "That email does not look right. You can leave it empty.";
    if (!f) return "Please choose the recording.";
    if (window.SongUpload) { var fileProblem = window.SongUpload.checkFile(f); if (fileProblem) return fileProblem; }
    if (!form.elements.rights.checked) return "Please confirm the song is yours to share.";
    return "";
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    err.hidden = true;
    var problem = check(); if (problem) return fail(problem);
    btn.disabled = true; prog.hidden = false; bar.value = 0; stage.textContent = "Sending your song…";
    if (window.SongUpload) {
      return window.SongUpload.upload(new FormData(form), {
        prefix: "/music/share/uploads",
        progress: function (loaded, total, message, preparing) {
          if (preparing) bar.removeAttribute("value");
          else { bar.max = 100; bar.value = Math.round(loaded / total * 100); }
          stage.textContent = message === "Uploading" ? "Sending your song… " + Math.round(loaded / total * 100) + "%" : message;
        },
      }).then(function (r) {
        if (r.ok) location.href = r.data.redirect || "/music/share/thanks";
        else fail(r.error);
      });
    }
    fail("The resumable uploader did not load. Refresh this page before trying again; no recording was sent.");
  });
})();
