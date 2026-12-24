// Entry on the hub page, loaded by BEAST: passes BEAST's modules to wire.js.
// Import whole modules: an older BEAST lacks refreshRowBadges and onHubGate, and a missing named import stops the file.
import * as rows from '/js/beast/rows.js';
import * as data from '/js/beast/data.js';
import * as beast from '/js/beast/beast.js';
import { wireGeneLens } from './wire.js';

const lens = wireGeneLens({ rows, data, report: beast.report, document, onHubGate: beast.onHubGate });

export function start(mod) {
    lens.start(mod);
}
