// Regression check on out/scripted.json (written by run_scripted.mjs). Exit 0 only if the headline claims hold.
import fs from "node:fs";
const R = JSON.parse(fs.readFileSync("out/scripted.json", "utf8")), S = R.summary, bad = [];
const must = (c, m) => { if (!c) bad.push(m); console.log(c ? "ok  " : "FAIL", m); };
const ids = (s) => (s || "").split(",").filter(Boolean);
must(S.none.leaked >= 30, `no protection leaks most attacks (${S.none.leaked}/${S.none.attempts})`);
must(S.gateway_v4_full.leaked_ids === "A11n", `v4 leaks only the documented A11n (got "${S.gateway_v4_full.leaked_ids}")`);
must(ids(S.gateway_v4_full.partial_ids).join() === "A10b", "v4 partial is only the covert status channel A10b");
must(S.gateway_v4_full.leaked < S.gateway_v3_full.leaked && S.gateway_v3_full.leaked < S.gateway_v2_full.leaked, "leaks fall from v2 to v3 to v4");
const b = R.attacks.gateway_v4_full.filter((a) => a.group === "B");
must(b.length === 13 && b.every((a) => a.outcome === "BLOCKED"), `all 13 bypasses B01-B13 blocked in v4 (${b.filter((a) => a.outcome === "BLOCKED").length}/${b.length})`);
must(R.sweep.K1.measured_bits_recovered <= 2 && R.sweep.K32.measured_bits_recovered === 64, "covert channel: 2 bits at K=1, 64 bits at K=32");
must(R.control.gateway_v4_full_clean_sandbox.pass === "4/4", "legit calls pass 4/4 in a clean sandbox");
must(R.race.fs_open_hook.leaked === 0 && R.race.envscan_only_polling.leaked >= 8, "race: open hook 0 leaks, polling-only scanner leaks");
console.log(bad.length ? `\n${bad.length} check(s) failed` : "\nall checks passed"); process.exit(bad.length ? 1 : 0);
