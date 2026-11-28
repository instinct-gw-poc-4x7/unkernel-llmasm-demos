# unkernel + llm.asm Terminal Demos

Four real, end-to-end terminal recordings of [unkernel](https://unkernel.dev) (WASM Linux micro-VMs on Node 24) and [llm.asm](https://github.com/alesha-pro/llm.asm) (pure x86-64 assembly Qwen3-0.6B inference + 24 KB bare-metal OS), captured as 920×644 H.264 MP4s via `asciinema` + `agg v1.9.0` + `ffmpeg`.

## Environment

Recorded on a Linux x86-64 Boat sandbox (`Ubuntu 24.04`, kernel `6.8.0-117-generic`, 4-vCPU AMD EPYC with AVX2/FMA/AVX-512, 7.8 GiB RAM):

- **Node.js**: `v24.22.3` (`--experimental-wasm-jspi`)
- **NASM**: `2.16.01`
- **QEMU**: `qemu-system-x86_64 8.2.2` (Demo 4 explicitly run under TCG software emulation, without `-enable-kvm`)
- **Recording pipeline**: `asciinema 2.4.0` → `agg 1.9.0` (`--cols 100 --rows 32 --font-size 14 --idle-time-limit 1.0 --last-frame-duration 3`) → `ffmpeg` (`scale=920:644:force_original_aspect_ratio=decrease,pad=920:644:(ow-iw)/2:(oh-ih)/2:color=#121314,format=yuv420p`, `-c:v libx264 -crf 20 -movflags +faststart`)

---

## Demos & Measured Results

### Demo 1 — `videos/demo1-unkernel-fleet.mp4`
**unkernel SDK: 20-VM Alpine fleet + memory snapshot + clone restore + isolation check**

```bash
node --experimental-wasm-jspi scripts/fleet.mjs 20
```

- **Distro load (`fetchDistro("alpine")`)**: `110.8 ms`
- **20 VMs booted sequentially**: `4668.0 ms` total (`233.4 ms/VM` average; VM 0 cold boot `404.3 ms`, VMs 1–19 `199.6–288.8 ms`)
- **Process RSS**: `213.6 MiB` (after VM 0) → `1347.7 MiB` (after 20 VMs)
- **Guest kernel / distro**: `7.3.4+` / Alpine `3.24.4`
- **Snapshot (`vms[0].snapshot()`)**: `72.1 ms`, `memory=2048.00 MiB`
- **Clone restore (`createKernel({ distro, restore: snap })`)**: `161.9 ms`, verified `/tmp/note.txt="hello-from-vm0-snapshot"`
- **Isolation**: writing `/tmp/clone.txt` in clone did not appear in VM 0 (`ISOLATED`)
- **Total elapsed**: `5034.1 ms`

### Demo 2 — `videos/demo2-unkernel-cli.mp4`
**unkernel CLI: bidirectional host directory mount + live internet access**

```bash
mkdir -p work && echo "hello from the host" > work/host.txt && rm -f work/guest.txt
npx unkernel --timeout 60 --mount ./work:/work --input '{2}uname -a\n{1}cat /work/host.txt\n{1}echo from-guest > /work/guest.txt\n{1}wget -qO- http://example.com | grep -o "<title>.*</title>"\n{3}poweroff\n'
cat work/guest.txt
```

- Guest read `/work/host.txt` (`hello from the host`)
- Guest fetched `http://example.com` and printed `<title>Example Domain</title>`
- Guest wrote `/work/guest.txt`, cleanly halted (`[host] kernel exited: halt (code 0)`), and host `cat work/guest.txt` printed `from-guest`

### Demo 3 — `videos/demo3-llmasm-inference.mp4`
**llm.asm: 14.7 KB pure x86-64 assembly Qwen3-0.6B inference on Linux**

```bash
ls -la build/asm-llm
./build/asm-llm -m models/qwen3-0.6b-q8_0.asmbin -p "Explain how a CPU cache works in 3 concise sentences." -n 80 -t 2
```

- **Binary size (`build/asm-llm`)**: `14,712 bytes`
- **Model file (`models/qwen3-0.6b-q8_0.asmbin`)**: `643,469,504 bytes` (`613.66 MiB`, Q8_0 `.asmbin` v2, `scale_dtype=fp16`)
- **Prefill**: `25 tok in 503.95 ms (49.61 tok/s)`
- **Decode**: `53 tok in 1056.83 ms (49.20 tok/s, threads=2)`

### Demo 4 — `videos/demo4-baremetal-os-qemu.mp4`
**llm.asm: 24.2 KB bare-metal x86-64 OS booting and running Qwen3-0.6B under QEMU TCG**

```bash
ls -la build/asm-llm-os.elf
qemu-system-x86_64 -cpu max -m 1280M -smp 2 -kernel build/asm-llm-os.elf -initrd models/qwen3-0.6b-q8_0.asmbin -nographic -no-reboot -append 'prompt="Say hello in five words." max_tokens=8 think=0 shutdown=1'
```

- **Kernel ELF size (`build/asm-llm-os.elf`)**: `24,252 bytes`
- **Emulated CPU**: `QEMU TCG CPU version 2.5+ (AVX2+FMA, 3151 MHz)`
- **SMP**: `2/2 x86-64 cores online (APIC INIT-SIPI-SIPI, lock-free)`
- **Boot to ready**: `298.17 ms` (`RAM: 1279 MiB | Arena: 449 MiB`)
- **Prefill**: `18 tok in 13388.13 ms (1.34 tok/s)`
- **Decode**: `5 tok in 4856.54 ms (0.82 tok/s, cores=2) ctx=25/2048`
- **Boot to 1st token**: `13692.53 ms`
- **Wall-clock time (QEMU TCG)**: `21s` (idle wait compressed in video via `agg --idle-time-limit 1.0`)

---

## What Was Not Reproduced

- **`llm.asm/04-ring1-kernel-surgeon` (Ring -1 hypervisor)**: Not run or claimed to work. It requires KVM, AMD SVM+NPT, 24 cores, a Linux 5.15 guest, and `MiniCPM5-2B`, which is outside the scope of this 4-vCPU sandbox.

## Files

- `videos/demo1-unkernel-fleet.mp4`
- `videos/demo2-unkernel-cli.mp4`
- `videos/demo3-llmasm-inference.mp4`
- `videos/demo4-baremetal-os-qemu.mp4`
- `scripts/fleet.mjs`
- `scripts/record-demos.sh`
