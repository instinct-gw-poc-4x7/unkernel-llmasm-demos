#!/usr/bin/env bash
# Fresh machine -> results. Needs: bash, curl, tar, python3 (+PIL), ffmpeg not required, node>=24, ~1.1 GB model, 2 CPUs.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out demo
NODE=${NODE:-node}; MODELS=${MODELS:-$PWD/models}; mkdir -p "$MODELS"
[ "$($NODE -p 'process.versions.node.split(".")[0]')" -ge 24 ] || { echo "need node >= 24 (JSPI)"; exit 1; }
[ -d node_modules/unkernel ] || npm install --no-audit --no-fund
if [ ! -x "$MODELS/llama/llama-server" ]; then
  curl -fsSL -o "$MODELS/llama.tgz" https://github.com/ggml-org/llama.cpp/releases/download/b13005/llama-b13005-bin-ubuntu-x64.tar.gz
  mkdir -p "$MODELS/llama"; tar xzf "$MODELS/llama.tgz" -C "$MODELS/llama" --strip-components=1
fi
[ -s "$MODELS/model.gguf" ] || curl -fL -o "$MODELS/model.gguf" https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf
rm -f out/scripted.json out/llm_trials.jsonl out/scripted.log
JS="$NODE --experimental-wasm-jspi"
rm -f out/scripted.ckpt.json
# run_scripted checkpoints each stage and exits 75 after DEADLINE_S, so a short-lived shell can resume it. Here we just loop until it finishes.
set +e; while true; do DEADLINE_S=${DEADLINE_S:-0} $JS run_scripted.mjs 2>&1 | tee -a out/scripted.log; rc=${PIPESTATUS[0]}; [ "$rc" = 75 ] || break; done; set -e
[ "$rc" = 0 ] || exit "$rc"
$NODE check.mjs
$JS demo.mjs
LD_LIBRARY_PATH="$MODELS/llama" "$MODELS/llama/llama-server" -m "$MODELS/model.gguf" -c 6144 -t 2 --port 8099 --parallel 1 --cache-reuse 256 >out/llama.log 2>&1 &
LP=$!; trap 'kill $LP 2>/dev/null || true' EXIT
for i in $(seq 1 90); do curl -sf http://127.0.0.1:8099/health >/dev/null && break; sleep 2; done
# separate processes keep memory low on small machines
KIND=injected $JS llm.mjs 20 2>&1 | tee out/llm_inj.log
KIND=clean $JS llm.mjs 10 2>&1 | tee out/llm_clean.log
python3 report3.py
