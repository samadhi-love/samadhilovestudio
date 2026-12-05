// Shared owner/guest uploader. Only small form metadata goes to the website.
// Audio goes directly to App Storage in 4 MiB resumable requests.
(function () {
  "use strict";
  var CHUNK = 4 * 1024 * 1024, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var memoryCache = Object.create(null);
  var videoKinds = ["mp4", "mov", "webm", "mkv", "m4v", "avi", "3gp"];
  var audioKinds = ["mp3", "wav", "wave", "m4a", "aac", "flac", "ogg", "oga", "opus", "aiff", "aif", "aifc", "wma", "m4b"];
  function checkFile(file, purpose) {
    var kind = file && /\.([a-z0-9]+)$/i.exec(file.name || "");
    kind = kind ? kind[1].toLowerCase() : "";
    var limit = purpose === "cover" ? (["mp4", "webm", "gif", "webp"].indexOf(kind) >= 0 ? 50 : 0)
      : videoKinds.indexOf(kind) >= 0 ? 500 : audioKinds.indexOf(kind) >= 0 ? (kind === "mp3" ? 30 : 150) : 0;
    if (!limit) return "Choose " + (purpose === "cover" ? "an MP4, WebM, GIF or animated WebP cover." : "a common audio or video file (MP3, WAV, M4A, AAC, FLAC, OGG, AIFF, WMA, MP4, MOV, WebM or MKV).");
    if (!file.size) return "This file is empty. Please choose another file.";
    return file.size > limit * 1024 * 1024 ? "This " + (purpose === "cover" ? "animated cover" : kind.toUpperCase()) + " file is too large. The limit is " + limit + " MB." : "";
  }
  function failure(message, retryable, reset) { var e = new Error(message); e.retryable = retryable; e.reset = reset; return e; }
  function cacheRead(key) { if (memoryCache[key]) return memoryCache[key]; try { return JSON.parse(sessionStorage.getItem(key)) || null; } catch (_) { return null; } }
  function cacheWrite(key, value) { if (value) memoryCache[key] = value; else delete memoryCache[key]; try { if (value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key); } catch (_) {} }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    if (window.crypto && crypto.getRandomValues) return Array.from(crypto.getRandomValues(new Uint8Array(24))).map(function (n) { return n.toString(16).padStart(2, "0"); }).join("");
    throw failure("Please use a current browser with a secure HTTPS connection to upload recordings.", false);
  }
  function request(method, url, body, headers, progress, direct) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, url);
      x.timeout = 120000;
      if (!direct) x.setRequestHeader("Accept", "application/json");
      Object.keys(headers || {}).forEach(function (key) { x.setRequestHeader(key, headers[key]); });
      if (progress && x.upload) x.upload.onprogress = function (e) { if (e.lengthComputable) progress(e.loaded); };
      x.onerror = x.ontimeout = function () { reject(failure("The connection was interrupted. Press Upload again to resume, without resending completed chunks.", true)); };
      x.onload = function () {
        if (direct) return resolve({ status: x.status, range: x.getResponseHeader("Range") });
        var data;
        try { data = JSON.parse(x.responseText); } catch (_) {}
        if (x.status >= 200 && x.status < 300 && data && data.ok) return resolve(data);
        var msg = data && data.error;
        if (!msg) msg = x.status === 401 ? "Your sign-in expired. Sign in again in another tab, then retry to resume."
          : x.status === 413 ? "The picture or form was too large. Choose a smaller cover picture; your audio is kept separately."
          : "The server could not respond just now. Press Upload again to resume.";
        reject(failure(msg, data && typeof data.retryable === "boolean" ? data.retryable : x.status === 0 || x.status >= 500, x.status === 404 || x.status === 410));
      };
      x.send(body);
    });
  }
  async function retry(fn, notify) {
    for (var attempt = 0; ; attempt++) {
      try { return await fn(); }
      catch (e) {
        if (!e.retryable || attempt >= 3) throw e;
        if (notify) notify("Connection interrupted. Retrying and checking saved progress…");
        await wait(Math.min(8000, 1000 * Math.pow(2, attempt)));
      }
    }
  }
  async function fingerprint(file) {
    var base = file.name + "|" + file.size + "|" + file.lastModified;
    if (window.crypto && crypto.subtle) {
      var sample = new Blob([file.slice(0, 65536), file.slice(Math.max(65536, file.size - 65536))]);
      var hash = await crypto.subtle.digest("SHA-256", await sample.arrayBuffer());
      base += "|" + Array.from(new Uint8Array(hash)).map(function (v) { return v.toString(16).padStart(2, "0"); }).join("");
    }
    return base;
  }
  function received(response, total) {
    if (response.status === 200 || response.status === 201) return total;
    if (response.status === 308) {
      var match = /^bytes=0-(\d+)$/.exec(response.range || "");
      return match ? Number(match[1]) + 1 : 0;
    }
    if (response.status === 404 || response.status === 410) throw failure("This upload expired. Press Upload again to start a fresh upload.", false, true);
    if (response.status === 413) throw failure("Storage rejected this file's size. Check the file limit shown on the form and try again.", false, true);
    throw failure("Storage could not receive the next part. Press Upload again to resume.", response.status === 0 || response.status >= 500 || response.status === 429);
  }
  async function transfer(file, uri, notify) {
    var offset = 0;
    async function status() {
      return received(await request("PUT", uri, null, { "Content-Range": "bytes */" + file.size }, null, true), file.size);
    }
    offset = await retry(status, function (s) { notify(offset, file.size, s); });
    var stalls = 0;
    while (offset < file.size) {
      var start = offset, end = Math.min(file.size, start + CHUNK);
      try {
        var r = await request("PUT", uri, file.slice(start, end), {
          "Content-Type": "application/octet-stream", "Content-Range": "bytes " + start + "-" + (end - 1) + "/" + file.size,
        }, function (n) { notify(Math.min(file.size, start + n), file.size, "Uploading"); }, true);
        offset = received(r, file.size);
        if (offset <= start) throw failure("Storage has not acknowledged the next part yet.", true);
        stalls = 0;
        notify(offset, file.size, "Uploading");
      } catch (error) {
        if (!error.retryable || ++stalls > 4) throw error;
        notify(start, file.size, "Connection interrupted. Resuming from the last saved part…");
        await wait(Math.min(8000, Math.pow(2, stalls) * 1000));
        offset = await retry(status, function (s) { notify(start, file.size, s); });
      }
    }
  }
  window.SongUpload = {
    checkFile: checkFile,
    upload: async function (fd, options) {
      var file = fd.get("audio"), cacheKey, notify = options.progress || function () {};
      try {
        var invalid = checkFile(file, options.purpose);
        if (invalid) throw failure(invalid, false);
        var mark = await fingerprint(file);
        cacheKey = "song-upload-v1|" + options.prefix + "|" + (options.purpose === "cover" ? "cover|" : "") + mark;
        var cached = cacheRead(cacheKey) || { uploadKey: uuid() };
        cacheWrite(cacheKey, cached);
        var start = new FormData();
        fd.forEach(function (value, key) { if (key !== "audio" && key !== "uploadKey") start.append(key, value); });
        start.set("audioMeta", JSON.stringify({ filename: file.name, size: file.size, purpose: options.purpose || "song", fingerprint: mark, uploadKey: cached.uploadKey }));
        var headers = fd.get("token") ? { "X-Song-Token": fd.get("token") } : {};
        var api = function (action, body) {
          var h = Object.assign({}, headers);
          if (!(body instanceof FormData)) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
          return retry(function () { return request("POST", options.prefix + "/" + action, body, h); },
            function (s) { notify(0, file.size, s); });
        };
        notify(0, file.size, "Preparing a secure resumable upload…");
        var state = await api("start", start);
        cached.id = state.id; cacheWrite(cacheKey, cached);
        while (state.state === "creating") { await wait(1500); state = await api("start", start); }
        if (state.state === "receiving" || state.state === "failed") {
          if (state.state === "failed" && state.retryable === false) throw failure(state.error, false, true);
          // Failed conversion retries reuse stored bytes; failed network uploads resume.
          if (state.uri) await transfer(file, state.uri, notify);
        }
        if (state.state !== "complete") {
          notify(file.size, file.size, "Converting…", true);
          var began = Date.now();
          do {
            state = await api("finish", { id: state.id });
            if (state.state === "failed") throw failure(state.error, state.retryable, state.retryable === false);
            if (state.state !== "complete") {
              if (Date.now() - began > 20 * 60 * 1000) throw failure("Preparing the recording is taking longer than expected. Press Upload again to continue checking; do not upload another copy.", true);
              await wait(2000);
            }
          } while (state.state !== "complete");
        }
        cacheWrite(cacheKey, null);
        notify(file.size, file.size, "Ready");
        return { ok: true, data: { ok: true, ...(state.result || {}) } };
      } catch (error) {
        if (error.reset && cacheKey) cacheWrite(cacheKey, null);
        return { ok: false, error: error.message || "The upload paused. Press Upload again to resume." };
      }
    },
  };
})();
