<p align="center">
  <img src="docs/brand/glm-wordmark.svg" width="500" alt="Gene Lens Master: animal genetics toolkit, a Planet Zoo 2 BEAST mod">
</p>

<h3 align="center">Master the gene pool.</h3>

<p align="center">
  <a href="docs/player-guide.md">Player guide</a> ·
  <a href="#install">Install</a> ·
  <a href="#if-something-looks-wrong">Something wrong?</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="#for-developers">For developers</a> ·
  <a href="#ai-disclosure">AI disclosure</a>
</p>

A Planet Zoo 2 mod that shows you animals' genes where the game hides them.

<p align="center">
  <a href="docs/player-guide.md#compare-mates"><img src="docs/images/compare-mates.png" width="860" alt="Compare Mates with both parents' gene strands and the four possible results for each gene"></a>
</p>

<p align="center">
  <a href="docs/player-guide.md#compare-mates"><img src="docs/images/best-mates.png" width="37%" alt="The list of mates, with average genetics and the best and second-best mates outlined"></a>
  <a href="docs/player-guide.md#compare-mates"><img src="docs/images/offspring.png" width="37%" alt="The four possible offspring for one gene, with doubles outlined"></a>
  <a href="docs/player-guide.md#genealogy"><img src="docs/images/genealogy.png" width="23%" alt="Genealogy with an overall score and the letters of all four genes"></a>
</p>

