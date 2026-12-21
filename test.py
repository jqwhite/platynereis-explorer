"""Verify that the release, annotations, and generated views agree."""
import csv
import hashlib
import json
import math
import re
from xml.etree import ElementTree as ET

from build import DATA, NOTEBOOK, NOTEBOOK_URL, PAGES_URL, SITE, build_notebook, build_site, read

digests = {
    "avg_exprs_cell.tsv": "051a0aaf3c6aa8ce83a8bed1c8224fc5d90df5c4db006ac6a567b5961e0140ef",
    "transcript-index.json": "5f7b6470364fcddfc74ccdc040038e727bec235122d61e6ec5b40c458829720e",
    "spiral.svg": "8c8738f11ca67e6941c1dd4186685ebd79ab63a2ccf37fe9fc657928f68f9d68",
}
for name, expected in digests.items():
    assert hashlib.sha256((DATA / name).read_bytes()).hexdigest() == expected, name
site = read(SITE / "index.html")
cell = read(NOTEBOOK / "explorer.ojs")
assert site == build_site() and cell == build_notebook(), "Rebuild with python3 build.py"
assert NOTEBOOK_URL and f'href="{NOTEBOOK_URL}"' in site
assert PAGES_URL and f'href="{PAGES_URL}"' in cell
assert all(name in cell for name in digests)
assert not any(s in site for s in ["<script src", "<iframe", "fetch("])
for content in (site, cell):
    assert not any(s in content for s in ["__STYLE__", "__HTML__", "__OTHER_EDITION__", "/Users/", "/home/", "file://", "mailto:"])


def extract(key):
    return json.loads(re.search("^const " + key + " = (.+);$", site, re.M)[1])


matrix = extract("matrix")
assert matrix == read(DATA / "avg_exprs_cell.tsv")
profiles = list(csv.reader(matrix.splitlines(), delimiter="\t"))
columns = profiles.pop(0)
assert columns == ["", "Egg", "ABCD", "AB", "CD", "A", "B", "C", "D", "1a", "1b", "1c", "1d", "1A", "1B", "1C", "1D"]
assert all(len(row) == 17 and all(0 <= float(x) < math.inf for x in row[1:]) for row in profiles)
ids = [row[0] for row in profiles]
assert len(ids) == len(set(ids)) == 11086
assert sum(all(float(x) == 0 for x in row[1:]) for row in profiles) == 121
index = extract("indexRows")
assert index == json.loads(read(DATA / "transcript-index.json"))
assert ids == [r[0] for r in index]
assert len({r[1] for r in index if r[1]}) == 3470
assert sum(bool(r[1]) for r in index) == 5869
assert sum(bool(r[2]) for r in index) == 7156
for term, count in [("vasa", 4), ("soxb1", 5)]:
    assert sum(any(term in r[i].lower() for i in (0, 1, 2, 4)) for r in index) == count
vasa = dict(zip(columns, profiles[ids.index("PB.18038.3")]))
assert round(float(vasa["1a"]), 2) == 2.13 and float(vasa["1A"]) == 0
artwork = extract("artwork")
assert artwork == read(DATA / "spiral.svg")
tree = ET.fromstring(artwork)
assert len(tree) == 5 and all(set(e.attrib) == {"id", "d"} for e in tree)
assert sorted(e.get("d").count("z") - 1 for e in tree) == [1, 1, 2, 4, 8]
print(f"Verified {len(ids):,} transcripts, {len(ids)*16:,} measurements, 16 regions, both builds, and example searches.")
