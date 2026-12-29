# Agent guide: Gene Lens Master

Read this first. Updated: 2026-12-23.

## 1. Bottom line

1.1. Gene Lens Master is a Planet Zoo 2 mod that shows animal genetics where the game hides them. It loads through BEAST.

1.2. Sister repo: `bendoerr-planetzoo2-mods/BEAST` (the loader, its spec `docs/2026-12-01 Initial Spec.md` and its phase 1 plan `docs/2026-12-03 Phase 1 plan.md`). Gene Lens 0.1 is the plan's step 12.

1.3. Background and proven game facts: the `pz2-modding` skill in `bendoerr/planet-zoo-2-mods` (`.claude/skills/pz2-modding/`), and its Modding Kit (`kit/PZ2ModdingKit/GUIDE.md`).

## 2. Rules

2.1. Never write to the game install or the Saves folder, except installing a mod into `<install>\Win64\ovldata\<Mod>` with the owner's approval, only while the game is closed, after backing up the mods already there.

2.2. Do not commit game files or text extracted from the game (unpacked UI, Lua, localisation). They are Frontier's.

2.3. Pushes and pull requests only with the owner's approval. Commit with the global git identity (Ben Doerr <craftsman@bendoerr.me>); commits are GPG-signed (global `commit.gpgsign`). Never override the identity or skip signing.

2.4. Licence: MIT. Credit sources in `ACKNOWLEDGMENTS.md`. Files copied from the Modding Kit keep its MIT notice.

2.5. Line endings: LF (`.gitattributes`).

2.6. Docs: NATO style. Bottom line first, numbered paragraphs, tables. Grade facts **proven** (seen in game), **offline** (read from game files or tested outside the game) or **guess**.

2.7. Do not change Windows security settings; the owner sets them.

2.8. Commit subjects and PR titles are for readers who have never seen the plans. GitHub makes the PR title the commit subject on `main`, so write both the same way:

| Rule | Detail |
|---|---|
| Say what it does | The subject completes "If applied, this commit will …": imperative, capitalised, no full stop, no scope or prefix |
| Start with a gitmoji | The emoji itself, not its shortcode. Read the [whole list](https://raw.githubusercontent.com/carloscuesta/gitmoji/refs/heads/master/packages/gitmojis/src/gitmojis.json) and choose by intention |
| Plain words | No plan, spec, session or step codes (`S24`, `phase 2 step 10`). Mods by their full names |
| Short | At most 72 characters, not counting the gitmoji but counting the PR number GitHub adds, such as ` (#102)` |
| Body | Usually none: the PR has the detail. If there is one, it says what and why, with no manual line wrapping |
| Attribution | No "Co-Authored-By: Claude" or "Generated with" lines, in commits or PRs |

2.8.1. Example: `✨ Star the best-value animal and dim low gene scores (#2)`, not `Gene Lens 0.2.0: best-value star and dim (BEAST phase 2 step 10)`.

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
| Build the pack (BEAST plan 3.16: BEAST's builder, run by path; name the BEAST commit in the PR) | from a BEAST checkout: `C:\Users\Rowl\Projects\Helix\cache\tools\venv\Scripts\python.exe tools\build_pack.py --cobra-tools C:\Users\Rowl\Projects\Helix\cache\tools\cobra-tools --python <same python> --src <GeneLensMaster>\pack\GeneLensMaster --out <scratch> --fpc C:\lazarus\fpc\3.2.2\bin\x86_64-win64\fpc.exe` |
| Test the DLL, after a build | `<same python> tests\test_native.py <scratch>` |
| Test (Node 22+) | `node --test "tests/*.test.mjs"` (`withbeast.test.mjs` runs on a BEAST checkout: `BEAST=<path>`, default `../BEAST`) |
| Lua tests (Lua 5.3) | `<cobra-tools>\modules\formats\utils\luadec\lua.exe tests/lua/test_comparemates.lua`, and each other `tests/lua/test_*.lua` |
| Compare the scores with PZ2QoL's own code | set `PZ2QOL` to a clone of `bendoerr/planet-zoo-2-mods`, then `node --test "tests/*.test.mjs"` |
| Test builds | Every push to `main` whose tests pass publishes the pack as a pre-release, `v<version>.<yymmddhhmmss>` (the commit's time, UTC). The version in the game does not change (`.github/workflows/ci.yml`, job `pack`, which runs BEAST's `pack.yml`) |
| Cut a release | 1. Bump `version` in `pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua` in a pull request and merge it. The notes list the commits since the last release; to write them by hand, add `docs/release-notes/vX.Y.Z.md`. 2. Preview: `gh workflow run release.yml -f tag=vX.Y.Z`, then read the run summary. 3. The owner pushes the tag on `main`: `git fetch origin && git tag vX.Y.Z origin/main && git push origin vX.Y.Z`. The release publishes only once CI on that commit has passed, and waits up to 20 minutes for a run still going |

## 5. Layout

| Path | What |
|---|---|
| `pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua` | Registers with BEAST (`AddBEASTMod`, `AddBEASTHooks`) |
| `pack/GeneLensMaster/Main/genelens.comparemates.lua` | For Compare Mates: the letters of both parents, the best mates, the lists sorted by average |
| `pack/GeneLensMaster/Main/genelens.color.lua` | The colormorph gene for both screens: letters, the species' morphs by the game's own names, a pair's odds |
| `pack/GeneLensMaster/Main/genelens.colorgene.lua`, `native/genelensmaster.pas` | Read that gene: the DLL, and its loading and checks |
| `pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/` | `scores.js` (pure), `badge.js` (the row's animal and the element), `lens.js` (0.2: the best value and the dim, pure), `control.js` (the dim chip), `wire.js` (the wiring, BEAST's modules passed in), `badges.js` (the hub page's entry: imports BEAST's modules); `color.js` (what the colormorph gene shows and carries, pure); `genealogy.js` and `compare.js` (the game's Genealogy and Compare Mates screens, the game's parts passed in), `redraw.js` (changing what a component of the game draws), `popups.js` (their entry on both pages: imports the game's and BEAST's modules) |
| `pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css` | The look of the badge and of what the Genealogy and Compare Mates screens gain |
| `tests/` | Node tests; `tests/lua/`: Lua tests |
