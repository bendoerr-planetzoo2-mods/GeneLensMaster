# Gene Lens Master

A Planet Zoo 2 mod that shows each animal's genes on the Animal Trading & Storage lists, and more of them on the Genealogy and Compare Mates screens.

[Install](#install) · [Something wrong?](#if-something-looks-wrong) · [AI use](#how-ai-is-used-here) · [For developers](#for-developers)

Gene Lens Master puts a score badge on every row of the Trading and Storage lists:

- **The gene score:** the average of the genes that count for that animal, coloured by tier.
- **Four gene bars:** size, longevity, fertility and immunity.
- **B:** a breeding score, weighted towards fertility.
- **V**, on Trading only: gene score per 1,000 cash, or per 100 conservation credits.

Once Trading has read the whole list, it also stars the best value for money: the highest V among animals with a gene score of 60 or more. The **Gene Lens Master: dim** control, bottom right, fades the rows below a gene score you choose, and rows with no score (off, 50, 60, 70, 80 or 90).

The scores are worked out the same way as in PZ2QoL, so the numbers match its badges.

On **Compare Mates**, in your zoo and in Trading & Storage, it adds:

- **Average genetics:** a column in the list you choose a mate from, which you can sort by, and a row above Longevity on each chosen parent.
- **The best mates, outlined:** the best for the parent you've chosen in the game's positive color, the second best in its warning color. Ties share a color. If a mate can give young with 100% in every gene, the highest chance of that wins, so 1 in 4 beats 1 in 16. Otherwise it's the highest average the young can expect. It goes by genes alone: infertile animals are left out, relatives aren't.
- **Each parent's two strands** for every gene. A young gets one of them whole.
- **The four young a gene can have**, instead of the game's range. Each is as likely as the others.
- **The matrix behind them:** point at a gene in the middle to see the father's strands across, the mother's down, and the young where they meet.

In your zoo, it adds to the game's **Genealogy** screen:

- **Overall:** the same gene score as on the badges, above Longevity.
- **Gene letters** for Longevity and Vitality, like the game's own for Fertility and Immunity.
- **What keeps a gene from 100%**, marked in the game's color for low values, which you can change in the game's settings. For Fertility and Immunity, that's a pair with the same letter twice. For Longevity and Vitality, it's each C and D.

To make room, the Birth Certificate becomes one row with the animal's source and medal. The rest of it, the name and the species, is at the top of the screen anyway.

## Is it safe to install?

- **It only changes two lists and two screens.** The badges go on the Trading and Storage rows, the star and the dim on Trading, and the genes on the Genealogy and Compare Mates screens. Nothing else in the game changes.
- **Your zoo saves aren't touched.** Its one setting, the dim level, is kept in your player profile, which is separate from your saves.
- **It never goes online.** Nothing in its code makes a network connection.
- **It doesn't fight other mods.** If a mod such as PZ2QoL replaces the same game screens, BEAST turns its mods off there and shows a message saying so.
- **It's easy to remove.** It's one folder, and you can delete it whenever the game is closed.

## How AI is used here

**AI wrote most of the code and documentation in Gene Lens Master. I directed all of it.**

I've been a software engineer for 20 years, and software craftsmanship is what I've built my name on. I won't put that name on anything that doesn't meet the standards I've held my whole career. That includes Gene Lens Master.

So no, it isn't vibe coded. Vibe coding tends to chase one thing, "it works", at the cost of everything else. I hold Gene Lens Master to four: it has to work, perform well, be good to use and be maintainable.

I work with AI the way a principal engineer works with junior engineers. I'm involved in every part of the project: I set the direction, make the calls and decide when something is good enough. I leave the typing to the AI, and it's very fast at it.

If the past year of AI has taught me anything, it's that the value of my work is in the outcome, and for me the outcome is more than "it works".

## Install

> [!NOTE]
> There's no download yet. Version 0.2.0 is still being built.

1. Install [BEAST](https://github.com/bendoerr/BEAST) first, in its newest version. Early test builds of BEAST 0.1 lack parts Gene Lens Master needs.
2. Close the game.
3. Open the game's folder. In Steam, right-click Planet Zoo 2, then **Manage** > **Browse local files**.
4. Put the `GeneLensMaster` folder in `Win64\ovldata`, next to the `BEAST` folder.
5. Start the game, and open Animal Trading & Storage.

> [!CAUTION]
> Don't install it alongside PZ2QoL. Both change the same game screens, so they can't run together.

**Updating?** Close the game and replace the old `GeneLensMaster` folder with the new one.

**Removing it?** Close the game and delete the `GeneLensMaster` folder. The dim setting stays in your player profile, unused.

## If something looks wrong

- **No badges.** Check BEAST's line at the bottom left of the main menu. It names the mods that loaded, and the ones that failed or were skipped.
- **A message says BEAST's mods are off, or there's no BEAST line.** Another mod, such as PZ2QoL, has probably replaced the same screens, or the game was updated. Remove the other mod while the game is closed.
- **No star.** The star appears only once the whole Trading list has been read, and only if an animal has a gene score of 60 or more.
- **Genealogy or Compare Mates looks like the game's own.** A game update has probably changed that screen, so Gene Lens Master leaves it alone. Look for a newer version of the mod.
- **Found a bug?** Report it wherever you got the mod.

That's all you need to play. Everything below is for developers.

---

# For developers

Gene Lens Master is a BEAST mod: a Lua entry that registers it, and JavaScript and CSS for the game's Trading and Storage page and its Genealogy and Compare Mates screens.

| Path | What it is |
|---|---|
| `pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua` | Registers the mod with BEAST |
| `pack/GeneLensMaster/Main/genelens.comparemates.lua` | Sends the Compare Mates screen the letters of both parents and the best mates, and sorts its lists by average |
| `pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/` | The scores, the badge, the star and the dim, the Genealogy and Compare Mates screens, and the wiring to BEAST |
| `pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css` | The look of the badge and of what the Genealogy and Compare Mates screens gain |
| `tests/` | Node tests, and Lua tests in `tests/lua/` |

**Build:** use BEAST's `tools/build_pack.py` from a BEAST checkout, with `--src` pointing at `pack/GeneLensMaster`. [AGENTS.md](AGENTS.md) has the full command.

**Test** (Node 22 or later):

```
node --test "tests/*.test.mjs"
```

- `tests/withbeast.test.mjs` needs a BEAST checkout. Set `BEAST` to its path. The default is `../BEAST`.
- To compare the scores with PZ2QoL's own code, set `PZ2QOL` to a clone of `bendoerr/planet-zoo-2-mods`.

[AGENTS.md](AGENTS.md) has the rules for working in this repo.

## Licence and credits

MIT ([LICENSE](LICENSE)). Credits are in [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md).

Gene Lens Master is unofficial and isn't affiliated with Frontier Developments.
