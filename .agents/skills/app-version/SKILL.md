---
name: app-version
description: Make a new version of the Android app, from the number in the manifest to the check of the finished download. Use it only when the owner wants a release.
---

# A version of the app

A `v*` tag puts the update on the phones of everybody who has the app. **It needs the owner's yes for exactly this version.** Read "Releases" in the README first.

**No version** when nothing changed that a player notices, when something new is known to be broken, when the newest `main` is not green, or when the last release has
something wrong that nobody has explained.

1. A branch from the newest main: `versionCode` one higher, `versionName` the next one (after 1.9 comes 1.10), "New in" and the list of games in
   `tools/android/release-notes.md`. The note in `site/index.html` only for something returning players will notice. Nothing else.
2. Pull request, then the skill `publish`.
3. Look once more at what lies between the last tag and this commit. Tag **this** commit, and push only this tag: `git tag vX.Y <commit> && git push origin vX.Y`.
4. Wait for the run "Release". Then `node tools/release-check.mjs X.Y`: checksum, version, and the same key as the version before.
5. Tell the owner what is in it and what was checked. If no real phone has tried it, say that.

Something went wrong? Never move or delete the tag, never replace files, never touch the key or the secrets. Tell the owner; the repair is the next version.
