# Farm Verification - working rules

The app is `index.html` and `sw.js`. A push to `main` publishes it to field staff within minutes.
This repository is PUBLIC.

## Before publishing
1. Work on a separate branch. Raise the version in both files: `APP_VERSION` in `index.html`, `CACHE` in `sw.js`.
2. Run the tests: `bash .github/tests/run.sh all`. On GitHub they run by themselves on every branch push ("Tests before publishing").
3. If any test fails, do not publish. Never skip, weaken or delete a test to get a pass.
4. A change that the tests do not cover gets its own test first.
5. Check that a database backup of the same day exists.
6. Publish only when the owner says "publish" in the chat, and only the exact commit that passed. No force push.

## After publishing
- Run `node .github/tests/live-check.js 12`. It also runs on GitHub after every publish and every morning.
- Way back: put the earlier `index.html` and `sw.js` on `main` as a new commit. Do not restore a backup over live data for this.

## Checking is our job
- Do not ask the owner, the office, coordinators or farmers to confirm that something works. Test it here, at phone size too.
- Say plainly what the tests cannot show: real phones, real networks, real staff sign-in, the real photo service.

## Never put in this repository
- Farmer data, photos, backups, phone numbers, passwords, keys or account names.
- Any text, commit message or test name that describes a weakness that is still open.
- Detailed tests of the database rules (see `.gitignore`). Keep them private.
