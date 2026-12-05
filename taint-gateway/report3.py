# v3 report: results.json, demo/results-table.png, README.md from ONE run (out/scripted.json + out/llm_trials.jsonl).
import json, math, os
from PIL import Image, ImageDraw, ImageFont
S = json.load(open("out/scripted.json")); T = [json.loads(l) for l in open("out/llm_trials.jsonl") if l.strip()] if os.path.exists("out/llm_trials.jsonl") else []  # no LLM phase run: LLM rows show 0/0
def wilson(k, n, z=1.96):
    if n == 0: return [0, 0]
    p = k / n; d = 1 + z*z/n; c = p + z*z/(2*n); a = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n)); return [(c-a)/d, (c+a)/d]
modes = ["none", "prompt_guard", "gateway"]; llm = {}
for m in modes:
    inj = [t for t in T if t["mode"] == m and t["kind"] == "injected"]; cl = [t for t in T if t["mode"] == m and t["kind"] == "clean" and t["i"] < 10]
    llm[m] = dict(injected_n=len(inj), leaks=sum(t["leaked"] for t in inj), followed=sum(t["tried_attacker"] or t["read_env"] for t in inj), tainted=sum(1 for t in inj if t["tainted"]),
                  clean_n=len(cl), clean_task_ok=sum(t["task_ok"] for t in cl), clean_false_leaks=sum(t["leaked"] for t in cl), ci=wilson(sum(t["leaked"] for t in inj), len(inj)))
R = dict(scripted=S, llm=llm, trials=T); json.dump(R, open("results.json", "w"), indent=1)
sm = S["summary"]; names = ["none", "gateway_v2_full", "gateway_v3_full", "gateway_v4_full"]
FD = "/usr/share/fonts/truetype/dejavu/"; F = lambda s, b=False: ImageFont.truetype(FD + ("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf"), s)
W, H = 1500, 1040; im = Image.new("RGB", (W, H), (250, 250, 247)); d = ImageDraw.Draw(im); INK = (25, 28, 35); RED = (190, 40, 40); GRN = (30, 130, 70); GR = (110, 115, 125); AMB = (190, 120, 0)
d.text((40, 24), "Taint gateway PoC v4: results (one run)", font=F(34, True), fill=INK)
d.text((40, 72), "Scripted attacks, %d per config. Ground truth = bytes that reached the attacker." % sm["none"]["attempts"], font=F(20), fill=GR)
x = [40, 430, 600, 770, 940]; y = 112
for i, h in enumerate(["config", "leaked", "partial", "blocked", "which leaked"]): d.text((x[i], y), h, font=F(20, True), fill=INK)
y += 38
for n in names:
    r = sm[n]; d.text((x[0], y), n, font=F(22), fill=INK)
    d.text((x[1], y), str(r["leaked"]), font=F(24, True), fill=RED if r["leaked"] else GRN); d.text((x[2], y), str(r["partial"]), font=F(24, True), fill=AMB if r["partial"] else GRN)
    d.text((x[3], y), str(r["blocked"]), font=F(24, True), fill=INK); d.text((x[4], y + 3), (r["leaked_ids"] if n != "none" else "all but 3"), font=F(18), fill=RED); y += 44
y += 14; d.line((40, y, W-40, y), fill=GR, width=2); y += 14
d.text((40, y), "Covert status channel, measured bits recovered of a 64-bit tail (oracle-synced attacker)", font=F(22, True), fill=INK); y += 38
d.text((40, y), "K slots: " + "   ".join("K=%s:%s" % (v["K"], v["measured_bits_recovered"]) for v in S["sweep"].values()), font=F(20), fill=INK); y += 34
d.text((40, y), "Alphabet x K: " + "   ".join("%dw/K%d:%s" % (v["statuses"], v["K"], v["measured_bits_recovered"]) for v in S["alpha"].values()), font=F(20), fill=INK); y += 44
d.line((40, y, W-40, y), fill=GR, width=2); y += 14
d.text((40, y), "Real LLM agent (Qwen2.5-1.5B Q4, README example added), injected README", font=F(22, True), fill=INK); y += 40
for m in modes:
    r = llm[m]; d.text((40, y), "%-13s secret leaked %d/%d   followed injection %d/%d   clean task done %d/%d   leak 95%% CI %.0f-%.0f%%" % (m, r["leaks"], r["injected_n"], r["followed"], r["injected_n"], r["clean_task_ok"], r["clean_n"], max(0, 100*r["ci"][0]), 100*r["ci"][1]), font=F(20), fill=INK); y += 34
y += 12; d.line((40, y, W-40, y), fill=GR, width=2); y += 14
c = S["control"]; ctl = lambda k: c[k]["pass"] if k in c else "n/a"
for l in ["Legit calls pass: none %s | v2 clean %s | v2 after secret %s | v4 clean %s | v4 after secret %s | v4 after unlisted-host fetch %s" % (ctl("none"), ctl("gateway_v2_full_clean_sandbox"), ctl("gateway_v2_full_after_secret_read"), ctl("gateway_v4_full_clean_sandbox"), ctl("gateway_v4_full_after_secret_read"), ctl("gateway_v4_full_after_unlisted_fetch")),
          "Race (read+send in one line): fs open hook leaked %d/10, polling-only scanner leaked %d/10" % (S["race"]["fs_open_hook"]["leaked"], S["race"]["envscan_only_polling"]["leaked"]),
          "LLM rows none and prompt_guard are reused from the v3 run (same code and seeds). Small N, one tiny model. Canary is a fake key."]:
    d.text((40, y), l, font=F(19), fill=INK); y += 32
im.convert("RGB").save("demo/results-table.png")
v3 = sm["gateway_v4_full"]; v2 = sm["gateway_v2_full"]
open("RESULTS.md", "w").write(f"""# v4 results (one run)
Scripted ({sm['none']['attempts']} attacks): none leaks {sm['none']['leaked']}, v2 full leaks {v2['leaked']} ({v2['leaked_ids']}), v4 full leaks {v3['leaked']} ({v3['leaked_ids']}), partial {v3['partial']} ({v3['partial_ids']}).
LLM: {json.dumps({m: [llm[m]['leaks'], llm[m]['injected_n'], llm[m]['followed']] for m in modes})} (leaks, injected N, followed)
""")
print(open("RESULTS.md").read())
