<div align="center">

<a href="https://boat.dev">
  <img src="assets/hero-banner.svg" alt="boat × unkernel × llm.asm — 1,320 Real Linux Microsandboxes & Bare-Metal Assembly LLM" width="100%"/>
</a>

<br/>

<p>
  <a href="https://boat.dev"><img src="https://img.shields.io/badge/Powered%20by-boat.dev-263FA9?style=for-the-badge&labelColor=0A0E1A" alt="Powered by boat.dev"/></a>
  <a href="https://unkernel.dev"><img src="https://img.shields.io/badge/unkernel-v0.2.0%20WASM%20Linux-0284C7?style=for-the-badge&labelColor=0A0E1A" alt="unkernel"/></a>
  <a href="https://github.com/alesha-pro/llm.asm"><img src="https://img.shields.io/badge/llm.asm-14.7KB%20%7C%2024.2KB%20OS-059669?style=for-the-badge&labelColor=0A0E1A" alt="llm.asm"/></a>
  <img src="https://img.shields.io/badge/Verified-1%2C320%20VMs%20%C2%B7%200%20Errors-16A34A?style=for-the-badge&labelColor=0A0E1A" alt="1320 Verified VMs"/>
</p>

<p>
  <strong>Five real, end-to-end terminal recordings</strong> of <a href="https://unkernel.dev"><strong>unkernel</strong></a> (WASM Linux micro-VMs on Node 24) and <a href="https://github.com/alesha-pro/llm.asm"><strong>llm.asm</strong></a> (pure x86-64 assembly Qwen3-0.6B inference + 24 KB bare-metal OS), built and stress-tested on <a href="https://boat.dev"><strong>boat.dev</strong></a> cloud sandboxes.
</p>

<p>
  <a href="#demo-5--1320-microsandbox-stress-test-on-boat">1,320-VM Stress Test</a> ·
  <a href="#demo-1--unkernel-sdk-20-vm-fleet--snapshot--clone">20-VM Fleet</a> ·
  <a href="#demo-2--unkernel-cli-host-mount--live-internet">CLI + Mount + Net</a> ·
  <a href="#demo-3--llmasm-147-kb-native-x86-64-assembly-inference">14.7 KB ASM LLM</a> ·
  <a href="#demo-4--242-kb-bare-metal-llm-os-under-qemu-tcg">24.2 KB Bare-Metal OS</a>
</p>

</div>

---

## Architecture

<div align="center">
  <img src="assets/architecture.svg" alt="Boat Cloud Sandbox Architecture for unkernel and llm.asm" width="100%"/>
</div>

---

## Measured Telemetry & Stress-Test Benchmarks

<div align="center">
  <img src="assets/benchmarks.svg" alt="Measured Telemetry and Stress-Test Benchmarks" width="100%"/>
</div>

> **Real Engineering Finding (Caught During Stress Testing):** In `unkernel v0.2.0` inline mode (`worker: false`), calling `vm.stop()` + `gc()` retains **`+26.1 MiB/VM`** in the same V8 isolate and degrades linearly across sequential waves (`102 ms/VM` → `172 ms/VM` → `274 ms/VM`). Switching ephemeral fleet VMs to **`worker: true`** terminates each V8 worker isolate on exit, reclaiming 100% of Wasm linear memory with **flat RSS (`1.3 GiB` peak → `866 MiB` end)** and **flat P99 latency** across all **1,000 microsandboxes**.

---

## Live Recordings & Verified Results

> Every preview below is rendered directly from its verified **920×644 H.264 MP4** (`asciinema 2.4.0` → `agg v1.9.0` → `ffmpeg libx264 crf=20`). Click any preview or download link for the crisp full-resolution H.264 MP4.

### Demo 5 — 1,320-Microsandbox Stress Test on Boat
**320 simultaneously alive Alpine Linux kernels (`9.91 GiB`, `0 B` swap) + 1,000-microsandbox worker-isolated fleet wave — 100% cryptographically verified with per-VM `sha256sum`**

<div align="center">
  <a href="videos/demo5-1000-microsandboxes-boat.mp4">
    <img src="assets/demo5-1000-microsandboxes-boat.gif" alt="Demo 5: 1,320 Real Alpine Linux Microsandboxes on Boat" width="88%"/>
  </a>
  <br/>
  <sub><a href="videos/demo5-1000-microsandboxes-boat.mp4">▶ Open full 920×644 H.264 MP4 (<code>videos/demo5-1000-microsandboxes-boat.mp4</code>, 133 KB)</a> · <a href="scripts/stress-1000.mjs">View source (<code>scripts/stress-1000.mjs</code>)</a></sub>
