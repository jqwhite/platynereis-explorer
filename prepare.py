"""Make a minimal lookup index using only IDs found in the expression matrix.
Run with Python 3.9+, no packages. Use the Zenodo v1 annotation TSV.
"""
import argparse, csv, hashlib, json, re
from pathlib import Path

def prepare(matrix, annotation, destination):
    with matrix.open(encoding="utf-8-sig", newline="") as f:
        rows = csv.reader(f, delimiter="\t")
        header = next(rows)
        assert header == ["","Egg","ABCD","AB","CD","A","B","C","D","1a","1b","1c","1d","1A","1B","1C","1D"], header
        ids = [r[0] for r in rows]
    allowed = set(ids)
    if len(allowed) != len(ids):
        raise ValueError("Duplicate transcript in expression table")
    data = {}
    with annotation.open(encoding="utf-8-sig") as f:
        columns = f.readline().rstrip("\r\n").split("\t")
        for line in f:
            values = line.rstrip("\r\n").split("\t")
            if values[0] not in allowed:
                continue
            if len(values) != len(columns):
                raise ValueError("Invalid annotation record for " + values[0])
            record = dict(zip(columns,values))
            key = record["Query Sequence"]
            if key in data:
                raise ValueError("Duplicate annotation for " + key)
            gene = record["Predicted Gene"].strip()
            desc = record["Description"].strip()
            # Protein hit name and organism are independent of the predicted gene.
            hit = species = hit_gene = ""
            if desc:
                match = re.fullmatch(r"(?:tr|sp)\|\S+ (.+?) OS=(.+?) OX=.*",desc)
                if match:
                    hit,species = match.groups()
                    g = re.search(r" GN=(\S+)",desc)
                    hit_gene = g[1] if g else ""
                else:
                    match = re.fullmatch(r"\S+ (.+?) \[(.+?)\]",desc)
                    if not match:
                        raise ValueError("Unrecognized hit format for " + key)
                    hit,species = match.groups()
            data[key] = [key,gene,hit,species,hit_gene]
    if set(data) != allowed:
        raise ValueError("Annotation and expression sets differ")
    compact = [data[key] for key in ids]
    destination.write_text(json.dumps(compact,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print("Transcripts",len(ids),"predicted names",sum(bool(x[1]) for x in compact),
          "unique symbols",len({x[1] for x in compact if x[1]}),"protein records",sum(bool(x[2]) for x in compact))
    print("Index bytes",destination.stat().st_size, "SHA-256",hashlib.sha256(destination.read_bytes()).hexdigest())

if __name__=="__main__":
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("matrix",type=Path,nargs="?",default=Path("docs/data/avg_exprs_cell.tsv"))
    a.add_argument("annotation",type=Path,nargs="?",default=Path("4-Pdum_co_longest_annotations.tsv"))
    a.add_argument("destination",type=Path,nargs="?",default=Path("docs/data/transcript-index.json"))
    args=a.parse_args()
    prepare(args.matrix,args.annotation,args.destination)
