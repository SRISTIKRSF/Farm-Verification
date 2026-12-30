#!/usr/bin/env bash
# Runs the update tests: the app that is live now ("prev") against the one in this folder ("next").
# Made-up data only. A local database emulator answers; every other address is refused.
# Usage: bash .github/tests/run.sh [group]     group = 1 | 2 | 3 | all   PREV=<commit> to choose "prev"
set -uo pipefail
cd "$(dirname "$0")"; HERE=$PWD; REPO=$(git rev-parse --show-toplevel); GROUP=${1:-all}
export QA_ROOT=${QA_ROOT:-$(mktemp -d)}; mkdir -p "$QA_ROOT"/{next,prev,sdk,pki,profiles}
ver(){ git -C "$REPO" show "$1:index.html" | grep -m1 -oE "^const APP_VERSION = 'v[0-9]+'" | grep -oE 'v[0-9]+'; }
NOW=$(grep -m1 -oE "^const APP_VERSION = 'v[0-9]+'" "$REPO/index.html" | grep -oE 'v[0-9]+')
SWV=$(grep -oE "sristi-fv-v[0-9]+" "$REPO/sw.js" | head -1)
[ "$SWV" = "sristi-fv-$NOW" ] || { echo "index.html says $NOW but sw.js says $SWV"; exit 1; }
node --check "$REPO/sw.js" || exit 1
# "prev" = what is live now. Changed code must carry a new version number, or phones keep the old copy.
if [ -z "${PREV:-}" ]; then PREV=$(git -C "$REPO" rev-parse origin/main) || exit 1
  if [ "$(ver "$PREV")" = "$NOW" ] && ! git -C "$REPO" diff --quiet "$PREV" -- index.html sw.js; then echo "the app changed but the version is still $NOW"; exit 1; fi
fi
echo "testing $(ver "$PREV") -> $NOW"
APP="index.html sw.js manifest.json database.rules.json"; mapfile -t IMG < <(git -C "$REPO" ls-files | grep -E '^[^/]+\.(png|webp|jpg)$')
(cd "$REPO" && cp $APP "${IMG[@]}" "$QA_ROOT/next/") || exit 1
git -C "$REPO" archive "$PREV" $APP | tar -x -C "$QA_ROOT/prev"; (cd "$REPO" && cp "${IMG[@]}" "$QA_ROOT/prev/") || exit 1
[ -f "$QA_ROOT/pki/k.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -keyout "$QA_ROOT/pki/k.pem" -out "$QA_ROOT/pki/c.pem" -days 3 -subj /CN=test 2>/dev/null
SDK=$(grep -m1 -oE "firebasejs/[0-9.]+" "$REPO/index.html" | cut -d/ -f2)
[ -d "$QA_ROOT/sdk/package" ] || (cd "$QA_ROOT/sdk" && npm pack -s "firebase@$SDK" >/dev/null && tar -xzf firebase-*.tgz package/firebase-app-compat.js package/firebase-database-compat.js) || exit 1
[ -f "$QA_ROOT/db.jar" ] || curl -sfL -o "$QA_ROOT/db.jar" https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar || exit 1
echo "b70d99344caf17c98b6f910fa8f6edf32a7c016cb1035e8915f70d38901eb97f  $QA_ROOT/db.jar" | sha256sum -c --quiet || { echo "emulator file is not the expected one"; exit 1; }
FAILED=0; PORT=23000; PIDS=(); NAMES=()
go(){ local n=$1; shift; PORT=$((PORT+1000)); env P0=$PORT "$@" timeout 420 node "$n.js" > "$QA_ROOT/$n-$PORT.log" 2>&1 & PIDS+=($!); NAMES+=("$n $*|$QA_ROOT/$n-$PORT.log"); }
fin(){ local i; for i in "${!PIDS[@]}"; do if wait "${PIDS[$i]}"; then echo "PASS  ${NAMES[$i]%%|*}  $(tail -1 "${NAMES[$i]##*|}")"; else FAILED=1; echo "FAIL  ${NAMES[$i]%%|*}"; grep -E "FAIL|CRASH" "${NAMES[$i]##*|}" | cut -c1-400; tail -2 "${NAMES[$i]##*|}"; fi; done; PIDS=(); NAMES=(); }
cd "$HERE"
if [ $GROUP = 1 ] || [ $GROUP = all ]; then go month-start X=1; go update-day MODE=online; go photo-place X=1; fin; fi
if [ $GROUP = 2 ] || [ $GROUP = all ]; then go update-day MODE=offline; go lists X=1; go photo-upload X=1; fin; fi
if [ $GROUP = 3 ] || [ $GROUP = all ]; then go two-devices VX=next; go mobilizer MODE=offline; go office-and-phone ORDER=office; fin; go queue VX=next; go update-day MODE=offline FROM=next; go photo-links X=1; go photo-format X=1; fin; fi
[ $FAILED = 0 ] && echo "ALL TESTS PASSED for $NOW" || echo "TESTS FAILED - do not publish"
exit $FAILED
