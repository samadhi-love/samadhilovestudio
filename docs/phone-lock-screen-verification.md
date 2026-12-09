# Songs: owner-assisted iPhone verification

## Scope and evidence

This report covers the Samadhi Love website's Songs book at `/music`,
not Versual Studio at `/studio`.

The owner performed the physical-device checks and reported the outcomes
in chat. These are owner-reported results, not direct agent observations,
browser-emulation results, or an independently recorded device session.
No application code changes were needed for the reported checks.

## Device and browser

- Device: a real iPhone.
- Owner's device/version response, verbatim: “iphone 18”.
- Exact iPhone model: unverified; the response does not establish whether
  “18” refers to the model or iOS.
- iOS version: unverified.
- Browser: Google Chrome, confirmed by the owner.
- Chrome version: unavailable.
- Android: no device available for this session; not tested.
- Safari: not tested.

## Test recordings

The owner uploaded these uniquely named recordings:

- **Lock Test 7C42 A**
- **Lock Test 7C42 B**

Both were confirmed in the inspected development database with audio
references. The owner subsequently confirmed both in Owner Songs, then in
the public Songs book reached using **See the Songs page** from Owner Songs.

An earlier browser view reportedly showed 52 original songs while the
inspected task catalogue contained the two test recordings. The exact cause
of that mismatch was not established. Opening the book through the owner
page resolved visibility for the owner's test session; this is not evidence
of an upload-code fix or a database migration.

## Physical-device results

| Check | Owner-reported outcome |
| --- | --- |
| Song title on the iPhone lock screen | Passed |
| Cover artwork on the iPhone lock screen | Passed |
| Lock-screen pause stops audio and play resumes it | Passed |
| Lock-screen next and previous change playback and displayed title | Passed |
| Playback with phone locked for one minute | Passed |
| Playback while another app is foregrounded for 30 seconds | Passed |
| Return to the same Chrome tab: song, playing state and advancing progress match | Passed |

The owner selected “Title, cover and controls work”, then confirmed
“Both work”, “Both checks pass”, and “Song, state and progress match” for
the remaining checks. These short-duration checks do not establish
long-running reliability, automatic track advancement while suspended,
or recovery after phone calls, Bluetooth changes, browser termination,
network loss or battery-saving intervention.

## Supporting inspection and limitations

Reviewed `public/songs.js` for Media Session title/artwork, play/pause,
previous/next and position updates, and `public/songs.css` for mobile
player/book styling. A read-only rendering check included both test titles
in the book markup. Neither inspection proves physical-device behaviour.

The agent's unauthenticated screenshot and HTTP checks could not pass the
private-preview gate. They did not verify the signed-in rendered page.
Physical-device evidence comes from the owner's responses above.

The preview server was restarted during the visibility investigation.
Startup verified two saved songs and reported no metadata import or change.

## Recording retention and safety

The owner explicitly chose **Keep both test recordings** after testing.
Both recordings were therefore retained rather than removed. This is an
owner-approved exception to the original temporary-recording cleanup plan.

No original recordings were edited or deleted. No passwords, secrets,
database connections or publishing settings were changed. No deployment
was performed.
