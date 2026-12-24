"""One command to refresh the site: download new reports, check every figure, run the tests, build.
Usage: python pipeline/sync.py          Stops at the first problem, so a bad figure never reaches the build."""
import shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
NPM = shutil.which("npm") or sys.exit("Node.js is not installed. Get it from https://nodejs.org, then run this again.")
STEPS = [
    ("Downloading any new annual reports", [sys.executable, "pipeline/fetch.py"], ROOT),
    ("Checking every figure against its page", [sys.executable, "pipeline/facts.py"], ROOT),
    *([] if (ROOT / "web/node_modules").exists() else [("Installing the site's parts (first time only)", [NPM, "ci"], ROOT / "web")]),
    ("Testing the calculations", [NPM, "test"], ROOT / "web"),
    ("Building the site", [NPM, "run", "build"], ROOT / "web"),
]
for title, cmd, cwd in STEPS:
    print(f"\n== {title}", flush=True)
    if subprocess.run(cmd, cwd=cwd).returncode: sys.exit(f"\nStopped at: {title}. Fix the message above and run this again.")
print("\nDone. The finished site is in web/dist. Upload that folder to publish it.")
