// Gene Lens Master's wiring on the hub page, with BEAST's modules passed in (badges.js passes the real ones), so Node
// tests run it on BEAST's own data layer and row helper:
// - the score badge on Trading and Storage rows, its values read by the data layer (`fields`);
// - on Trading, the star on the list's best value and the dim, worked out on a complete list (lens.js); the dim is
//   a row class; a new best or a new setting has the helper work every row out again (refreshRowBadges, if this
//   BEAST has it; else BEAST's 10 s rework catches up);
// - the dim's setting in the page store ({ dimBelow }), and its control, shown only while Trading has rows.
// The list's notice runs inside BEAST's data layer, which times it as this mod's (BEAST #39): don't defer it, or no
// timer would count it (Kitten on GeneLens#2).
import { FIELDS, buildBadge, readAnimal } from './badge.js';
import { SCREEN, createLens, dimOf } from './lens.js';
import { createControl } from './control.js';

export const MOD = 'GeneLensMaster';

// env: { rows: BEAST's rows.js (addRowBadge, refreshRowBadges?), data: its data.js (subscribe, rows),
//        report(mod, level, text), document, onHubGate(fn)?: beast.js's }. Returns { lens, control, start(mod) }
export function wireGeneLens(env) {
    const { rows, data, report, document } = env;
    const lens = createLens({
        rows: screen => data.rows(screen),
        refresh: () => {
            if (typeof rows.refreshRowBadges === 'function') rows.refreshRowBadges(MOD);
        },
    });

    // the control: shown once a complete Trading read has rows, hidden once one has none (the list closed or
    // another tab shown; the data layer calls an empty list complete only after 3 s, so a sort doesn't flicker it)
    let store = null;
    let ready = false;        // the slot has loaded: writes can go
    let picked = null;        // a step clicked before the slot loaded, written once it has
    let latest = 0;           // the newest write: only its refusal puts the stored value back (Kitten on GeneLens#2)
    const apply = n => {
        lens.setDim(n);
        control.show(n);
    };
    const write = n => {
        const id = ++latest;
        Promise.resolve(store.set({ dimBelow: n })).catch(err => {
            report(MOD, 'warn', `the dim setting wasn't saved: ${String((err && err.message) || err)}`);
            if (id === latest) apply(dimOf(store.get()));
        });
    };
    const control = createControl(document, n => {
        apply(n);
        if (!store) return;
        if (!ready) {
            picked = n;
            return;
        }
        write(n);
    });
    control.el.style.display = 'none';
    document.body.appendChild(control.el);

    // shown while a complete Trading read has rows and the hub is open. Closed (the player in a park), BEAST's data
    // layer idles and tells nothing, so the chip stayed drawn over the park (BEAST S24 10.8 h)
    let hubOpen = true;
    let hasRows = false;
    const showChip = () => {
        control.el.style.display = hubOpen && hasRows ? 'flex' : 'none';
    };

    data.subscribe(SCREEN, FIELDS, notice => {
        lens.onList(notice);
        if (notice && notice.complete) {
            const r = data.rows(SCREEN);
            if (r.complete) {
                hasRows = r.rows.length > 0;
                showChip();
            }
        }
    }, MOD);
    if (typeof env.onHubGate === 'function') {
        env.onHubGate(open => {
            hubOpen = open !== false;
            // closed, the rows are from before the park: the chip comes back with the next complete read, as BEAST's
            // data layer starts a new epoch on reopen (Old Man on GeneLensMaster#4)
            if (!hubOpen) hasRows = false;
            showChip();
        });
    }

    const ok = rows.addRowBadge({
        mod: MOD,
        id: 'score',
        screens: ['market', 'storage'],
        order: 10,
        fields: FIELDS,
        render: row => buildBadge(document, readAnimal(row), row.screen, lens.isBest(row)),
        rowClass: row => (row.screen === SCREEN ? lens.rowClass(row, readAnimal(row)) : null),
    });
    report(MOD, 'info', ok ? 'score badges on Trading and Storage rows; the best value and the dim on a complete Trading list'
        : 'the score badge was not registered');

    // BEAST calls this once with the mod's page handle (BEAST spec 4.12, plan deviation 9.5)
    function start(mod) {
        store = mod && mod.store ? mod.store : null;
        if (!store) return;
        store.onReady(value => {
            ready = true;
            if (picked !== null) {
                // a click before the slot loaded wins over the stored value, and is written now
                const n = picked;
                picked = null;
                write(n);
                report(MOD, 'info', `dim setting: ${n > 0 ? `below ${n}` : 'off'} (picked before the setting loaded)`);
                return;
            }
            const n = dimOf(value);
            apply(n);
            report(MOD, 'info', `dim setting loaded: ${n > 0 ? `below ${n}` : 'off'}`);
        });
    }

    return { lens, control, start };
}
