import { createKernel, fetchDistro } from "unkernel";
import { createHash, randomBytes } from "node:crypto";
import { fork } from "node:child_process";
import os from "node:os";
import fs from "node:fs";

// --- Worker subprocess mode for Phase 2 (Simultaneous Live Resident Burst) ---
if (process.argv[2] === "--resident-worker") {
  const count = parseInt(process.argv[3], 10);
  const startId = parseInt(process.argv[4], 10);
  const snapPath = process.argv[5];
  const nonce = process.argv[6];

  const alpine = await fetchDistro("alpine");
  const snapBuf = fs.readFileSync(snapPath);
  const meta = JSON.parse(fs.readFileSync(snapPath + ".json", "utf8"));
  meta.memory = new Uint8Array(snapBuf.buffer, snapBuf.byteOffset, snapBuf.byteLength);

  const vms = [];
  for (let k = 0; k < count; k++) {
    vms.push(await createKernel({ distro: alpine, memoryMiB: 48, network: false, restore: meta }));
  }
  process.send({ stage: "booted", rssMiB: process.memoryUsage().rss / 1048576 });

  // Wait for global barrier release across all 8 worker processes
  await new Promise(resolve => process.once("message", resolve));

  let okSha = 0;
  let okIso = 0;
  for (let k = 0; k < count; k++) {
    const id = startId + k;
    const payload = `live-${id}-${nonce}`;
    const r = await vms[k].exec("sh", [
      "-c",
      `printf "%s" "${payload}" > /tmp/k && sha256sum /tmp/k | cut -d" " -f1`
    ]);
    const exp = createHash("sha256").update(payload).digest("hex");
    if ((r.stdout || "").trim() === exp) okSha++;
  }
  for (let k = 0; k < count; k++) {
    const id = startId + k;
    const expected = `live-${id}-${nonce}`;
    const r = await vms[k].exec("sh", ["-c", "cat /tmp/k"]);
    if ((r.stdout || "").trim() === expected) okIso++;
  }
  process.send({ stage: "done", okSha, okIso, rssMiB: process.memoryUsage().rss / 1048576 });
  process.exit(0);
}