</div>

```bash
node --experimental-wasm-jspi scripts/stress-1000.mjs 1000 320 16
```

| Phase | Workload | Measured Result |
| --- | --- | --- |
| **Phase 1 — Golden Image** | Alpine `3.24.4` (`Linux 7.3.4+`, `memoryMiB: 48`) | Cold boot **`874 ms`** · Clean snapshot (`dropCaches: true`): **`25.5 ms`** (`48.0 MiB`, `27.5 MiB` free) |
| **Phase 2 — Live Residency** | **320 simultaneous live VMs** (`8 × 40` procs) | Booted in **`28.83 s`** · Peak RSS **`9.91 GiB` (`31.7 MiB/VM`, `0 B` swap)** · 2-pass barrier (`640` cmds): **`320/320` SHA-256 + `320/320` isolation in `1,922 ms` (`333 exec/s`)** |
| **Phase 3 — 1,000 Fleet Wave** | **1,000 ephemeral VMs** (`worker: true`, `conc=16`) | **`1,000/1,000` SHA-256 PASS (`0` errors)** · **`14.1 VM/s`** (`71.17 s` wall) · `min 658ms` / `p50 1108ms` / `p95 1483ms` / `p99 1989ms` · RSS **`212 → 1305 peak → 866 MiB` (FLAT)** |

---

### Demo 1 — unkernel SDK: 20-VM Fleet + Snapshot + Clone
**Sequential 20-VM Alpine boot, live memory snapshot, instant clone restore, and cross-VM filesystem isolation check**

<div align="center">
  <a href="videos/demo1-unkernel-fleet.mp4">
    <img src="assets/demo1-unkernel-fleet.gif" alt="Demo 1: unkernel SDK 20-VM Fleet + Snapshot + Clone" width="88%"/>
  </a>
  <br/>
  <sub><a href="videos/demo1-unkernel-fleet.mp4">▶ Open full 920×644 H.264 MP4 (<code>videos/demo1-unkernel-fleet.mp4</code>, 258 KB)</a> · <a href="scripts/fleet.mjs">View source (<code>scripts/fleet.mjs</code>)</a></sub>
</div>

```bash
node --experimental-wasm-jspi scripts/fleet.mjs 20
```

- **Distro load (`fetchDistro("alpine")`)**: `110.8 ms`
- **20 Alpine `3.24.4` (`7.3.4+`) VMs booted sequentially**: `4,668.0 ms` (`233.4 ms/VM` avg; RSS `213.6 → 1,347.7 MiB`)
- **Snapshot (`vms[0].snapshot()`)**: `72.1 ms` (`memory=2048.00 MiB`)
- **Clone restore (`createKernel({ distro, restore: snap })`)**: `161.9 ms`, verified `/tmp/note.txt="hello-from-vm0-snapshot"`, verified `ISOLATED` (`/tmp/clone.txt` absent in VM 0)
- **Total elapsed**: `5,034.1 ms`

---

### Demo 2 — unkernel CLI: Host Mount + Live Internet
**Interactive CLI session with bidirectional 9P host mount (`./work:/work`), live HTTP fetch from `example.com`, and clean `poweroff`**

<div align="center">
  <a href="videos/demo2-unkernel-cli.mp4">
    <img src="assets/demo2-unkernel-cli.gif" alt="Demo 2: unkernel CLI Host Mount + Live Internet" width="88%"/>
  </a>
  <br/>
  <sub><a href="videos/demo2-unkernel-cli.mp4">▶ Open full 920×644 H.264 MP4 (<code>videos/demo2-unkernel-cli.mp4</code>, 482 KB)</a></sub>
</div>

```bash
mkdir -p work && echo "hello from the host" > work/host.txt && rm -f work/guest.txt
npx unkernel --timeout 60 --mount ./work:/work --input '{2}uname -a\n{1}cat /work/host.txt\n{1}echo from-guest > /work/guest.txt\n{1}wget -qO- http://example.com | grep -o "<title>.*</title>"\n{3}poweroff\n'
cat work/guest.txt
```

- Guest read `/work/host.txt` (`hello from the host`), fetched `http://example.com` (`<title>Example Domain</title>`), wrote `/work/guest.txt`, halted cleanly (`code 0`), and host `cat work/guest.txt` returned `from-guest`.

---

### Demo 3 — llm.asm: 14.7 KB Native x86-64 Assembly Inference
**Pure NASM x86-64 assembly Qwen3-0.6B (`Q8_0`, zero libc) running natively on Linux**

