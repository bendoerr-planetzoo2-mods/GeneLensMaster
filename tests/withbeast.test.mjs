// Gene Lens Master's wiring (wire.js) on BEAST's own data layer and row helper (datacore.js, rowcore.js), over a fake
// Trading list that behaves as BEAST's survey of the game found: a sort removes every row, the adds come about a second
// later, and a row element knows only its slot. Checks the star follows its animal, nothing is marked before the
// list is complete, and the dim is a row class kept through a sort.
// Needs a BEAST checkout: BEAST=<path> (default ../BEAST beside this repo); skipped without one, unless CI or
// BEAST_REQUIRED=1 is set: then it fails (tests/helpers/beast.mjs).
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beast, beastRequired } from './helpers/beast.mjs';
import { wireGeneLens } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/wire.js';

const JS = 'packs/BEAST/UI/UIGameface/js/beast';
const fallback = join(process.cwd(), '..', 'BEAST');
const BEAST = beast([`${JS}/datacore.js`, `${JS}/rowcore.js`], `no BEAST checkout at ${fallback} (set BEAST)`, fallback);
const js = join(resolve(BEAST.root), ...JS.split('/'));

class El {
    constructor(className = '') {
        this.nodeType = 1;
        this.tagName = 'DIV';
        this.className = className;
        this.childNodes = [];
        this.parentNode = null;
        this.textContent = '';
        this.style = {};
        this.title = '';
        this.listeners = {};
        const self = this;
        this.classList = {
            contains: c => self.className.split(' ').includes(c),
            add: c => { if (!self.classList.contains(c)) self.className = `${self.className} ${c}`.trim(); },
            remove: c => { self.className = self.className.split(' ').filter(x => x && x !== c).join(' '); },
        };
    }
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
    addEventListener(n, fn) { this.listeners[n] = fn; }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
    insertBefore(c, ref) {
        if (!ref) return this.appendChild(c);
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = this;
        this.childNodes.splice(this.childNodes.indexOf(ref), 0, c);
        return c;
    }
    removeChild(c) { this.childNodes.splice(this.childNodes.indexOf(c), 1); c.parentNode = null; return c; }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() { const k = this.parentNode ? this.parentNode.childNodes : []; return k[k.indexOf(this) + 1] || null; }
    querySelectorAll(sel) {
        const want = sel.split('.').filter(Boolean);
        const out = [];
        const walk = n => { for (const c of n.childNodes) { if (want.every(w => c.classList.contains(w))) out.push(c); walk(c); } };
        walk(this);
        return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    find(cls) {
        if (this.className.split(' ').includes(cls)) return this;
        for (const c of this.childNodes) { const f = c.find(cls); if (f) return f; }
        return null;
    }
}

// an animal on the Trading list; the four genes alike, so the gene score is 100 × g
const animal = (name, g, price) => ({ species: '[Animal_Warthog]', name, gender: 1, colormorphLabel: '', auctionSource: 'Frontier',
    auctionPrice: price, auctionIsConservationCredits: false, isShoal: false, isExhibit: false,
    genes: { size: g, longevity: g, fertility: g, immunity: g } });
const A = animal('A', 0.9, 3000);   // 90, V 30
const B = animal('B', 0.7, 1000);   // 70, V 70: the best value
const C = animal('C', 0.65, 1000);  // 65, V 65
const D = animal('D', 0.4, 1000);   // 40: dimmed below 60

async function world(n) {
    const { createData, SCREENS } = await import(pathToFileURL(join(js, 'datacore.js')).href);
    const { createRows, dataSource, ROW_SELECTOR, HOST_SELECTOR } = await import(pathToFileURL(join(js, 'rowcore.js')).href);
    const LIST = SCREENS.market;
    const slotCtx = i => LIST.concat([`animal_${i}`]);
    let t = 0;
    const frames = [];
    const intervals = [];
    const store = new Map();
    const listeners = new Map();
    let nextId = 1;
    let children = [];
    const reports = [];
    const ds = {
        getValues(ctx, names) {
            const a = store.get(ctx.join('/'));
            const o = {};
            for (const k of names) o[k] = a ? (k === 'id' ? ctx[ctx.length - 1].slice(7) : a[k]) : null;
            return o;
        },
        getValue(ctx, prop) {
            const a = store.get(ctx.slice(0, -2).join('/'));
            return a && prop === 'value' ? a.genes[ctx[ctx.length - 1]] : null;
        },
        listen(ctx, fn) { const id = nextId++; listeners.set(id, fn); return id; },
        release(id) { listeners.delete(id); },
    };
    const fire = (kind, ctx) => { for (const fn of listeners.values()) fn(kind, ctx, -1); };
    const env = {
        now: () => t,
        requestFrame: fn => frames.push(fn),
        setInterval: (fn, ms) => { intervals.push({ fn, ms, next: t + ms }); return intervals.length; },
        clearInterval: () => {},
        setTimeout: () => 0,
        report: (mod, status, text) => reports.push(`${mod} ${status} ${text}`),
    };
    const d = createData({ ...env, ds });
    const root = new El('Page');
    const rowEls = [];
    for (let i = 0; i < n; i++) {
        const row = new El(ROW_SELECTOR.slice(1));
        row._component = { props: { context: slotCtx(i) } };
        row.appendChild(new El(HOST_SELECTOR.slice(1)));
        root.appendChild(row);
        rowEls.push(row);
    }
    const document = { createElement: () => new El(), querySelectorAll: sel => root.querySelectorAll(sel), body: root };
    const helper = createRows({ ...env, options: {}, document, timeReattach: false,
        source: dataSource({ subscribe: d.subscribe, rowAt: d.rowAt, rows: d.rows }, () => undefined) });
    const rows = { addRowBadge: s => helper.addRowBadge(s) };
    if (typeof helper.refresh === 'function') rows.refreshRowBadges = mod => helper.refresh(mod);
    const lens = wireGeneLens({ rows, data: { subscribe: d.subscribe, rows: d.rows }, report: env.report, document });
    return {
        rowEls, reports, lens, refresh: typeof helper.refresh === 'function',
        clear() { for (let i = children.length - 1; i >= 0; i--) { store.delete(children[i].join('/')); fire('Removed', children[i]); } children = []; },
        fill(list) { children = list.map((a, i) => { const c = slotCtx(i); store.set(c.join('/'), a); fire('Added', c); return c; }); },
        advance(ms) {
            const end = t + ms;
            while (t < end) {
                t += 16;
                for (const fn of frames.splice(0)) fn();
                for (const iv of intervals) if (t >= iv.next) { iv.next = t + iv.ms; iv.fn(); }
            }
        },
        badge(el) { return el.find('GeneLensMaster_badge'); },
        name(el) { const b = el.find('GeneLensMaster_badge'); return b ? b.find('GeneLensMaster_score').textContent : null; },
        best(el) { const b = el.find('GeneLensMaster_badge'); return !!(b && b.className.split(' ').includes('best')); },
        dim(el) { return el.classList.contains('GeneLensMaster_dim'); },
    };
}

test('on BEAST\'s data layer and row helper: the star follows its animal through a sort; the dim is kept', { skip: BEAST.skip }, async t => {
    assert.ok(BEAST.ok, BEAST.why);
    const w = await world(4);
    if (!w.refresh) {
        // BEAST's main has had refreshRowBadges since BEAST #42, so in CI its absence is a failure
        assert.ok(!beastRequired(), 'this BEAST has no refreshRowBadges');
        t.skip('this BEAST has no refreshRowBadges');
        return;
    }
    // the stored setting: dim below 60
    w.lens.start({ store: { get: () => ({ dimBelow: 60 }), set: () => Promise.resolve(true), onReady: fn => fn({ dimBelow: 60 }) } });
    w.fill([A, B, C, D]);
    w.advance(1000);
    assert.deepEqual(w.rowEls.map(el => w.name(el)), ['90', '70', '65', '40']);
    assert.deepEqual(w.rowEls.map(el => w.best(el)), [false, true, false, false], 'B starred');
    assert.deepEqual(w.rowEls.map(el => w.dim(el)), [false, false, false, true], 'D dimmed');
    // a sort: every row removed; the adds come a second later; nothing marked meanwhile
    w.clear();
    w.advance(300);
    assert.ok(w.rowEls.every(el => !w.best(el) && !w.dim(el)), 'an unread list: no star, no dim');
    w.advance(700);
    w.fill([D, C, B, A]);
    w.advance(1000);
    assert.deepEqual(w.rowEls.map(el => w.name(el)), ['40', '65', '70', '90']);
    assert.deepEqual(w.rowEls.map(el => w.best(el)), [false, false, true, false], 'the star moved with B');
    assert.deepEqual(w.rowEls.map(el => w.dim(el)), [true, false, false, false], 'the dim moved with D');
    // the control: a click to the next step (70) dims C too, at once
    w.lens.control.el.listeners.click();
    w.advance(200);
    assert.deepEqual(w.rowEls.map(el => w.dim(el)), [true, true, false, false]);
    assert.equal(w.reports.filter(r => r.includes('fail')).length, 0, w.reports.join('\n'));
});
