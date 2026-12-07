// Gene Lens Master's page-wide parts: the Trading list's best value (the star) and the dim, both worked out only on
// a complete list from BEAST's data layer (BEAST phase 2 plan step 10, D3), and the dim's setting. No game
// imports, so Node tests it. The rules are PZ2QoL's (fork commit 4b1a3b4, `badges.js` bestValueId and the market
// bar's "Dim below"; credited in ACKNOWLEDGMENTS.md): the star goes to the candidate with the highest value index
// (the first in list order on a tie), the dim to rows whose gene score is below the setting or unknown.
import { geneScore, isBestValueCandidate, valueIndex } from './scores.js';
import { readAnimal } from './badge.js';

export const DIM_STEPS = [0, 50, 60, 70, 80, 90];   // 0 = off; PZ2QoL's steps
export const DIM_CLASS = 'GeneLensMaster_dim';
export const SCREEN = 'market';                      // the star and the dim are Trading's

// a data layer record as a BEAST row: its values only
function rowOfValues(values) {
    return { get: p => values[p], getAt: (path, p) => values[`${path.join('/')}/${p}`] };
}

// the key of the list's best value, or null: the candidate with the highest value index
export function bestKeyOf(records) {
    let best = null;
    let bestValue = -1;
    for (const r of records) {
        const a = readAnimal(rowOfValues(r.values || {}));
        if (!isBestValueCandidate(a)) continue;
        const v = valueIndex(a);
        if (v > bestValue) {
            bestValue = v;
            best = r.key;
        }
    }
    return best;
}

// the setting as stored: { dimBelow } with one of DIM_STEPS; anything else is off
export function dimOf(stored) {
    const n = stored && typeof stored === 'object' ? Number(stored.dimBelow) : 0;
    return DIM_STEPS.includes(n) ? n : 0;
}

export function nextDim(n) {
    const i = DIM_STEPS.indexOf(n);
    return DIM_STEPS[(i + 1) % DIM_STEPS.length];
}

// env: { rows(screen) -> { rows, complete, epoch } (the data layer's), refresh() (every row's badges again) }
export function createLens(env) {
    const state = { complete: false, epoch: 0, best: null, dimBelow: 0 };

    // a data layer notice for the Trading list: a new epoch (incomplete) clears the star and the dim; a complete
    // read works the best out from the whole list
    function onList(notice) {
        const r = notice && notice.complete ? env.rows(SCREEN) : null;
        if (!r || !r.complete) {
            if (state.complete || state.best !== null) {
                state.complete = false;
                state.best = null;
                env.refresh();
            }
            return;
        }
        const best = bestKeyOf(r.rows);
        const changed = !state.complete || best !== state.best;
        state.complete = true;
        state.epoch = r.epoch;
        state.best = best;
        if (changed) env.refresh();
    }

    function setDim(n) {
        const v = DIM_STEPS.includes(n) ? n : 0;
        if (v === state.dimBelow) return false;
        state.dimBelow = v;
        if (state.complete) env.refresh();
        return true;
    }

    const isBest = row => row.screen === SCREEN && state.complete && state.best !== null && row.key === state.best;

    // the row's class: dimmed when the list is complete and its gene score is below the setting, or unknown
    function rowClass(row, a) {
        if (row.screen !== SCREEN || !state.complete || state.dimBelow <= 0) return null;
        const g = geneScore(a);
        return g == null || g < state.dimBelow ? DIM_CLASS : null;
    }

    return { onList, setDim, isBest, rowClass, state };
}
