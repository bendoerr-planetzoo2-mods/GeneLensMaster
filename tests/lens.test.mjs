// Gene Lens Master's page-wide parts (lens.js), the star on the badge (badge.js) and the dim control (control.js):
// the best value and the dim only on a complete list, from the data layer's records (BEAST phase 2 plan step 10).
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIM_CLASS, DIM_STEPS, bestKeyOf, createLens, dimOf, nextDim } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/lens.js';
import { FIELDS, buildBadge, readAnimal } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/badge.js';
import { createControl, dimLabel } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/control.js';
import { parseInto } from './html.mjs';

class El {
    constructor() { this.childNodes = []; this.className = ''; this.textContent = ''; this.style = {}; this.title = ''; this.listeners = {}; }
    set innerHTML(h) { this.childNodes = []; parseInto(this, h, cls => { const e = new El(); e.className = cls; return e; }); }
    appendChild(c) { this.childNodes.push(c); return c; }
    addEventListener(n, fn) { this.listeners[n] = fn; }
    click() { this.listeners.click(); }
    find(cls) {
        if (this.className.split(' ').includes(cls)) return this;
        for (const c of this.childNodes) { const f = c.find(cls); if (f) return f; }
        return null;
    }
}
const doc = { createElement: () => new El() };

// a data layer record: key and values, as BEAST's datacore gives them
function record(key, genes, price, more = {}) {
    const values = { id: key, isShoal: false, isExhibit: false, auctionPrice: price, auctionIsConservationCredits: false, ...more };
    ['size', 'longevity', 'fertility', 'immunity'].forEach((g, i) => { values[`genetics/${g}/value`] = genes[i]; });
    return { key, values };
}
const asRow = (screen, r) => ({ screen, key: r.key, get: p => r.values[p], getAt: (path, p) => r.values[`${path.join('/')}/${p}`] });

// gene scores 90 / 70 / 65 / 40; value index = score per 1,000 cash
const LIST = [
    record('A', [0.9, 0.9, 0.9, 0.9], 3000),   // 90, V 30
    record('B', [0.7, 0.7, 0.7, 0.7], 1000),   // 70, V 70: the best
    record('C', [0.65, 0.65, 0.65, 0.65], 1000), // 65, V 65
    record('D', [0.4, 0.4, 0.4, 0.4], 100),    // 40, V 400: not a candidate (under 60)
];

test('bestKeyOf: the candidate with the highest value index; the first on a tie; none without a candidate', () => {
    assert.equal(bestKeyOf(LIST), 'B');
    assert.equal(bestKeyOf([record('X', [0.7, 0.7, 0.7, 0.7], 1000), record('Y', [0.7, 0.7, 0.7, 0.7], 1000)]), 'X');
    assert.equal(bestKeyOf([LIST[3]]), null);
    assert.equal(bestKeyOf([]), null);
});

function fakeList() {
    const f = { rows: [], complete: false, epoch: 1, refreshes: 0 };
    f.lens = createLens({ rows: () => ({ rows: f.rows, complete: f.complete, epoch: f.epoch }), refresh: () => { f.refreshes += 1; } });
    return f;
}

