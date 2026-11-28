<div align="center">

<a href="https://boat.dev">
  <img src="assets/hero-banner.svg" alt="boat × unkernel × llm.asm — 1,320 Real Linux Microsandboxes & Bare-Metal Assembly LLM" width="100%"/>
</a>

<br/>

<p>
  <a href="https://boat.dev"><img src="https://img.shields.io/badge/Powered%20by-boat.dev-263FA9?style=for-the-badge&labelColor=0A0E1A" alt="Powered by boat.dev"/></a>
  <a href="https://unkernel.dev"><img src="https://img.shields.io/badge/unkernel-v0.2.0%20WASM%20Linux-0284C7?style=for-the-badge&labelColor=0A0E1A" alt="unkernel"/></a>
  <a href="https://github.com/alesha-pro/llm.asm"><img src="https://img.shields.io/badge/llm.asm-14.7KB%20%7C%2024.2KB%20OS-059669?style=for-the-badge&labelColor=0A0E1A" alt="llm.asm"/></a>
  <img src="https://img.shields.io/badge/Verified-1%2C320%20VMs%20%C2%B7%200%20Errors-16A34A?style=for-the-badge&labelColor=0A0E1A" alt="1,320 Verified VMs"/>
</p>

<p>
  <strong>5 real, verified terminal demos</strong> of <a href="https://unkernel.dev"><strong>unkernel</strong></a> and <a href="https://github.com/alesha-pro/llm.asm"><strong>llm.asm</strong></a> — built, stress-tested, and recorded on <a href="https://boat.dev"><strong>boat.dev</strong></a> cloud VMs. Zero simulated numbers.
</p>

</div>

---

### Spotlight · 1,320-Microsandbox Stress Test on Boat

<div align="center">
  <a href="videos/demo5-1000-microsandboxes-boat.mp4">
    <img src="assets/demo5-1000-microsandboxes-boat.gif" alt="1,320 Alpine Linux Microsandboxes Stress Test on Boat" width="92%"/>
  </a>
  <br/>
  <sub>
    <strong>320 simultaneous live Alpine VMs</strong> (<code>9.91 GiB</code>, <code>0 B</code> swap, <code>333 exec/s</code>) + <strong>1,000-VM fleet wave</strong> (<code>14.1 VM/s</code>, flat RSS, <code>1,320/1,320</code> SHA-256 verified) ·
    <a href="videos/demo5-1000-microsandboxes-boat.mp4">▶ Full 920×644 MP4</a> ·
    <a href="scripts/stress-1000.mjs"><code>stress-1000.mjs</code></a>
  </sub>
</div>

---

### Live Demo Gallery

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>Demo 1 · unkernel SDK (20-VM Fleet + Snapshot + Clone)</strong><br/>
      <a href="videos/demo1-unkernel-fleet.mp4">
        <img src="assets/demo1-unkernel-fleet.gif" alt="Demo 1: unkernel 20-VM Fleet" width="100%"/>
      </a><br/>
      <sub>20 Alpine VMs in <code>4.67s</code> (<code>233 ms/VM</code>) · snap <code>72.1 ms</code> · clone <code>161.9 ms</code> · <code>ISOLATED</code><br/>
      <a href="videos/demo1-unkernel-fleet.mp4">▶ MP4 (258 KB)</a> · <a href="scripts/fleet.mjs"><code>fleet.mjs</code></a></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <strong>Demo 2 · unkernel CLI (Host Mount + Live Internet)</strong><br/>
      <a href="videos/demo2-unkernel-cli.mp4">
        <img src="assets/demo2-unkernel-cli.gif" alt="Demo 2: unkernel CLI Mount and Internet" width="100%"/>
      </a><br/>
      <sub>9P mount <code>./work:/work</code> · <code>example.com</code> fetch · guest write verified on host<br/>
      <a href="videos/demo2-unkernel-cli.mp4">▶ MP4 (482 KB)</a></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>Demo 3 · llm.asm Native Linux (14.7 KB x86-64 ELF)</strong><br/>
      <a href="videos/demo3-llmasm-inference.mp4">
        <img src="assets/demo3-llmasm-inference.gif" alt="Demo 3: llm.asm Native Inference" width="100%"/>
      </a><br/>
      <sub><code>14,712 B</code> pure ASM · Qwen3-0.6B Q8_0 · <code>49.6</code> prefill / <code>49.2 tok/s</code> decode (2T)<br/>
      <a href="videos/demo3-llmasm-inference.mp4">▶ MP4 (81 KB)</a></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <strong>Demo 4 · 24.2 KB Bare-Metal SMP OS (QEMU TCG)</strong><br/>
      <a href="videos/demo4-baremetal-os-qemu.mp4">
        <img src="assets/demo4-baremetal-os-qemu.gif" alt="Demo 4: 24.2 KB Bare-Metal OS under QEMU TCG" width="100%"/>
      </a><br/>
      <sub><code>24,252 B</code> ELF · 2/2 cores APIC · boot <code>298 ms</code> · <code>1.34</code> / <code>0.82 tok/s</code> (21s wall)<br/>
      <a href="videos/demo4-baremetal-os-qemu.mp4">▶ MP4 (174 KB)</a></sub>
    </td>
  </tr>
