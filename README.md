# Gene Lens Master

A Planet Zoo 2 mod that shows animal genetics where the game hides them. It was called Gene Lens until 0.2.1.

Status: 0.2.1 in development, not released yet.

## What it does

| Version | Where | What |
|---|---|---|
| 0.1 | Animal Trading & Storage: Trading and Storage tabs | A score badge on every animal's row, with these parts: |
| | | - the gene score, the mean of the genes that count for the animal, coloured by tier; |
| | | - four gene bars; |
| | | - **B**, the breeder score, weighted towards fertility; |
| | | - on Trading, **V**, gene score per 1,000 cash or per 100 CC. |
| 0.2 | Trading tab | Once the whole list has been read: a star on the best value for money (gene score 60 or more, the highest V), and the rows below a chosen gene score faded. Choose it with the **Gene Lens Master: dim** chip, bottom right while Trading shows animals (off, 50, 60, 70, 80, 90); it is kept with your profile |
| 0.2.1 | | Renamed Gene Lens Master (registered as `GeneLensMaster`, folder `GeneLensMaster`). Your dim setting carries over from Gene Lens once |
| Later | More screens | Added as they are found |

The scores are PZ2QoL's, so the numbers match its badges.

## Install

1. **Needs BEAST 0.1 with its phase 2 data layer and store, and the store's `renamedFrom`** ([BEAST](https://github.com/bendoerr/BEAST) `main`). BEAST loads Gene Lens Master onto the game's pages beside other mods. Install BEAST first: one `BEAST` folder in `<Planet Zoo 2>\Win64\ovldata`.
2. While the game is closed: delete the old `GeneLens` folder from `<Planet Zoo 2>\Win64\ovldata` if it is there, then put the `GeneLensMaster` folder in. Never keep both.

To uninstall, delete the `GeneLensMaster` folder while the game is closed. Gene Lens Master writes nothing to your saves. It keeps its one setting, the dim, in your player profile through BEAST's store; that slot stays there, unread, after an uninstall. The old Gene Lens slot also stays, unread.

Gene Lens Master doesn't run beside mods that swap the Trading page themselves, such as PZ2QoL (it has its own score badges): BEAST's mods are off on that page.

## Licence

MIT ([LICENSE](LICENSE)). Credits: [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md).

Unofficial; not affiliated with Frontier Developments.
