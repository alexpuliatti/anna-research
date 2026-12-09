"""Build docs/index.html with Python 3 and pandoc; PANDOC can specify its path."""
import base64
import csv
import html
import json
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
inputs = [ROOT / "README.md", *sorted((ROOT / "evidence").glob("*.md")), ROOT / "RESEARCH-LOG.md"]
routes = {p: "report" if p.name == "README.md" else p.stem for p in inputs}
datasets = {}
for path in sorted((ROOT / "data").glob("*.csv")):
    with path.open(newline="") as stream:
        datasets[path.stem] = list(csv.DictReader(stream))

def document(path):
    rendered = subprocess.check_output([
        os.environ.get("PANDOC", "pandoc"), "-f", "gfm", "-t", "html5",
        "--wrap=none", "--id-prefix", routes[path] + "-", str(path)
    ], text=True)
    def link(match):
        attr, original = match.groups()
        url = html.unescape(original)
        if url.startswith(("http:", "https:", "#")):
            return match.group(0)
        local = (path.parent / url).resolve()
        if local == ROOT / "docs/index.html":
            value = "#overview"
        elif local in routes:
            value = "#" + routes[local]
        elif local.suffix == ".csv":
            value = "#data/" + local.stem
        elif attr == "src" and local.suffix == ".png":
            value = "data:image/png;base64," + base64.b64encode(local.read_bytes()).decode()
        else:
            value = "https://github.com/alexpuliatti/anna-research/blob/main/" + str(local.relative_to(ROOT))
        return attr + '="' + html.escape(value, quote=True) + '"'
    return re.sub(r'(href|src)="([^"]+)"', link, rendered)

pages = []
for path in inputs:
    body = document(path)
    pages.append(f'<article class="paper" hidden id="doc-{routes[path]}">{body}</article>')
page = (SITE / "layout.html").read_text()
for key, value in {"TERRAIN": (SITE / "relief.svg").read_text(), "STYLE": (SITE / "style.css").read_text(), "ARTICLES": "\n".join(pages),
                   "DATA": json.dumps(datasets, ensure_ascii=False).replace("<", "\\u003c"),
                   "SCRIPT": (SITE / "explorer.js").read_text()}.items():
    page = page.replace("<!--" + key + "-->", value)
(ROOT / "docs").mkdir(exist_ok=True)
(ROOT / "docs/index.html").write_text(page)
