// Gene Lens Master 0.2.0 on BEAST's hub page (loaded by BEAST's beast.js): a score badge on every Trading and Storage
// row through BEAST's row helper; on Trading, the list's best value starred and a dim below a
// chosen score, once BEAST's data layer has read the whole list. The wiring is in
// wire.js, which Node tests. rows.js is imported whole, so a BEAST without refreshRowBadges still loads Gene Lens Master.
import * as rows from '/js/beast/rows.js';
import * as data from '/js/beast/data.js';
import * as beast from '/js/beast/beast.js';
import { wireGeneLens } from './wire.js';

// beast.js is imported whole too: a BEAST from before BEAST#54, without onHubGate, still loads Gene Lens Master
const lens = wireGeneLens({ rows, data, report: beast.report, document, onHubGate: beast.onHubGate });

export function start(mod) {
    lens.start(mod);
}