test('nothing marked before the list is complete; then the star on the best and the dim below the setting', () => {
    const f = fakeList();
    f.lens.setDim(60);
    assert.equal(f.refreshes, 0, 'no list yet: nothing to refresh');
    f.rows = LIST.slice(0, 2);
    f.lens.onList({ epoch: 1, complete: false });
    for (const r of LIST) {
        assert.equal(f.lens.isBest(asRow('market', r)), false);
        assert.equal(f.lens.rowClass(asRow('market', r), readAnimal(asRow('market', r))), null, 'no dim mid-read');
    }
    f.rows = LIST;
    f.complete = true;
    f.lens.onList({ epoch: 1, complete: true, changed: [] });
    assert.equal(f.refreshes, 1, 'complete: every row worked out again');
    assert.deepEqual(LIST.map(r => f.lens.isBest(asRow('market', r))), [false, true, false, false]);
    assert.deepEqual(LIST.map(r => f.lens.rowClass(asRow('market', r), readAnimal(asRow('market', r)))), [null, null, null, DIM_CLASS]);
    assert.equal(f.lens.isBest(asRow('storage', LIST[1])), false, 'Trading only');
    assert.equal(f.lens.rowClass(asRow('storage', LIST[3]), readAnimal(asRow('storage', LIST[3]))), null, 'Trading only');
    // a re-read that changes nothing for the star: no refresh
    f.lens.onList({ epoch: 1, complete: true, changed: ['C'] });
    assert.equal(f.refreshes, 1);
    // a sort: a new epoch, incomplete; the star and the dim go until the read completes
    f.complete = false;
    f.lens.onList({ epoch: 2, complete: false });
    assert.equal(f.refreshes, 2);
    assert.equal(f.lens.isBest(asRow('market', LIST[1])), false);
    assert.equal(f.lens.rowClass(asRow('market', LIST[3]), readAnimal(asRow('market', LIST[3]))), null);
    f.complete = true;
    f.epoch = 2;
    f.lens.onList({ epoch: 2, complete: true, changed: [] });
    assert.equal(f.lens.isBest(asRow('market', LIST[1])), true, 'back after the read');
    assert.equal(f.lens.rowClass(asRow('market', LIST[3]), readAnimal(asRow('market', LIST[3]))), DIM_CLASS, 'the dim kept through the sort');
});

test('the dim: unknown scores dim too; off dims nothing; a change refreshes only on a complete list', () => {
    const f = fakeList();
    f.rows = [...LIST, record('S', [undefined, undefined, undefined, undefined], 500, { isShoal: true })];
    f.complete = true;
    f.lens.onList({ epoch: 1, complete: true, changed: [] });
    const n = f.refreshes;
    assert.equal(f.lens.setDim(70), true);
    assert.equal(f.refreshes, n + 1);
    const cls = f.rows.map(r => f.lens.rowClass(asRow('market', r), readAnimal(asRow('market', r))));
    assert.deepEqual(cls, [null, null, DIM_CLASS, DIM_CLASS, DIM_CLASS], '65 and 40 below 70; the shoal has no score');
    assert.equal(f.lens.setDim(70), false, 'the same value: nothing');
    f.lens.setDim(0);
    assert.ok(f.rows.every(r => f.lens.rowClass(asRow('market', r), readAnimal(asRow('market', r))) === null), 'off');
    f.lens.setDim(55);
    assert.equal(f.lens.state.dimBelow, 0, 'not a step: off');
});

test('the setting as stored, and its steps', () => {
    assert.equal(dimOf({ dimBelow: 60 }), 60);
    assert.equal(dimOf({ dimBelow: '70' }), 70);
    for (const bad of [null, undefined, {}, { dimBelow: 55 }, 'x', { dimBelow: -1 }]) assert.equal(dimOf(bad), 0);
    assert.deepEqual(DIM_STEPS.map(nextDim), [50, 60, 70, 80, 90, 0]);
});

test('the star: a best class, a star and a tooltip line on Trading', () => {
    const a = readAnimal(asRow('market', LIST[1]));
    const b = buildBadge(doc, a, 'market', true);
    assert.equal(b.className, 'GeneLensMaster_badge tier_good market best');
    assert.equal(b.find('GeneLensMaster_star').textContent, '★');
    assert.match(b.title, /Best value on this page/);
    const plain = buildBadge(doc, a, 'market');
    assert.equal(plain.find('GeneLensMaster_star'), null);
    assert.doesNotMatch(plain.title, /Best value/);
});

test('FIELDS: everything readAnimal reads, for the data layer', () => {
    const seen = new Set();
    readAnimal({ get: p => { seen.add(p); }, getAt: (path, p) => { seen.add(`${path.join('/')}/${p}`); } });
    assert.deepEqual([...seen].sort(), [...FIELDS].sort());
});

test('the control: its label, and a click steps to the next setting', () => {
    const picked = [];
    const c = createControl(doc, n => picked.push(n));
    assert.equal(c.el.textContent, 'Gene Lens Master: dim off');
    c.el.click();
    assert.deepEqual(picked, [50]);
    c.show(60);
    assert.equal(c.el.textContent, dimLabel(60));
    assert.equal(dimLabel(60), 'Gene Lens Master: dim below 60');
    c.el.click();
    assert.deepEqual(picked, [50, 70]);
    c.show(90);
    c.el.click();
    assert.deepEqual(picked, [50, 70, 0], 'after 90, off');
});
