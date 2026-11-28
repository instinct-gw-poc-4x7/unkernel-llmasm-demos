#!/usr/bin/env bash
set -euo pipefail

# Reproducible recording script for all 4 unkernel + llm.asm demos.
# Produces 920x644 H.264 MP4s in videos/ using asciinema + agg (>=1.9.0) + ffmpeg.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK_DIR="${WORK_DIR:-$HOME/demo}"
NODE24_BIN="${NODE24_BIN:-$HOME/node24/bin}"
VENV_BIN="${VENV_BIN:-$HOME/venv/bin}"

export PATH="$NODE24_BIN:$VENV_BIN:$PATH"

mkdir -p "$WORK_DIR/d/scripts" "$WORK_DIR/videos" "$ROOT_DIR/videos"

render_mp4() {
  local cast="$1"
  local gif="$2"
  local mp4="$3"
  agg --cols 100 --rows 32 --font-size 14 --idle-time-limit 1.0 --last-frame-duration 3 "$cast" "$gif"
  ffmpeg -y -i "$gif" \
    -vf "scale=920:644:force_original_aspect_ratio=decrease,pad=920:644:(ow-iw)/2:(oh-ih)/2:color=#121314,format=yuv420p" \
    -movflags +faststart -c:v libx264 -crf 20 "$mp4" -loglevel error
}

# --- Demo 1: unkernel SDK 20-VM fleet + snapshot + clone ---
cp "$ROOT_DIR/scripts/fleet.mjs" "$WORK_DIR/d/scripts/fleet.mjs"
(
  cd "$WORK_DIR/d"
  asciinema rec --overwrite --cols 100 --rows 32 \
    -c 'echo "$ node --experimental-wasm-jspi scripts/fleet.mjs 20"; node --experimental-wasm-jspi scripts/fleet.mjs 20' \
    "$WORK_DIR/videos/demo1.cast"
)
render_mp4 "$WORK_DIR/videos/demo1.cast" "$WORK_DIR/videos/demo1.gif" "$ROOT_DIR/videos/demo1-unkernel-fleet.mp4"

# --- Demo 2: unkernel CLI host mount + internet ---
(
  cd "$WORK_DIR/d"
  mkdir -p work
  echo "hello from the host" > work/host.txt
  rm -f work/guest.txt
  cat << 'EOF' > /tmp/run_demo2.sh
#!/usr/bin/env bash
set -e
echo "$ npx unkernel --timeout 60 --mount ./work:/work --input '{2}uname -a\n{1}cat /work/host.txt\n{1}echo from-guest > /work/guest.txt\n{1}wget -qO- http://example.com | grep -o \"<title>.*</title>\"\n{3}poweroff\n'"
npx unkernel --timeout 60 --mount ./work:/work --input '{2}uname -a\n{1}cat /work/host.txt\n{1}echo from-guest > /work/guest.txt\n{1}wget -qO- http://example.com | grep -o "<title>.*</title>"\n{3}poweroff\n'
echo "$ cat work/guest.txt"
cat work/guest.txt
EOF
  chmod +x /tmp/run_demo2.sh
  asciinema rec --overwrite --cols 100 --rows 32 -c "/tmp/run_demo2.sh" "$WORK_DIR/videos/demo2.cast"
)
render_mp4 "$WORK_DIR/videos/demo2.cast" "$WORK_DIR/videos/demo2.gif" "$ROOT_DIR/videos/demo2-unkernel-cli.mp4"

# --- Demo 3: llm.asm native Linux inference ---
(
  cd "$WORK_DIR/llm.asm"
  cat << 'EOF' > /tmp/run_demo3.sh
#!/usr/bin/env bash
set -e
echo "$ ls -la build/asm-llm"
ls -la build/asm-llm
echo ""
echo "$ ./build/asm-llm -m models/qwen3-0.6b-q8_0.asmbin -p \"Explain how a CPU cache works in 3 concise sentences.\" -n 80 -t 2"
./build/asm-llm -m models/qwen3-0.6b-q8_0.asmbin -p "Explain how a CPU cache works in 3 concise sentences." -n 80 -t 2
EOF
  chmod +x /tmp/run_demo3.sh
  asciinema rec --overwrite --cols 100 --rows 32 -c "/tmp/run_demo3.sh" "$WORK_DIR/videos/demo3.cast"
)
render_mp4 "$WORK_DIR/videos/demo3.cast" "$WORK_DIR/videos/demo3.gif" "$ROOT_DIR/videos/demo3-llmasm-inference.mp4"

# --- Demo 4: 24 KB bare-metal OS under QEMU TCG ---
(
  cd "$WORK_DIR/llm.asm"
  cat << 'EOF' > /tmp/run_demo4.sh
#!/usr/bin/env bash
set -e
echo "# Note: Running 24 KB bare-metal OS under QEMU TCG software emulation (slow; idle wait compressed in video)."
echo "$ ls -la build/asm-llm-os.elf"
ls -la build/asm-llm-os.elf
echo ""
echo "$ qemu-system-x86_64 -cpu max -m 1280M -smp 2 -kernel build/asm-llm-os.elf -initrd models/qwen3-0.6b-q8_0.asmbin -nographic -no-reboot -append 'prompt=\"Say hello in five words.\" max_tokens=8 think=0 shutdown=1'"
T0=$(date +%s)
qemu-system-x86_64 -cpu max -m 1280M -smp 2 -kernel build/asm-llm-os.elf -initrd models/qwen3-0.6b-q8_0.asmbin -nographic -no-reboot -append 'prompt="Say hello in five words." max_tokens=8 think=0 shutdown=1'
T1=$(date +%s)
echo ""
echo "Wall-clock time (QEMU TCG): $((T1 - T0))s"
EOF
  chmod +x /tmp/run_demo4.sh
  asciinema rec --overwrite --cols 100 --rows 32 -c "/tmp/run_demo4.sh" "$WORK_DIR/videos/demo4.cast"
)
render_mp4 "$WORK_DIR/videos/demo4.cast" "$WORK_DIR/videos/demo4.gif" "$ROOT_DIR/videos/demo4-baremetal-os-qemu.mp4"

echo "All 4 demos recorded to $ROOT_DIR/videos/"
