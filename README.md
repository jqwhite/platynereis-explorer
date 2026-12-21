# *Platynereis* gene expression explorer

[Open the interactive explorer](https://jqwhite.github.io/platynereis-explorer/) · [Open the Observable notebook](https://observablehq.com/@jqwhite/platynereis-gene-expression) · [Browse the data](docs/data/) · [Read the notebook code](observable/explorer.ojs)

**Two sister cells, two different readings.** [Open the Vasa example](https://jqwhite.github.io/platynereis-explorer/#transcript=PB.18038.3&cell=1a). At the eight-cell stage, the mean for transcript `PB.18038.3` is 2.13 in **1a** and zero in **1A**. Both cells descend from **A**. How does that pattern change if you choose another transcript with a Vasa protein match?

This explorer links drawings of the marine annelid *Platynereis dumerilii* to its cell lineage. It covers 11,086 transcripts, each with 16 measurements from the egg through the first three divisions.

## Explore the data

1. Search for **Vasa**. Choose any of the four matches, then step through the rest with the arrows. Protein matches and predicted genes are shown separately.
2. Select a cell in either view to pin its ancestry. The same branch stays highlighted as you change transcripts. **Link to this view** opens a shareable page with your transcript, pin, and scale.
3. Use **This transcript** to see the distribution within a row. Choose **All transcripts** to compare absolute values on a fixed color scale.
4. **Save SVG** exports both diagrams and the scale. **Values TSV** exports all 16 original values for the selected transcript.

The dashed line from Egg to ABCD marks successive observations. Solid branches show divisions. A zero in the table does not establish absence. The table lacks units, normalization details, and replicate-level uncertainty. Differences between cells are descriptive.

## Data and credit

Bruno C. Vellutini (Tomancak Group, MPI-CBG) supplied the cell averages and embryo outlines for this project in 2020. Bruno describes the [early blastomere study](https://brunovellutini.com/research/) on his research page. See also [the early cleavage pattern in Figure 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC5725810/#Fig2).

The gene search index is adapted from B. C. Vellutini, M. Handberg-Thorsager, and P. Tomancak (2024), [*Platynereis dumerilii* full-length transcriptome of developmental stages](https://doi.org/10.5281/zenodo.14250773), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). All 11,086 IDs matched the annotation file. Of these, 5,869 have a predicted gene and 7,156 have a protein match. [Data notes and index reconstruction](docs/data/README.md) describe the separate sources.

Jamie White conceived and directed the visualization project and built the original Observable prototype. ChatGPT implemented and tested this edition.

## Run it locally

Open [docs/index.html](docs/index.html) in a browser after cloning the repository. The file embeds its data and works offline. To rebuild and check both editions, use Python 3.9 or later with the standard library.

```sh
python3 build.py
python3 test.py
```

The build combines [explorer.js](explorer.js), [panel.html](panel.html), and [style.css](style.css). GitHub Pages serves the `docs` directory on `main`. The classic Observable notebook uses [a Markdown introduction](observable/introduction.md) and [one JavaScript cell](observable/explorer.ojs) that fetches the three data files at a fixed Git revision. To update the dataset, commit the data, update `DATA_VERSION` in [build.py](build.py), rebuild, and run the checks before updating the notebook.