</table>

---

### Benchmarks & Architecture

<div align="center">
  <img src="assets/benchmarks.svg" alt="Measured Telemetry and Stress-Test Benchmarks" width="100%"/>
  <br/><br/>
  <img src="assets/architecture.svg" alt="Boat Cloud Sandbox Architecture" width="100%"/>
</div>

> **Key Finding:** In `unkernel v0.2.0`, inline mode (`worker: false`) retains **`+26.1 MiB/VM`** after `vm.stop()` + `gc()` and degrades `102 → 274 ms/VM`. Using **`worker: true`** destroys each V8 isolate on exit, delivering **flat RSS (`1.3 GiB` peak → `866 MiB` end)** and **0 errors across 1,000 VMs**.

---

<details>
<summary><strong>Exact Commands, Environment &amp; Honest Scope Notes</strong></summary>

#### Environment
- **Host**: [boat.dev](https://boat.dev) `default` (`4 vCPU AMD EPYC, 7.8 GiB RAM`) for Demos 1–4; `large` (`8 vCPU, 15.6 GiB RAM`) for Demo 5 (`Ubuntu 24.04`, kernel `6.8.0-117-generic`).
- **Stack**: `Node v24.22.3` (`--experimental-wasm-jspi`), `unkernel v0.2.0-261127-3b71fa5`, `NASM 2.16.01`, `qemu-system-x86_64 8.2.2` (TCG), `asciinema 2.4.0`, `agg 1.9.0`, `ffmpeg` (`920×644`, `yuv420p`, `libx264 -crf 20`).

#### Reproducible Commands
```bash
# Demo 1 — 20-VM fleet + snapshot + clone
node --experimental-wasm-jspi scripts/fleet.mjs 20

# Demo 2 — CLI host mount + live internet
mkdir -p work && echo "hello from the host" > work/host.txt && rm -f work/guest.txt
npx unkernel --timeout 60 --mount ./work:/work --input '{2}uname -a\n{1}cat /work/host.txt\n{1}echo from-guest > /work/guest.txt\n{1}wget -qO- http://example.com | grep -o "<title>.*</title>"\n{3}poweroff\n'
cat work/guest.txt

# Demo 3 — llm.asm native Linux inference (build/asm-llm: 14,712 B)
./build/asm-llm -m models/qwen3-0.6b-q8_0.asmbin -p "Explain how a CPU cache works in 3 concise sentences." -n 80 -t 2

# Demo 4 — 24.2 KB bare-metal OS under QEMU TCG (build/asm-llm-os.elf: 24,252 B)
qemu-system-x86_64 -cpu max -m 1280M -smp 2 -kernel build/asm-llm-os.elf -initrd models/qwen3-0.6b-q8_0.asmbin -nographic -no-reboot -append 'prompt="Say hello in five words." max_tokens=8 think=0 shutdown=1'

# Demo 5 — 1,320-microsandbox stress test on Boat large (320 simultaneous live + 1,000 fleet)
node --experimental-wasm-jspi scripts/stress-1000.mjs 1000 320 16
```

#### Not Reproduced
- **`llm.asm/04-ring1-kernel-surgeon` (Ring -1 hypervisor)**: Requires KVM, AMD SVM+NPT, 24 cores, Linux 5.15 guest, and `MiniCPM5-2B`.
- **1,000 *simultaneously* resident VMs on 16 GiB RAM**: `unkernel` enforces a `46 MiB` minimum guest RAM floor (`31.7 MiB/VM` live RSS), so `320` live VMs ran cleanly in `9.91 GiB` (`0 B` swap) on 16 GiB RAM; `1,000` *simultaneous* VMs require ~32 GiB RAM (`xlarge`), paired here with the full `1,000`-VM fleet stress wave (`1,320` verified total).

</details>

---

<div align="center">
  <a href="https://boat.dev">
    <img src="assets/boat-icon.svg" alt="boat.dev" width="34"/>
  </a><br/>
  <sub>Built, stress-tested, and recorded on <a href="https://boat.dev"><strong>boat.dev</strong></a> — cloud computers for your agents.</sub>
</div>