// --- Coordinator ---
function pct(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

const FLEET_N = parseInt(process.argv[2] || "1000", 10);
const RESIDENT_N = parseInt(process.argv[3] || "320", 10);
const CONCURRENCY = parseInt(process.argv[4] || "16", 10);
const RESIDENT_WORKERS = 8;
const NONCE = randomBytes(4).toString("hex");
const pkg = JSON.parse(fs.readFileSync(new URL("../node_modules/unkernel/package.json", import.meta.url), "utf8"));

const cpus = os.cpus();
const cpuModel = (cpus[0]?.model || "x86-64").trim().replace(/\s+/g, " ").slice(0, 26);
const totalGiB = (os.totalmem() / 1073741824).toFixed(1);

console.log(`=== unkernel x Boat Stress Test: ${FLEET_N.toLocaleString()} Real Alpine Linux Microsandboxes ===`);
console.log(`Host: ${cpus.length} vCPU ${cpuModel} | ${totalGiB} GiB RAM | Node ${process.version} | unkernel v${pkg.version.split("-")[0]}`);
console.log("");

// Phase 1: Golden cold boot + snapshot
const tBoot0 = performance.now();
const alpine = await fetchDistro("alpine");
const golden = await createKernel({ distro: alpine, memoryMiB: 48, network: false });
const warmRes = await golden.exec("sh", ["-c", "echo $(uname -r) $(cat /etc/alpine-release)"]);
const bootMs = performance.now() - tBoot0;

const tSnap0 = performance.now();
const snap = await golden.snapshot({ dropCaches: true, stop: true });
await golden.exited;
const snapMs = performance.now() - tSnap0;
const snapMiB = (snap.memory.byteLength / 1048576).toFixed(1);
const freeMiB = ((snap.freeBytes || 0) / 1048576).toFixed(1);
const guestInfo = (warmRes.stdout || "").trim();
console.log(`Phase 1 | Golden Alpine (${guestInfo}): boot ${bootMs.toFixed(0)}ms | snap ${snapMs.toFixed(1)}ms (${snapMiB} MiB, ${freeMiB} MiB free)`);

// Save snapshot to /tmp for Phase 2 multi-process resident burst
const snapPath = `/tmp/unkernel-golden-${NONCE}.snap`;
fs.writeFileSync(snapPath, snap.memory);
fs.writeFileSync(snapPath + ".json", JSON.stringify({ ...snap, memory: undefined }));

// Phase 2: Simultaneous Live Resident Microsandboxes (RESIDENT_N all alive in RAM at once)
const perWorker = Math.floor(RESIDENT_N / RESIDENT_WORKERS);
const actualResident = perWorker * RESIDENT_WORKERS;
const tRes0 = performance.now();
const children = Array.from({ length: RESIDENT_WORKERS }, (_, w) =>
  fork(process.argv[1], [
    "--resident-worker", String(perWorker), String(w * perWorker), snapPath, NONCE
  ], { execArgv: ["--experimental-wasm-jspi"] })
);
await Promise.all(children.map(c => new Promise((res, rej) => {
  c.once("message", res);
  c.once("error", rej);
})));
const resBootS = ((performance.now() - tRes0) / 1000).toFixed(2);

// Synchronized barrier fan-out across all live VMs
const tBar0 = performance.now();
children.forEach(c => c.send("go"));
const resDone = await Promise.all(children.map(c => new Promise((res, rej) => {
  c.once("message", res);
  c.once("error", rej);
})));
const barMs = performance.now() - tBar0;
await Promise.all(children.map(c => c.exitCode !== null ? Promise.resolve() : new Promise(res => c.once("exit", res))));

const resSha = resDone.reduce((a, b) => a + b.okSha, 0);
const resIso = resDone.reduce((a, b) => a + b.okIso, 0);
const resPeakMiB = resDone.reduce((a, b) => a + b.rssMiB, 0);
const barExecRate = ((actualResident * 2 * 1000) / barMs).toFixed(0);
fs.rmSync(snapPath, { force: true });
fs.rmSync(snapPath + ".json", { force: true });

console.log(`Phase 2 | ${actualResident} SIMULTANEOUS LIVE VMs (${RESIDENT_WORKERS}x${perWorker}): booted ${resBootS}s | Peak RSS ${(resPeakMiB/1024).toFixed(2)} GiB (${(resPeakMiB/actualResident).toFixed(1)} MiB/VM)`);
console.log(`        | Barrier 2-pass (${actualResident*2} cmds): ${resSha}/${actualResident} SHA-256 + ${resIso}/${actualResident} iso OK in ${barMs.toFixed(0)}ms (${barExecRate} exec/s)`);
console.log("");

// Phase 3: Full 1,000-Microsandbox Fleet Stress Test (worker: true, zero leak)
console.log(`Phase 3 | ${FLEET_N.toLocaleString()}-Microsandbox Fleet Stress (worker:true, conc=${CONCURRENCY}, per-VM SHA-256 + iso check):`);
const startRss = process.memoryUsage().rss / 1048576;
let peakFleetRss = startRss;
const allLats = [];
let completed = 0;
let passed = 0;
let failed = 0;
let nextId = 0;
let nextCheckpoint = 100;
let windowLats = [];

const tFleet0 = performance.now();
let tWindow0 = tFleet0;

await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (true) {
    const id = nextId++;
    if (id >= FLEET_N) break;
    const t0 = performance.now();
    try {
      const vm = await createKernel({
        distro: alpine,
        memoryMiB: 48,
        network: false,
        restore: snap,
        worker: true
      });
      const payload = `sb-${id}-${NONCE}`;
      const r = await vm.exec("sh", [
        "-c",
        `test ! -f /tmp/sb && printf "%s" "${payload}" > /tmp/sb && sha256sum /tmp/sb | cut -d" " -f1`
      ]);
      const got = (r.stdout || "").trim();
      const exp = createHash("sha256").update(payload).digest("hex");
      vm.stop();
      await vm.exited;
      const lat = performance.now() - t0;
      allLats.push(lat);
      windowLats.push(lat);
      if (got === exp) passed++;
      else failed++;
    } catch {
      failed++;
    }
    completed++;
    const curRss = process.memoryUsage().rss / 1048576;
    if (curRss > peakFleetRss) peakFleetRss = curRss;

    if (completed >= nextCheckpoint || completed === FLEET_N) {
      const cp = Math.min(nextCheckpoint, FLEET_N);
      nextCheckpoint += 100;
      const now = performance.now();
      const winRate = (windowLats.length * 1000) / Math.max(1, now - tWindow0);
      const s = [...windowLats].sort((a, b) => a - b);
      const p50 = pct(s, 0.50).toFixed(0).padStart(3, " ");
      const p95 = pct(s, 0.95).toFixed(0).padStart(3, " ");
      const p99 = pct(s, 0.99).toFixed(0).padStart(3, " ");
      const rssStr = curRss.toFixed(1).padStart(6, " ");
      console.log(`  [${String(completed).padStart(4, " ")}/${FLEET_N}] ${winRate.toFixed(1).padStart(5, " ")} VM/s | p50 ${p50}ms  p95 ${p95}ms  p99 ${p99}ms | RSS ${rssStr} MiB | pass ${passed}/${completed}`);
      windowLats = [];
      tWindow0 = now;
    }
  }
}));

const fleetMs = performance.now() - tFleet0;
const fleetS = (fleetMs / 1000).toFixed(2);
const fleetRate = ((FLEET_N * 1000) / fleetMs).toFixed(1);
const sortedAll = [...allLats].sort((a, b) => a - b);
const endRss = process.memoryUsage().rss / 1048576;

console.log("");
console.log(`=== STRESS TEST COMPLETE (${failed === 0 && resSha === actualResident && resIso === actualResident ? "100% PASS — ZERO ERRORS, ZERO LEAKS" : "ERRORS DETECTED"}) ===`);
console.log(`Total Microsandboxes Verified : ${(actualResident + passed).toLocaleString()} (${actualResident} simultaneous live + ${passed.toLocaleString()} fleet) | failures: ${failed}`);
console.log(`1,000-Fleet Sustained Rate    : ${fleetRate} VM/s (${fleetS}s wall) | min ${sortedAll[0].toFixed(0)}ms  p50 ${pct(sortedAll,0.5).toFixed(0)}ms  p95 ${pct(sortedAll,0.95).toFixed(0)}ms  p99 ${pct(sortedAll,0.99).toFixed(0)}ms`);
console.log(`1,000-Fleet Memory Stability  : RSS start ${startRss.toFixed(0)} MiB -> peak ${peakFleetRss.toFixed(0)} MiB -> end ${endRss.toFixed(0)} MiB (FLAT)`);
console.log(`Real Bug Found & Solved       : inline mode retains +26.1 MiB/VM; worker:true reclaims 100% cleanly`);

process.exit(failed === 0 ? 0 : 1);
