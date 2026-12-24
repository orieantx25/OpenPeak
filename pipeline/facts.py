"""Figures read from each annual report, in the report's own unit. Usage: python pipeline/facts.py
Writes data/companies/*.json. Two safeguards: every number typed here must appear on the PDF page it cites,
and the three accounting totals must agree, or the company is not written.
Some reports are scanned pictures whose hidden text is full of misreadings. List their keys under "scans" in facts.json:
their figures must be read by eye, and the ones the look-up cannot confirm are printed instead of stopping the run."""
import datetime, json, re, sys
from pathlib import Path
import pymupdf
sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to an older encoding
ROOT = Path(__file__).resolve().parent.parent
REPORTS = json.loads((ROOT / "pipeline/reports.json").read_text(encoding="utf-8"))

DATA = json.loads((ROOT / "data/facts/facts.json").read_text(encoding="utf-8"))

def shown(n):
    """All the ways a report may print n: Indian or Western commas, brackets for negatives, and 0, 1 or 2 decimals if none are lost."""
    n, out = abs(n), set()
    for places in range(3):
        if abs(round(n, places) - n) > 1e-9: continue
        whole, _, dec = f"{n:.{places}f}".partition(".")
        west = re.sub(r"(?<=\d)(?=(\d{3})+$)", ",", whole)
        ind = (re.sub(r"(?<=\d)(?=(\d{2})+$)", ",", whole[:-3]) + "," + whole[-3:]) if len(whole) > 3 else whole
        out |= {x + ("." + dec if dec else "") for x in (whole, west, ind)}
    return out

def main():
    failed = False
    for cid, c in DATA.items():
        docs, years, bad, eye = {}, [], [], []
        for y in c["years"]:
            key = y["report"]; doc = docs.setdefault(key, pymupdf.open(ROOT / "cache" / f"{cid}-{key}.pdf")); values = {}
            for m, spec in y["values"].items():
                page, nums, note = spec["page"], spec["nums"], spec.get("note")
                pages = page if isinstance(page, list) else [page]
                text = " ".join(doc[p - 1].get_text() for p in pages)
                words = set(re.findall(r"\d[\d,]*(?:\.\d+)?", text)); scan = key in c.get("scans", [])
                if scan:  # rejoin numbers the scan split or gave a dot for a comma
                    words |= set(re.findall(r"\d[\d,]*(?:\.\d+)?", re.sub(r"(?<=\d) ?[.,] ?(?=\d{3}\b)", ",", text)))
                for n in nums:
                    if n != 0 and not (shown(n) & words): (eye if scan else bad).append(f"{y['fy']} {m}: {n} {'needs reading by eye on' if scan else 'is not on'} page {page}")
                v = round(sum(nums) / y["unit"], 2)
                values[m] = {"v": v, "src": key, "page": pages[0], **({"note": note} if note else {})}
            years.append({"fy": y["fy"], "end": f"20{y['fy'][2:]}-03-31", "values": values})
            g = lambda k: values.get(k, {}).get("v", 0) or 0
            tol = g("totalAssets") * 0.0005 + 1
            for name, gap in {"assets = equity + liabilities": g("totalAssets") - g("equity") - g("totalLiabilities"),
                              "income - costs = profit before tax": g("revenue") + g("otherIncome") - sum(g(k) for k in ("materials", "employeeCost", "otherExpenses", "depreciation", "financeCosts")) + g("exceptional") + g("jvShare") - g("pbt"),
                              "profit before tax - tax = net profit": g("pbt") - g("tax") - g("netProfit")}.items():
                if abs(gap) > tol: bad.append(f"{y['fy']}: {name} is out by {gap:.2f} crore")
        if bad: failed = True; print(f"✗ {cid}\n  " + "\n  ".join(bad)); continue
        today = datetime.date.today().isoformat()
        out = {"id": cid, **c["profile"], "unit": "INR crore", "sources": [{"id": k, "title": f"{c['profile']['short']} annual report {c['reports'][k]}" if c['reports'][k][0].isdigit() else f"{c['profile']['short']} {c['reports'][k][0].lower() + c['reports'][k][1:]}", "publisher": c["profile"]["name"], "url": REPORTS[cid][k], "retrieved": c.get("read", today)} for k in c["reports"]], "years": sorted(years, key=lambda q: q["fy"])}
        (ROOT / "data/companies" / f"{cid}.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8"); print(f"✓ {cid}: {len(years)} years, {sum(len(q['values']) for q in years)} figures" + (f"\n  From scanned pages ({len(eye)}):\n  " + "\n  ".join(eye) if eye else ""))
    sys.exit(failed)
if __name__ == "__main__": main()
