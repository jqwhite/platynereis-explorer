# Data for the *Platynereis* explorer

## Expression and cell outlines

Bruno C. Vellutini (Tomancak Group, MPI-CBG) supplied the cell averages and drawings for this visualization project in 2020. See [his research on early cell fate specification in annelids](https://brunovellutini.com/research/).

- `avg_exprs_cell.tsv` is the original tab-delimited table, renamed from `avg_exprs_cell.csv`. The first, unlabeled field contains the transcript ID. Each of the 16 other columns contains a mean for one cell or stage. The source table specifies neither units nor normalization. It contains no replicate counts or uncertainty estimates.
- `spiral.svg` retains the five compound paths covering the measured stages. Unused layers, metadata, and the later 16-cell stage were removed. The paths use the original coordinates. The explorer separates them into individually selectable regions and supplies the labels and color scale.

## Transcript annotations

Vellutini, B. C., Handberg-Thorsager, M., and Tomancak, P. (2024). [*Platynereis dumerilii* full-length transcriptome of developmental stages](https://doi.org/10.5281/zenodo.14250773), v1.0.0, Zenodo, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

`transcript-index.json` is a reduced, reformatted extract from `4-Pdum_co_longest_annotations.tsv` in that release. We selected the 11,086 exact matches to the expression table, retained the predicted gene, and parsed the protein description into fields. No sequences are included. The annotation license applies to this extract. The expression table and drawings have separate provenance.

| Position | Field |
| --- | --- |
| 0 | Transcript ID from Query Sequence |
| 1 | Predicted Gene |
| 2 | Protein description |
| 3 | Organism of the protein match |
| 4 | Gene label of the matching protein, when supplied |

Missing fields are empty strings. Several transcripts can have the same predicted gene or protein match. The explorer keeps their expression profiles separate.

## Recreate the search index

Download [the annotation archive](https://zenodo.org/records/14250773/files/4-Pdum_co_longest_annotations.zip?download=1) and extract it outside the repository. From the repository root, run the following command with the extracted file's location.

```sh
python3 prepare.py docs/data/avg_exprs_cell.tsv /path/to/4-Pdum_co_longest_annotations.tsv docs/data/transcript-index.json
```

The extracted TSV has SHA-256 `6da8ed3e639651347be8a728c981deaade798b43c946bde90da8fc6a987ad9c0`. The generated index has SHA-256 `5f7b6470364fcddfc74ccdc040038e727bec235122d61e6ec5b40c458829720e`.