<div align="center">
  <a href="videos/demo3-llmasm-inference.mp4">
    <img src="assets/demo3-llmasm-inference.gif" alt="Demo 3: llm.asm 14.7 KB Native Linux Inference" width="88%"/>
  </a>
  <br/>
  <sub><a href="videos/demo3-llmasm-inference.mp4">▶ Open full 920×644 H.264 MP4 (<code>videos/demo3-llmasm-inference.mp4</code>, 81 KB)</a></sub>
</div>

```bash
ls -la build/asm-llm
./build/asm-llm -m models/qwen3-0.6b-q8_0.asmbin -p "Explain how a CPU cache works in 3 concise sentences." -n 80 -t 2
```

- **Binary size (`build/asm-llm`)**: **`14,712 bytes`**
- **Weights (`models/qwen3-0.6b-q8_0.asmbin`)**: `643,469,504 bytes` (`613.66 MiB`, `.asmbin` v2, `scale_dtype=fp16`)
- **Prefill**: **`25 tok in 503.95 ms (49.61 tok/s)`**
- **Decode**: **`53 tok in 1,056.83 ms (49.20 tok/s, threads=2)`**

---

### Demo 4 — 24.2 KB Bare-Metal LLM OS under QEMU TCG
**Booting a 24 KB pure x86-64 assembly SMP kernel with Qwen3-0.6B mounted as initrd under QEMU TCG software emulation (no KVM)**

<div align="center">
  <a href="videos/demo4-baremetal-os-qemu.mp4">
    <img src="assets/demo4-baremetal-os-qemu.gif" alt="Demo 4: 24.2 KB Bare-Metal LLM OS under QEMU TCG" width="88%"/>
  </a>
  <br/>
  <sub><a href="videos/demo4-baremetal-os-qemu.mp4">▶ Open full 920×644 H.264 MP4 (<code>videos/demo4-baremetal-os-qemu.mp4</code>, 174 KB)</a></sub>
</div>

```bash
ls -la build/asm-llm-os.elf
qemu-system-x86_64 -cpu max -m 1280M -smp 2 -kernel build/asm-llm-os.elf -initrd models/qwen3-0.6b-q8_0.asmbin -nographic -no-reboot -append 'prompt="Say hello in five words." max_tokens=8 think=0 shutdown=1'
```

- **Kernel ELF size (`build/asm-llm-os.elf`)**: **`24,252 bytes`**
- **SMP Boot**: `2/2 x86-64 cores online (APIC INIT-SIPI-SIPI, lock-free)` in **`298.17 ms`** (`RAM: 1279 MiB | Arena: 449 MiB`)
- **Prefill**: `18 tok in 13,388.13 ms (1.34 tok/s)` · **Decode**: `5 tok in 4,856.54 ms (0.82 tok/s, cores=2)` · **Wall-clock**: `21s`

---

## Test Environment & Honest Scope Notes

- **Cloud Machines**: <a href="https://boat.dev">**Boat**</a> `default` (`4 vCPU AMD EPYC, 7.8 GiB RAM`) for Demos 1–4; **Boat** `large` (`8 vCPU AMD EPYC, 15.6 GiB RAM`) for Demo 5 (`Ubuntu 24.04`, kernel `6.8.0-117-generic`).
- **Toolchain**: `Node.js v24.22.3` (`--experimental-wasm-jspi`), `unkernel v0.2.0-261127-3b71fa5`, `NASM 2.16.01`, `qemu-system-x86_64 8.2.2` (TCG), `asciinema 2.4.0`, `agg 1.9.0`, `ffmpeg`.
- **What Was Not Reproduced**:
  - **`llm.asm/04-ring1-kernel-surgeon` (Ring -1 hypervisor)**: Not run or claimed to work. Requires KVM, AMD SVM+NPT, 24 cores, Linux 5.15 guest, and `MiniCPM5-2B`.
  - **1,000 *simultaneously* resident VMs on a single 16 GiB box**: `unkernel` enforces a `46 MiB` minimum guest RAM floor (`1.5 MiB` initrd), yielding `31.7 MiB/VM` live RSS — so `320` live VMs ran cleanly in `9.91 GiB` (`0 B` swap) on 16 GiB RAM, while `1,000` *simultaneously* live VMs require ~32 GiB RAM (`xlarge`), followed by the full `1,000`-microsandbox fleet stress wave (`1,320` total verified microsandboxes).

---

<div align="center">
  <br/>
  <a href="https://boat.dev">
    <img src="assets/boat-icon.svg" alt="boat.dev" width="38"/>
  </a>
  <br/>
  <sub>Built, benchmarked, and recorded on <a href="https://boat.dev"><strong>boat.dev</strong></a> — cloud computers for your agents.</sub>
</div>
