# Agent guide: Gene Lens Master

Read this first. Updated: 2026-12-07.

## 1. Bottom line

1.1. Gene Lens Master (Gene Lens until 0.2.1; repo renamed from `bendoerr/GeneLens`) is a Planet Zoo 2 mod that shows animal genetics where the game hides them. It loads through BEAST.

1.2. Sister repo: `bendoerr/BEAST` (the loader, its spec `docs/2026-12-01 Initial Spec.md` and its phase 1 plan `docs/2026-12-03 Phase 1 plan.md`). Gene Lens 0.1 is the plan's step 12.

1.3. Background and proven game facts: the `pz2-modding` skill in `bendoerr/planet-zoo-2-mods` (`.claude/skills/pz2-modding/`), and its Modding Kit (`kit/PZ2ModdingKit/GUIDE.md`).

## 2. Rules

2.1. Never write to the game install or the Saves folder, except installing a mod into `<install>\Win64\ovldata\<Mod>` with the owner's approval, only while the game is closed, after backing up the mods already there.

2.2. Do not commit game files or text extracted from the game (unpacked UI, Lua, localisation). They are Frontier's.

2.3. Pushes and pull requests only with the owner's approval. Commit with the global git identity (Ben Doerr <craftsman@bendoerr.me>); commits are GPG-signed (global `commit.gpgsign`). Never override the identity or skip signing.

2.4. Licence: MIT. Credit sources in `ACKNOWLEDGMENTS.md`. Files copied from the Modding Kit keep its MIT notice.

2.5. Line endings: LF (`.gitattributes`).

2.6. Docs: NATO style. Bottom line first, numbered paragraphs, tables. Grade facts **proven** (seen in game), **offline** (read from game files or tested outside the game) or **guess**.

2.7. Do not change Windows security settings; the owner sets them.

## 3. Environment

| Item | Path |
|---|---|
| Game install | `D:\SteamLibrary\steamapps\common\Planet Zoo 2` |
| Mods folder | `<install>\Win64\ovldata` |
| cobra-tools and its Python | `C:\Users\Rowl\Projects\Helix\cache\tools` (`cobra-tools`, `venv`) |
| Backups of removed mods | `C:\Users\Rowl\Projects\Helix\cache\removed-mods` |

## 4. Commands

| Task | Command (from this repo's root unless said) |
|---|---|
| Build the pack (BEAST plan 3.16: BEAST's builder, run by path; name the BEAST commit in the PR) | from a BEAST checkout: `C:\Users\Rowl\Projects\Helix\cache\tools\venv\Scripts\python.exe tools\build_pack.py --cobra-tools C:\Users\Rowl\Projects\Helix\cache\tools\cobra-tools --python <same python> --src <GeneLens>\pack\GeneLensMaster --out <scratch>` |
| Test (Node 22+) | `node --test "tests/*.test.mjs"` (`withbeast.test.mjs` runs on a BEAST checkout: `BEAST=<path>`, default `../BEAST`) |
| Compare the scores with PZ2QoL's own code | set `PZ2QOL` to a clone of `bendoerr/planet-zoo-2-mods`, then `node --test "tests/*.test.mjs"` |

## 5. Layout

| Path | What |
|---|---|
| `pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua` | Registers with BEAST (`AddBEASTMod`) |
| `pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/` | `scores.js` (pure), `badge.js` (the row's animal and the element), `lens.js` (0.2: the best value and the dim, pure), `control.js` (the dim chip), `wire.js` (the wiring, BEAST's modules passed in), `badges.js` (the page entry: imports BEAST's modules) |
| `pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css` | The badge's look |
| `tests/` | Node tests |
