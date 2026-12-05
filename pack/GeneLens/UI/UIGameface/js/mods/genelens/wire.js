// Gene Lens 0.2's wiring on the hub page, with BEAST's modules passed in (badges.js passes the real ones), so Node
// tests run it on BEAST's own data layer and row helper:
// - the score badge on Trading and Storage rows, its values read by the data layer (`fields`);
// - on Trading, the star on the list's best value and the dim, worked out on a complete list (lens.js); the dim is
//   a row class; a new best or a new setting has the helper work every row out again (refreshRowBadges, if this
//   BEAST has it; else BEAST's 10 s rework catches up);
// - the dim's setting in the page store ({ dimBelow }), and its control.
import { FIELDS, buildBadge, readAnimal } from './badge.js';
import { SCREEN, createLens, dimOf } from './lens.js';
import { createControl } from './control.js';

export const MOD = 'GeneLens';

// env: { rows: BEAST's rows.js (addRowBadge, refreshRowBadges?), data: its data.js (subscribe, rows),
//        report(mod, level, text), document }. Returns { lens, control, start(mod) }
export function wireGeneLens(env) {
    const { rows, data, report, document } = env;
    const lens = createLens({
        rows: screen => data.rows(screen),
        refresh: () => {
            if (typeof rows.refreshRowBadges === 'function') rows.refreshRowBadges(MOD);
        },
    });

    data.subscribe(SCREEN, FIELDS, notice => lens.onList(notice), MOD);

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

    // the dim's setting: read when the slot loads; a click writes it, and a refused write puts the stored one back
    let store = null;
    const control = createControl(document, n => {
        lens.setDim(n);
        control.show(n);
        if (!store) return;
        Promise.resolve(store.set({ dimBelow: n })).catch(err => {
            report(MOD, 'warn', `the dim setting wasn't saved: ${String((err && err.message) || err)}`);
            const back = dimOf(store.get());
            lens.setDim(back);
            control.show(back);
        });
    });
    document.body.appendChild(control.el);

    // BEAST calls this once with the mod's page handle (BEAST spec 4.12, plan deviation 9.5)
    function start(mod) {
        store = mod && mod.store ? mod.store : null;
        if (!store) return;
        store.onReady(value => {
            const n = dimOf(value);
            lens.setDim(n);
            control.show(n);
            report(MOD, 'info', `dim setting loaded: ${n > 0 ? `below ${n}` : 'off'}`);
        });
    }

    return { lens, control, start };
}
