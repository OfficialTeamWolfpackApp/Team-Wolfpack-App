#!/bin/bash
set -eu
cd "$(dirname "$0")"
work=$(mktemp -d)
cp ../../admin-sponsorship-enquiries.html browser.py rules.py test.py "$work/"
./node_modules/.bin/esbuild sdk65.js --bundle --format=esm --outfile="$work/firebase65.js"
cd "$work"
java -jar "${DB_JAR:?Set DB_JAR to the absolute path of Firebase Database emulator 4.11.2}" --host 127.0.0.1 --port 9123 >db.log 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
sleep 3
kill -0 "$pid"
python test.py
python browser.py
