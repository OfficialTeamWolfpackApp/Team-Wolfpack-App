#!/usr/bin/env bash
set -euo pipefail
jar=${1:?Supply the Firebase database emulator v4.11.2 jar}
echo "b70d99344caf17c98b6f910fa8f6edf32a7c016cb1035e8915f70d38901eb97f  $jar" | sha256sum -c -
if curl -s --noproxy "*" http://127.0.0.1:19019/ >/dev/null; then
  echo "Emulator port already in use" >&2
  exit 1
fi
java -jar "$jar" --host 127.0.0.1 --port 19019 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  kill -0 "$pid"
  if curl -s --noproxy '*' http://127.0.0.1:19019/ >/dev/null; then break; fi
  sleep .5
done
kill -0 "$pid"
export FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:19019
firebase emulators:exec --only auth --project demo-wolfpack-ad1 \
  --config verification-tests/firebase/firebase.json \
  "timeout 60 node verification-tests/firebase/contracts.mjs"