- **Compare Mates:** the best mates outlined, average genetics you can sort by, both parents' gene strands, and the young they can have.
- **Genealogy**, in your zoo: an overall gene score, the letters for all four genes, and what keeps each one from 100%.
- **[Colormorphs](docs/player-guide.md#colormorphs):** which animals carry one without showing it, and the chance that a pair's young will show it.
- **Trading and Storage:** a badge on every animal with its gene score, and on Trading a star on the best value for money.

## BEAST Ecosystem

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | GitHub | Nexus | What it does |
|:---:|---|---|---|
| <img src="https://raw.githubusercontent.com/bendoerr-planetzoo2-mods/BEAST/main/docs/brand/beast-paw.svg" width="40" height="40" alt=""> | [BEAST](https://github.com/bendoerr-planetzoo2-mods/BEAST) | [Nexus](https://www.nexusmods.com/planetzoo2/mods/105) | **Unleash the ecosystem.** UI/UX Modding Framework and Loader. Lets mods share the game's screens. |
| <img src="https://raw.githubusercontent.com/bendoerr-planetzoo2-mods/TradeCenterMaster/main/docs/brand/tcm-icon.svg" width="40" height="40" alt=""> | [Trade Center Master](https://github.com/bendoerr-planetzoo2-mods/TradeCenterMaster) | [Nexus](https://www.nexusmods.com/planetzoo2/mods/106) | **Master the market.** Discover market insights, list, trade, release and reprice your animals in bulk. |
| <img src="https://raw.githubusercontent.com/bendoerr-planetzoo2-mods/ZooBreedingMaster/main/docs/brand/zbm-icon.svg" width="40" height="40" alt=""> | [Zoo Breeding Master](https://github.com/bendoerr-planetzoo2-mods/ZooBreedingMaster) | [Nexus](https://www.nexusmods.com/planetzoo2/mods/107) | **Master the family tree.** Plans each species' breeding and makes the moves, when you say so or by itself. |
| <img src="https://raw.githubusercontent.com/bendoerr-planetzoo2-mods/ReleaseGroupMaster/main/docs/brand/rgm-icon.svg" width="40" height="40" alt=""> | [Release Group Master](https://github.com/bendoerr-planetzoo2-mods/ReleaseGroupMaster) | [Nexus](https://www.nexusmods.com/planetzoo2/mods/108) | **Master the return to the wild.** Optimize, pack and automate release groups. |
| <img src="https://raw.githubusercontent.com/bendoerr-planetzoo2-mods/GeneLensMaster/main/docs/brand/glm-icon.svg" width="40" height="40" alt=""> | [Gene Lens Master](https://github.com/bendoerr-planetzoo2-mods/GeneLensMaster) | [Nexus](https://www.nexusmods.com/planetzoo2/mods/109) | **Master the gene pool.** Discover the game's hidden genetics. |

## Install

> [!NOTE]
> **Questions or trouble?** Come and ask on [Discord](https://discord.gg/xZvnJqwAX9).

> [!CAUTION]
> **Compatibility:** Don't use it with other mods that change the game's interface, unless they're BEAST mods too. Those mods take over a whole game screen, and Gene Lens Master won't show up on a screen another mod has taken.

1. Install [BEAST](https://github.com/bendoerr-planetzoo2-mods/BEAST) first: 1.0 or a newer 1.x.
2. Download the `GeneLensMaster` zip from [Nexus](https://www.nexusmods.com/planetzoo2/mods/109) or the [latest release](https://github.com/bendoerr-planetzoo2-mods/GeneLensMaster/releases/latest) and unzip it.
3. Close the game.
4. Open the game's folder. In Steam, right-click Planet Zoo 2, then **Manage** > **Browse local files**.
5. Put the `GeneLensMaster` folder in `Win64\ovldata`, next to the `BEAST` folder.
6. Start the game, and open Animal Trading & Storage.

**Updating?** Close the game and replace the old `GeneLensMaster` folder with the new one.

**Removing it?** Close the game and delete the `GeneLensMaster` folder. The dim setting stays in your player profile, unused.

## If something looks wrong

> [!NOTE]
> **Questions or trouble?** Come and ask on [Discord](https://discord.gg/xZvnJqwAX9).

- **There are no badges, or a message says BEAST's mods are off.** The line at the bottom left of the main menu names the mods that loaded, and says why any were skipped. Another mod may have replaced the same screens, or the game was updated and you need a newer BEAST.
- **There's no star.** It appears only if an animal on the page you're looking at has a gene score of 60 or more.
- **Genealogy or Compare Mates looks like the game's own.** A game update has probably changed that screen. Look for a newer version of Gene Lens Master.
- **There are no colormorphs.** Not every species has them, and on the Market they're only read in Franchise. If they're missing for a species that has them, your antivirus may have removed [the DLL](#faq), or a game update has changed what it reads.
- **Found a bug?** You can also [open an issue](https://github.com/bendoerr-planetzoo2-mods/GeneLensMaster/issues) or talk to me on [Discord](https://discord.gg/xZvnJqwAX9).

## Maintenance Commitment

I am committing to maintain BEAST and its four mods for a minimum of 12 months (all of 2027), even if I stop playing. That means I'll make sure they continue to work with each game release, and I'll address issues and help troubleshoot.

## FAQ

**What's on the badge?**

- **The number:** the gene score, the average of the genes that count for that animal.
- **The four bars:** vitality, longevity, fertility and immunity.
- **B:** a breeding score, where fertility counts most.
- **V**, on Trading only: how much gene score you get for your money, per 1,000 cash or 100 conservation credits. The star goes to the highest on the page, out of the animals with a gene score of 60 or more.

The scores are the same as PZ2QoL's.

**Can I fade out the weak animals?**<br>
Yes, on Trading. Click **Gene Lens Master: dim** at the bottom right. Each click moves to the next gene score: 50, 60, 70, 80, 90, then off. Everything below it fades, and so does anything without a score.

**How does it pick the best mates?**<br>
By genes alone. If a mate can give young with 100% in every gene, the best chance of that wins. If none can, it's the highest average the young can expect. The second best gets an outline too, in another colour. Infertile animals are left out, but relatives aren't.

**What are the strands on Compare Mates?**<br>
Every gene has two strands, and a young gets one from each parent. That makes four possible young, each as likely as the others. Point at a gene in the middle to see which strands make which.

**What's marked on Genealogy?**<br>
Whatever keeps a gene from 100%. For Fertility and Immunity, that's the same letter twice in a pair. For Longevity and Vitality, it's every C and D.

**Where did the Birth Certificate go?**<br>
It's one row now, to make room. The name and species are at the top of the screen anyway.

**Why is there a DLL in it?**<br>
The game keeps the colormorph gene to itself. Gene Lens Master's DLL, `native\genelensmaster.dll`, reads it from the game's memory and changes nothing there. If your antivirus removes it, only the colormorphs go missing.

**Does it change my save?**<br>
No, it only shows you things. The dim level is kept in your player profile.

That's all you need to play. Everything below is for developers.

---

# For developers

Gene Lens Master is a BEAST mod: a Lua entry that registers it, and JavaScript and CSS for the game's Trading and Storage page and its Genealogy and Compare Mates screens.

| Path | What it is |
|---|---|
| `pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua` | Registers the mod with BEAST |
| `pack/GeneLensMaster/Main/genelens.comparemates.lua` | Sends the Compare Mates screen the letters of both parents and the best mates, and sorts its lists by average |
| `pack/GeneLensMaster/Main/genelens.color.lua`, `genelens.colorgene.lua` | Send both screens the colormorph gene, and read it with the DLL |
| `pack/GeneLensMaster/native/genelensmaster.pas` | The DLL's source, in Pascal |
| `pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/` | The scores, the badge, the star and the dim, the Genealogy and Compare Mates screens, and the wiring to BEAST |
| `pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css` | The look of the badge and of what the Genealogy and Compare Mates screens gain |
| `tests/` | Node tests, and Lua tests in `tests/lua/` |
| `docs/brand/` | The logo, colours and typefaces |

**Build:** use BEAST's `tools/build_pack.py` from a BEAST checkout, with `--src` pointing at `pack/GeneLensMaster`. The DLL needs [Free Pascal](https://www.freepascal.org) 3.2.2. [AGENTS.md](AGENTS.md) has the full command.

**Test** (Node 22 or later):

```
node --test "tests/*.test.mjs"
```

- `tests/withbeast.test.mjs` needs a BEAST checkout. Set `BEAST` to its path. The default is `../BEAST`.
- To compare the scores with PZ2QoL's own code, set `PZ2QOL` to a clone of `bendoerr/planet-zoo-2-mods`.

[AGENTS.md](AGENTS.md) has the rules for working in this repo.

---

## AI Disclosure

### What AI costs the planet

Planet Zoo 2 is a game that encourages conservation, and I use AI to make mods for it. AI runs in data centers that use a lot of electricity and water. Much of that electricity still comes from [burning fossil fuels](https://www.iea.org/reports/energy-and-ai/energy-supply-for-ai). That's bad for the climate and it's bad for animals. If that's why you don't like seeing AI in a Planet Zoo mod, I get it, and I think it's a fair reason to skip this one.

I still use AI, and I don't know what my share of the damage is. In December 2026 I started donating $100 a month to the [Renewable Energy Wildlife Institute](https://rewi.org). They fund and do research on building wind and solar without hurting wildlife, like stopping turbines when eagles or bats are near. I don't think a donation cancels anything out. It just seemed like the right place to start.

If you want to help too:

- **Go to a local hearing.** It's free. Clean energy projects often need local approval, and the folks who support them often don't show up.
- **Support a group that gets folks there.** [Greenlight America](https://www.greenlightamerica.org) does this across the US. A local group is great too.
- **Help protect wildlife near wind and solar.** [Donate to REWI](https://rewi.org/get-involved/donate/).

### How AI is used here

**AI wrote most of the code and documentation in Gene Lens Master. I directed all of it.**

I've been a software engineer for 20 years, and software craftsmanship is what I've built my name on. I won't put that name on anything that doesn't meet the standards I've held my whole career. That includes Gene Lens Master.

So no, it isn't vibe coded. Vibe coding tends to chase one thing, "it works", at the cost of everything else. I hold Gene Lens Master to four: it has to work, perform well, be good to use and be maintainable.

I work with AI the way a principal engineer works with junior engineers. I'm involved in every part of the project: I set the direction, make the calls and decide when something is good enough. I leave the typing to the AI, and it's very fast at it.

If the past year of AI has taught me anything, it's that the value of my work is in the outcome, and for me the outcome is more than "it works".

## License

[MIT license](LICENSE) · [Acknowledgments](ACKNOWLEDGMENTS.md)

Gene Lens Master is unofficial and isn't affiliated with Frontier Developments.
