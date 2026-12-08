// Gene Lens Master's wiring (wire.js) with fake BEAST modules: the dim control shown only while Trading has rows,
// and the setting's writes to the page store (a click before the slot loads, two quick clicks with the first
// refused; Kitten on GeneLens#2).
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { wireGeneLens } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/wire.js';

class El {
    constructor() { this.childNodes = []; this.className = ''; this.textContent = ''; this.style = {}; this.title = ''; this.listeners = {}; }
    appendChild(c) { this.childNodes.push(c); return c; }
    addEventListener(n, fn) { this.listeners[n] = fn; }
    click() { this.listeners.click(); }
}

// hub: what BEAST's page already knows of the hub gate when Gene Lens Master wires (null: not said yet); its
// onHubGate replays it at once, as beast.js does
function fake(hub = null) {
    const f = { list: { rows: [], complete: false, epoch: 1 }, subs: [], refreshes: 0, reports: [], writes: [], stored: null, readyFns: [] };
    const rows = { addRowBadge: () => true, refreshRowBadges: () => { f.refreshes += 1; } };
    const data = { subscribe: (screen, fields, fn) => { f.subs.push(fn); }, rows: () => ({ ...f.list, rows: f.list.rows.slice() }) };
    const document = { createElement: () => new El(), body: new El() };
    const onHubGate = fn => { f.gate = fn; if (hub !== null) fn(hub); return () => {}; };
    f.wired = wireGeneLens({ rows, data, report: (mod, level, text) => f.reports.push(`${level} ${text}`), document, onHubGate });
    // the page store: each write waits for the test to answer it
    f.store = {
        get: () => f.stored,
        set: v => new Promise((resolve, reject) => f.writes.push({ v, resolve, reject })),
        onReady: fn => f.readyFns.push(fn),
    };
    f.notify = (complete, n) => {
        f.list = { rows: Array.from({ length: n }, (_, i) => ({ key: `k${i}`, values: {} })), complete, epoch: f.list.epoch + 1 };
        for (const fn of f.subs) fn({ epoch: f.list.epoch, complete, changed: [] });
    };
    f.load = value => { f.stored = value; for (const fn of f.readyFns) fn(value); };
    f.chip = () => f.wired.control.el;
    return f;
}
const settle = () => new Promise(r => setImmediate(r));

test('the control shows once a complete Trading read has rows; a sort keeps it; an empty complete list hides it', () => {
    const f = fake();
    assert.equal(f.chip().style.display, 'none', 'hidden at page open');
    f.notify(true, 5);
    assert.equal(f.chip().style.display, 'flex');
    f.notify(false, 0);
    assert.equal(f.chip().style.display, 'flex', 'a sort (incomplete, empty) keeps it');
    f.notify(true, 0);
    assert.equal(f.chip().style.display, 'none', 'the list closed: hidden');
});

test('the control hides while the hub is closed and comes back when it opens (BEAST S24 10.8 h)', () => {
    const f = fake();
    f.notify(true, 5);
    assert.equal(f.chip().style.display, 'flex');
    f.gate(false);
    assert.equal(f.chip().style.display, 'none', 'hub closed (in the park): hidden, though the last list had rows');
    f.gate(true);
    assert.equal(f.chip().style.display, 'none', 'hub open again: hidden until a fresh read (the old rows are from before the park)');
    f.notify(true, 5);
    assert.equal(f.chip().style.display, 'flex', 'a fresh complete read with rows: shown');
    f.notify(true, 0);
    f.gate(false);
    f.gate(true);
    assert.equal(f.chip().style.display, 'none', 'open with an empty list: still hidden');
});

test('wired after the gate said closed (a page reload in the park): hidden, and shown after the hub opens and reads', () => {
    const f = fake(false);
    f.notify(true, 5);
    assert.equal(f.chip().style.display, 'none', 'closed: hidden, even with rows');
    f.gate(true);
    f.notify(true, 5);
    assert.equal(f.chip().style.display, 'flex');
});

test('the stored setting loads; a click writes the next step', async () => {
    const f = fake();
    f.wired.start({ store: f.store });
    f.load({ dimBelow: 60 });
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 60');
    assert.equal(f.wired.lens.state.dimBelow, 60);
    f.chip().click();
    assert.deepEqual(f.writes.map(w => w.v), [{ dimBelow: 70 }]);
    f.writes[0].resolve(true);
    await settle();
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 70');
});

test('a click before the slot loads is kept, and written once it has; no jump back (Kitten on GeneLens#2)', async () => {
    const f = fake();
    f.wired.start({ store: f.store });
    f.chip().click();
    assert.equal(f.writes.length, 0, 'not written before the slot loads');
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 50');
    f.load({ dimBelow: 80 });
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 50', 'the click wins over the stored value');
    assert.deepEqual(f.writes.map(w => w.v), [{ dimBelow: 50 }]);
    assert.equal(f.reports.filter(r => r.startsWith('warn')).length, 0);
});

test('two quick clicks, the first refused: no roll-back while the newer write is out; its refusal rolls back (Kitten on GeneLens#2)', async () => {
    const f = fake();
    f.wired.start({ store: f.store });
    f.load({ dimBelow: 50 });
    f.chip().click();   // 60
    f.chip().click();   // 70
    assert.deepEqual(f.writes.map(w => w.v), [{ dimBelow: 60 }, { dimBelow: 70 }]);
    f.writes[0].reject(new Error('over budget'));
    await settle();
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 70', 'the newer write is still out: no roll-back');
    assert.equal(f.reports.filter(r => r.startsWith('warn')).length, 1);
    f.writes[1].reject(new Error('not loaded'));
    await settle();
    assert.equal(f.chip().textContent, 'Gene Lens Master: dim below 50', 'the newest refused: the stored value back');
    assert.equal(f.wired.lens.state.dimBelow, 50);
});
