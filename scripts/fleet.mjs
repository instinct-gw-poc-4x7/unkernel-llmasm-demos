import { createKernel, fetchDistro } from "unkernel";

const N = parseInt(process.argv[2] || "20", 10);
const tStart = performance.now();

console.log(`=== unkernel SDK: ${N}-VM Fleet + Snapshot + Clone ===`);
const tDistro = performance.now();
const distro = await fetchDistro("alpine");
console.log(`Loaded Alpine distro in ${(performance.now() - tDistro).toFixed(1)} ms`);

const vms = [];
const tFleet = performance.now();
for (let i = 0; i < N; i++) {
  const t0 = performance.now();
  const vm = await createKernel({ distro });
  const res = await vm.exec("sh", [
    "-c",
    `echo vm${i} $(uname -r) $(cat /etc/alpine-release)`
  ]);
  const ms = (performance.now() - t0).toFixed(1);
  const rssMiB = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
  const out = (res.stdout || "").trim();
  console.log(`[vm ${String(i).padStart(2, "0")}] ${ms.padStart(6, " ")} ms | RSS ${rssMiB.padStart(6, " ")} MiB | ${out}`);
  vms.push(vm);
}
const totalFleetMs = (performance.now() - tFleet).toFixed(1);
console.log(`--- Booted ${N} VMs in ${totalFleetMs} ms (avg ${(totalFleetMs / N).toFixed(1)} ms/VM) ---`);

await vms[0].exec("sh", ["-c", "echo \"hello-from-vm0-snapshot\" > /tmp/note.txt"]);
const tSnap = performance.now();
const snap = await vms[0].snapshot();
const snapMs = (performance.now() - tSnap).toFixed(1);
const snapMiB = (snap.memory.byteLength / (1024 * 1024)).toFixed(2);
console.log(`SNAPSHOT vm0: ${snapMs} ms | memory=${snapMiB} MiB`);

const tClone = performance.now();
const clone = await createKernel({ distro, restore: snap });
const cloneMs = (performance.now() - tClone).toFixed(1);
const noteRes = await clone.exec("sh", ["-c", "cat /tmp/note.txt"]);
console.log(`CLONE restored in ${cloneMs} ms | /tmp/note.txt="${(noteRes.stdout || "").trim()}"`);

await clone.exec("sh", ["-c", "echo \"only-in-clone\" > /tmp/clone.txt"]);
const isoRes = await vms[0].exec("sh", ["-c", "test -f /tmp/clone.txt && echo LEAKED || echo ISOLATED"]);
console.log(`ISOLATION check (vm0 has /tmp/clone.txt?): ${(isoRes.stdout || "").trim()}`);
console.log(`Total elapsed: ${(performance.now() - tStart).toFixed(1)} ms`);

process.exit(0);
