# Offline sound rendering checks

Run from the workspace root:

```sh
pnpm --filter @workspace/scripts test:sound
```

The runner uses the scripts workspace's existing Playwright dependency. Install
its matching browser once with `pnpm --filter @workspace/scripts exec playwright
install chromium` if needed. To use an existing Chromium installation instead:

```sh
SOUND_CHROMIUM_PATH="$(command -v chromium)" pnpm --filter @workspace/scripts test:sound
```

A missing browser or unsupported OfflineAudioContext fails the command; it does
not silently skip tests. No running website, login, audio device, paid service,
downloaded recording or owner data is needed. The runner blocks network requests.
It loads the current `public/songs.js` directly, not a duplicate implementation
of the effects. Only `createMediaElementSource` is adapted to return a locally
generated buffer source, because OfflineAudioContext cannot consume a media
element. The five filters, preamp, stereo room impulse, dry/wet paths, bypass
path, compressor and parameter smoothing are the production code and real
browser nodes. No production sound settings are changed by this work.

The existing fast fake-node tests remain separate:

```sh
node --test samadhilovestudio/tests/song-sound.test.js samadhilovestudio/tests/home-song-sound.test.js
```

## Fixtures and measurements

- Both 44,100 and 48,000 Hz; stereo floating-point output, inspected in both
  channels without clipping, limiting, normalizing, encoding or discarding
  transient peaks. The input starts at 0.8 s, allowing more than 13 production
  gain-smoothing time constants before the first sample.
- A coherent multitone at 30, 230, 910, 3,600 and 18,000 Hz measures all five
  response regions. Low-level input has a maximum possible sum of 0.1. Complex
  sine/cosine projections over 0.4 s measure amplitude independently of phase.
- Loud fixtures use 0.99 peak: five separate sines (one per response region),
  a phase-aligned multitone, and an abrupt impulse. All six presets plus all
  +12 dB, all -12 dB and both alternating ±12 dB patterns are rendered with
  Spacious both off and on: **280 loud renders** across both sample rates.
  Sine/multitone stereo channels have different levels and phases, making
  accidental crossfeed or channel substitution detectable in the Flat check.
- Sines last 1.8 s and render through the entire room tail. Sine residual
  energy is measured late (2.1–2.5 s) after room startup has substantially
  settled. It fits one fundamental and measures the remaining RMS energy:
  a distortion-plus-modulation regression bound, not a perceptual listening
  test or a pure harmonic-only THD measurement.
- A 0.1 impulse measures room onset, early/middle/late decay, stereo
  decorrelation, determinism, and absence of any room tail when disabled.
  Separate real offline suspend/resume renders toggle Spacious in both
  directions while a sine continues, checking for gaps or abnormal steps.
- An intentionally over-unity **direct-path negative control** must retain its
  raw 1.25 impulse peak and be reported as overloaded. It is not part of the
  production safety matrix; it proves the harness cannot hide clipping.

## Tolerances

These are regression limits for this synthetic corpus, not a guarantee for every
recording, arbitrary gain-change timing, all browser engines or reconstructed
analog/intersample peaks.

| Measurement | Limit and rationale |
| --- | --- |
| Flat vs direct at 0.5 input | Gain within 0.25 dB, raw maximum sample error ≤0.015, scalar-fit residual ≤0.00002 per channel. Chromium's compressor adds about 0.205 dB makeup gain even below the knee; requiring bit identity would misdescribe the real graph. Both the raw error and measured gain remain asserted and reported, not normalized away. |
| Compressor lookahead | Derive from a separate impulse; allow 0–10 ms. Observed ~6 ms. This removes timing offset only, not output gain. |
| Preset frequency response | Flat within 0.25 dB of unity; non-Flat within 0.5 dB of the fixed approximate targets below, including the preamp. Allows shelf rolloff, overlapping filters, sample-rate warping and the compressor's small makeup gain; still catches missing/reversed bands or lost headroom gain. |
| Loud full-render output | Every sample finite and absolute peak ≤1.0; any over-unity sample fails with its case, count and peak. Non-Flat boosted settings additionally require peak ≤0.95 (at least 0.45 dB digital headroom). A soft-knee compressor with attack time is not a brick-wall limiter, so its -1 dB threshold is not an exact transient ceiling. |
| Loud settled sine residual | <2% RMS relative to the fitted fundamental, including Spacious. Includes modulation and room startup residue as well as harmonics; must not be interpreted as a universal audibility threshold. |
| Spacious dry onset | Dry impulse ratio 0.86 ±0.015, allowing the small first convolution sample and smoothing remainder. |
| Spacious room | Early RMS 0.00001–0.01 for a 0.1 impulse; middle ≥5 dB and late ≥30 dB below early. After the room ends, absolute peak ≤1e-8. Disabled room peak ≤1e-8. |
| Stereo/determinism | Room channel difference >1e-5; repeated identical render maximum difference ≤1e-7. |
| Spacious toggle | 10 ms RMS windows stay between 0.035 and 0.08 for both unequal stereo channels; adjacent sample step <0.016 at 0.1 input. This exceeds the normal 910 Hz slope (~0.0133 at 44.1 kHz), not a zero-slope “no click” assumption. |

Approximate response targets in dB at [30, 230, 910, 3600, 18000] Hz:

| Preset | Targets (includes preamp attenuation) |
| --- | --- |
| Flat | 0, 0, 0, 0, 0 |
| Bass | -3.3, -5.9, -8.8, -9, -9 |
| Warm | -3.2, -4, -6, -8, -8.8 |
| Bright | -8.9, -7.9, -6.8, -4.8, -3.2 |
| Vocal | -8.9, -7.7, -3.7, -2.7, -5.9 |
| Meditation/Soft | -3.1, -4.1, -6.1, -8.1, -9.8 |

These intentionally fixed expectations are not recomputed from the production
preset values, which would let a changed preset validate itself. They account for
relative tonal changes, not the mistaken expectation that a bass boost should
be louder than unprocessed audio after protective preamp attenuation.

The command prints the browser version, rates, measured Flat gain/error,
response arrays, loudest cases, worst sine residual cases, room decay and toggle
measurements. Assertions return a nonzero exit on failure. Do not increase a
limit merely to turn a genuine overload or changed response green.

This suite does not test physical-phone lock-screen controls, saved preferences
on iPhone/Safari, headphone routing, interruptions, or real-time rendering load.

## Recorded verification

Chromium 155.0.8059.79 passed all 15 reported tests (including nested rate
groups) at both rates. The 280 loud renders had no non-finite or over-unity
samples; the highest raw peak was 0.99347949. The worst settled sine residual
was 0.294515% at 30 Hz in Flat. Flat gain error was 0.20514–0.20516 dB with
approximately 6 ms latency and scalar-fit maximum residual below 1.6e-8.
Spacious's measured dry-onset ratio was 0.86070–0.86076. The room tail decayed
and ended within the stated limits, and both toggle directions retained dry
signal continuity. These results describe this browser and fixture corpus only.

The existing 11 sound/homepage-sound tests and `pnpm run typecheck` also passed.
