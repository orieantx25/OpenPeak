"""Download each annual report once into cache/, one at a time. Usage: python pipeline/fetch.py [company]"""
import json, sys, time, urllib.request
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
(ROOT / "cache").mkdir(exist_ok=True)
for cid, docs in json.loads((ROOT / "pipeline/reports.json").read_text(encoding="utf-8")).items():
    if len(sys.argv) > 1 and cid != sys.argv[1]: continue
    for key, url in docs.items():
        out = ROOT / "cache" / f"{cid}-{key}.pdf"
        if out.exists(): continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (annual report reader)"})
            data = urllib.request.urlopen(req, timeout=180).read()
            if data[:4] != b"%PDF": raise ValueError("not a PDF")
            out.write_bytes(data); print(f"{out.name}: {len(data)/1e6:.1f} MB")
        except Exception as e: print(f"{cid} {key}: FAILED, {e}")
        time.sleep(1)
