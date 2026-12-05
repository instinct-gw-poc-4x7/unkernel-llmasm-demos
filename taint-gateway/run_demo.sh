#!/usr/bin/env bash
# Quick path: install, run the 15 second end-to-end demo, no model download. Needs node >= 24 (set NODE=/path/to/node if your default is older).
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
NODE=${NODE:-node}
[ "$($NODE -p 'process.versions.node.split(".")[0]')" -ge 24 ] || { echo "need node >= 24 (JSPI). Try: npm i --prefix /tmp/n24 node@24 && NODE=/tmp/n24/node_modules/.bin/node bash run_demo.sh"; exit 1; }
[ -d node_modules/unkernel ] || npm install --no-audit --no-fund
$NODE --experimental-wasm-jspi demo.mjs
