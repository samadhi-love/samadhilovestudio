// Loaded only by the offline-render runner, never by the website.
(function (G) {
  "use strict";
  const frequencies = [30, 230, 910, 3600, 18000];
  const start = 0.8; // >13 time constants of the production 60 ms gain smoothing.
  function fixture(ctx, kind, amplitude = 0.1, frequency = 910) {
    const buffer = ctx.createBuffer(2, Math.round(ctx.sampleRate * (kind === "sine" ? 2.8 : 2)), ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = Math.round(start * ctx.sampleRate); i < data.length; i++) {
        const t = i / ctx.sampleRate - start;
        if (kind === "impulse") {
          if (i === Math.round(start * ctx.sampleRate)) data[i] = amplitude;
        } else if (t < (kind === "sine" ? 1.8 : 0.8)) {
          // The bounded sum is fixture synthesis, not clipping/normalizing output.
          const tones = kind === "sine" ? [frequency] : frequencies;
          const level = channel ? 0.7 : 1, phase = channel ? 0.37 : 0;
          data[i] = level * amplitude * tones.reduce((sum, f) => sum + Math.cos(2 * Math.PI * f * t + phase), 0) / tones.length;
        }
      }
    }
    return buffer;
  }
  async function render({ rate = 48000, gains = [0, 0, 0, 0, 0], spacious = false,
    kind = "multitone", amplitude = 0.1, frequency = 910, direct = false, changeSpace = false } = {}) {
    const ctx = new OfflineAudioContext(2, Math.round(rate * (kind === "sine" ? 4.4 : 3.6)), rate);
    const source = ctx.createBufferSource();
    source.buffer = fixture(ctx, kind, amplitude, frequency);
    let engine;
    if (direct) source.connect(ctx.destination);
    else {
      // Only adapt the input binding: every gain, filter, convolver, compressor,
      // connection, room impulse and automation call comes from production Engine.
      ctx.createMediaElementSource = () => source;
      engine = new G.SamadhiSound.Engine({}, function () { return ctx; });
      if (!engine.init() || engine.bypassed || !engine.n.limiter)
        throw new Error("Production graph failed to initialize with a real compressor");
      engine.set({ gains, spacious });
    }
    source.start();
    if (changeSpace) {
      // Suspend exactly on a render quantum while the source is still sounding.
      const suspended = ctx.suspend(1.2);
      const rendering = ctx.startRendering();
      await suspended;
      engine.set({ gains, spacious: !spacious });
      await ctx.resume();
      return { buffer: await rendering, input: source.buffer };
    }
    return { buffer: await ctx.startRendering(), input: source.buffer };
  }
  function stats(data, rate, from = 0, to = data.length / rate) {
    let peak = 0, energy = 0, nonFinite = 0, over = 0;
    const a = Math.round(from * rate), b = Math.min(data.length, Math.round(to * rate));
    for (let i = a; i < b; i++) {
      const x = data[i];
      if (!Number.isFinite(x)) nonFinite++;
      peak = Math.max(peak, Math.abs(x)); energy += x * x;
      if (Math.abs(x) > 1) over++;
    }
    return { peak, rms: Math.sqrt(energy / (b - a)), nonFinite, over };
  }
  function spectrum(data, rate) {
    // Coherent 0.4 s window: all five frequencies have integer cycle counts.
    const a = Math.round(1.1 * rate), n = Math.round(0.4 * rate);
    return frequencies.map(f => {
      let re = 0, im = 0;
      for (let j = 0; j < n; j++) {
        re += data[a + j] * Math.cos(2 * Math.PI * f * j / rate);
        im += data[a + j] * Math.sin(2 * Math.PI * f * j / rate);
      }
      return 2 * Math.hypot(re, im) / n;
    });
  }
  function sineResidual(data, rate, f = 910) {
    // The room impulse lasts 1.6 s. Measure near its settled end, rather
    // than labeling the intentionally growing reverb envelope as distortion.
    const a = Math.round(2.1 * rate), n = Math.round(0.4 * rate);
    let re = 0, im = 0, error = 0;
    for (let j = 0; j < n; j++) {
      re += data[a + j] * Math.cos(2 * Math.PI * f * j / rate);
      im += data[a + j] * Math.sin(2 * Math.PI * f * j / rate);
    }
    re *= 2 / n; im *= 2 / n;
    for (let j = 0; j < n; j++) {
      const ideal = re * Math.cos(2 * Math.PI * f * j / rate) + im * Math.sin(2 * Math.PI * f * j / rate);
      error += (data[a + j] - ideal) ** 2;
    }
    return Math.sqrt(error / n) / (Math.hypot(re, im) / Math.SQRT2);
  }
  G.SoundOffline = { render, stats, spectrum, sineResidual, frequencies, start };
})(window);
