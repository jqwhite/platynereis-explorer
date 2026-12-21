"""Generate a self-contained GitHub Pages site and a classic Observable cell."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "docs"
DATA = SITE / "data"
NOTEBOOK = ROOT / "observable"
DATA_VERSION = "469556c4c48fe0e615472fd8f9c560bb1f5ac208"
NOTEBOOK_URL = "https://observablehq.com/@jqwhite/platynereis-gene-expression"
PAGES_URL = "https://jqwhite.github.io/platynereis-explorer/"


def read(file):
    return file.read_text(encoding="utf-8")


def inline(value):
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def source(notebook=False):
    css = read(ROOT / "style.css").strip()
    panel = read(ROOT / "panel.html").strip()
    if notebook:
        # Observable supplies the notebook title in its introductory Markdown cell.
        panel = panel.replace("  <h1><i>Platynereis</i> gene expression</h1>\n", "")
    label, url = ("Full-width explorer", PAGES_URL) if notebook else ("Observable notebook", NOTEBOOK_URL)
    link = f'<a href="{url}" target="_blank" rel="noopener noreferrer">{label} ↗</a>' if url else ""
    panel = panel.replace("__OTHER_EDITION__", link)
    if any(s in css + panel for s in ("`", "${")):
        raise ValueError("Unescaped literal inside JS template")
    return read(ROOT / "explorer.js").strip().replace("__STYLE__", css).replace("__HTML__", panel)


def build_site():
    head = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">
<title>Platynereis gene expression · Jamie White</title>
<meta name="description" content="Trace 11,086 transcripts through the first three divisions of a Platynereis dumerilii embryo. Explore cell averages and compare branches of the lineage.">
<style>
html{background:#f4f7f6;color:#102f40}body{margin:0 auto;background:#fff;max-width:1000px;min-height:100vh;padding:clamp(10px,3vw,35px) clamp(10px,4vw,50px);box-sizing:border-box}
</style></head>
<body><main id="viewer"><noscript>Enable JavaScript to explore the embedded transcript table and embryo drawings.</noscript></main>
<script>
"use strict";
"""
    values = {
        "matrix": read(DATA / "avg_exprs_cell.tsv"),
        "indexRows": json.loads(read(DATA / "transcript-index.json")),
        "artwork": read(DATA / "spiral.svg"),
    }
    assignments = "".join(f"const {k} = {inline(v)};\n" for k, v in values.items())
    tail = """const viewer=document.querySelector("#viewer");
try{ viewer.replaceChildren(explorer(matrix,indexRows,artwork,null,location.hash)); }
catch(e){ viewer.textContent="Unable to load the expression table. "+e.message; throw e; }
})();
</script></body></html>
"""
    return head + source() + "\n(() => {\n" + assignments + tail


def build_notebook():
    # Only data are fetched. The entire viewer implementation is editable in the notebook.
    prefix = """expressionExplorer = {
  const base = "https://raw.githubusercontent.com/jqwhite/platynereis-explorer/__VERSION__/docs/data/";
  async function readData(name, json=false) {
    const response = await fetch(base + name);
    if (!response.ok) throw Error("Could not load " + name + " (HTTP " + response.status + ").");
    return json ? response.json() : response.text();
  }
  const [matrix, annotations, artwork] = await Promise.all([
    readData("avg_exprs_cell.tsv"),
    readData("transcript-index.json", true),
    readData("spiral.svg")
  ]);
  return explorer(matrix, annotations, artwork, invalidation);

"""
    return prefix.replace("__VERSION__", DATA_VERSION) + source(True) + "\n}\n"


if __name__ == "__main__":
    NOTEBOOK.mkdir(exist_ok=True)
    (SITE / "index.html").write_text(build_site(), encoding="utf-8")
    (NOTEBOOK / "explorer.ojs").write_text(build_notebook(), encoding="utf-8")
