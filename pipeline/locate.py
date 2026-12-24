"""Print the pages holding the consolidated balance sheet, profit and loss and cash flow.
Usage: python pipeline/locate.py cache/x.pdf [--text]"""
import re, sys
import pymupdf as fitz
doc = fitz.open(sys.argv[1])
KEYS = {"BALANCE SHEET": [r"total assets", r"total equity and liabilities", r"inventories", r"current liabilities"],
        "PROFIT AND LOSS": [r"revenue from operations", r"finance costs?", r"before.{0,30}tax", r"per (equity )?share"],
        "CASH FLOW": [r"operating activities", r"investing activities", r"financing activities", r"before.{0,30}tax"]}
for i, p in enumerate(doc):
    t = p.get_text(sort=True); low = re.sub(r"\s+", " ", t.lower())
    for name, keys in KEYS.items():
        if all(re.search(k, low) for k in keys) and len(re.findall(r"\d[\d,]*\.?\d*", t)) > 50:
            print(f"=== {name}: PDF page {i+1}, {'consolidated' if 'consolidated' in low else 'standalone?'}")
            if "--text" in sys.argv: print(t)
