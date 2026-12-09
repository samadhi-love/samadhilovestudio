# Hard-restart upload check

From `samadhilovestudio`, in the Replit **development** workspace:

```sh
node scripts/check-large-song-upload.mjs --run --restart
```

This is a separate, short synthetic-WAV mode of the existing large-upload
checker. The default `--run` still exercises the 150 MiB upload.
Requires development PostgreSQL, configured App Storage and local ffmpeg/ffprobe.
Refuses production/deployed environments and local-folder storage.

The checker creates an empty uniquely named PostgreSQL schema, clones table
definitions only, and initializes synthetic metadata. Workers have no `public`
schema fallback and receive no AI credentials. There is no fault-injection HTTP
endpoint, and the application cannot enable faults from a request.

For both owner songs and guest submissions it kills a real server worker with
SIGKILL (including its converter process group):

1. After direct storage upload, before finish.
2. With a real ffmpeg conversion process stopped.
3. After catalogue persistence inside the transaction, before upload completion.
4. After COMMIT, before source cleanup or a completed response.

Two fresh worker instances compete to recover each upload. Assertions cover
live-lease exclusion, expiry takeover, stale-token fencing, rollback, exactly-one
catalogue entry, one guest quota reservation, replayed finish, source removal,
retention of prepared audio, and unchanged unrelated upload/media bytes.
Only each known synthetic row's lease timestamp is advanced; real clocks and
other leases are not changed.

Original development table contents are hashed before and after. All schema
writes and all cleanup are fixture-scoped; no production writes or AI calls.
Temporary conversion directories live under the check's private directory.
After killing workers, the checker removes only manifest-listed objects and
drops only its private schema. A cleanup failure retains a non-secret
`generated-artifacts/upload-restart-*/cleanup.json` manifest for recovery;
do not remove it until the listed fixture objects and schema have been removed.
A full environment shutdown can prevent finally cleanup, so check for retained
manifests before rerunning. Never use broad prefix deletion on App Storage.
