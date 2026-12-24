// The hub page's badges, star and dim, with BEAST's modules passed in, so Node can test them on BEAST's own.
// Don't defer the work in the data layer's notice: BEAST times it there.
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
            // without it, BEAST still works every row out again within 10 s
            if (typeof rows.refreshRowBadges === 'function') rows.refreshRowBadges(MOD);
        },
    });

    // the control: shown once a complete Trading read has rows, hidden once one has none (the list closed or
    // another tab shown; the data layer calls an empty list complete only after 3 s, so a sort doesn't flicker it)
    let store = null;
    let ready = false;        // the slot has loaded: writes can go
    let picked = null;        // a step clicked before the slot loaded, written once it has
    let latest = 0;           // the newest write: only its refusal puts the stored value back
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
    // layer idles and tells nothing, so the chip stayed drawn over the park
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
            // closed, the rows are out of date: the chip comes back with the next complete read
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

    // BEAST calls this once with the mod's page handle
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
