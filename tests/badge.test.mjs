// Gene Lens Master's badge: the animal read from BEAST's row (row.get, row.getAt), and the element it builds.
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { badgeData, buildBadge, readAnimal } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/badge.js';

class El {
    constructor() { this.childNodes = []; this.className = ''; this.textContent = ''; this.style = {}; this.title = ''; }
    appendChild(c) { this.childNodes.push(c); return c; }
    find(cls) {
        if (this.className.split(' ').includes(cls)) return this;
        for (const c of this.childNodes) { const f = c.find(cls); if (f) return f; }
        return null;
    }
    all(cls) {
        const out = this.className.split(' ').includes(cls) ? [this] : [];
        return out.concat(...this.childNodes.map(c => c.all(cls)));
    }
}
const doc = { createElement: () => new El() };

// a BEAST row over a flat map: "prop" and "genetics/<gene>/value"
function row(screen, values) {
    return {
        screen,
        get: p => values[p],
        getAt: (path, p) => values[`${path.join('/')}/${p}`],
    };
}

const WOLF = {
    id: 'animal_7', isShoal: false, isExhibit: false, auctionPrice: 2000, auctionIsConservationCredits: false,
    'genetics/size/value': 0.9, 'genetics/longevity/value': 0.81, 'genetics/fertility/value': 0.8, 'genetics/immunity/value': 0.8,
};

test('readAnimal takes what the scores need from the row', () => {
    const a = readAnimal(row('market', WOLF));
    assert.equal(a.id, 'animal_7');
    assert.equal(a.price, 2000);
    assert.deepEqual(a.genes, { size: 0.9, longevity: 0.81, fertility: 0.8, immunity: 0.8 });
    const b = readAnimal(row('market', { ...WOLF, auctionPrice: '1,500' }));
    assert.equal(b.price, 1500, 'a price as display text');
    const c = readAnimal(row('storage', { id: 'x' }));
    assert.equal(c.price, undefined);
    assert.deepEqual(c.genes, { size: undefined, longevity: undefined, fertility: undefined, immunity: undefined });
});

test('genes are read on the game\'s 0..1 scale only: 0 and 1 kept, anything outside unknown, its bar off (GeneLens#1 review)', () => {
    const a = readAnimal(row('storage', { ...WOLF, 'genetics/size/value': 1, 'genetics/longevity/value': 0,
        'genetics/fertility/value': 1.5, 'genetics/immunity/value': -0.1 }));
    assert.deepEqual(a.genes, { size: 1, longevity: 0, fertility: undefined, immunity: undefined });
    const b = readAnimal(row('storage', { ...WOLF, 'genetics/size/value': 75 }));
    assert.equal(b.genes.size, undefined, 'a 0..100 value is not rescaled');
    assert.equal(badgeData(b, 'storage').g, 80, 'the score leaves the unknown gene out: (0.81 + 0.8 + 0.8) / 3');
    const el = buildBadge(doc, b, 'storage');
    assert.deepEqual(el.all('GeneLensMaster_bar').map(x => x.className), ['GeneLensMaster_bar off', 'GeneLensMaster_bar', 'GeneLensMaster_bar', 'GeneLensMaster_bar']);
});

test('the badge: score in its tier, four bars, B; V on Trading only', () => {
    const a = readAnimal(row('market', WOLF));
    const d = badgeData(a, 'market');
    assert.deepEqual([d.g, d.b, d.v, d.tier], [83, 80, 41.5, 'great']);
    const m = buildBadge(doc, a, 'market');
    assert.equal(m.className, 'GeneLensMaster_badge tier_great market');
    assert.equal(m.find('GeneLensMaster_score').textContent, '83');
    assert.equal(m.all('GeneLensMaster_bar').length, 4);
    assert.equal(m.all('GeneLensMaster_barFill')[0].style.height, '90%');
    assert.deepEqual(m.all('GeneLensMaster_val').map(e => e.textContent), ['80', '41.5']);
    assert.match(m.title, /Gene score 83 .*\nBreeder score 80 .*\nValue 41.5: gene score per 1,000 cash/);
    const s = buildBadge(doc, a, 'storage');
    assert.deepEqual(s.all('GeneLensMaster_val').map(e => e.textContent), ['80'], 'no value index on Storage');
});

test('exhibit and shoal animals: bars off where the game shows a dash', () => {
    const ex = buildBadge(doc, readAnimal(row('storage', { ...WOLF, isExhibit: true })), 'storage');
    assert.deepEqual(ex.all('GeneLensMaster_bar').map(b => b.className), ['GeneLensMaster_bar off', 'GeneLensMaster_bar', 'GeneLensMaster_bar', 'GeneLensMaster_bar off']);
    const shoal = buildBadge(doc, readAnimal(row('storage', { ...WOLF, isShoal: true })), 'storage');
    assert.equal(shoal.className, 'GeneLensMaster_badge tier_none storage');
    assert.equal(shoal.find('GeneLensMaster_score').textContent, '–');
});

// genelens.css names the badge's classes for display: flex (no `.GeneLensMaster_badge *`, BEAST S25), so every class
// buildBadge makes must be in that rule, or its element lays out without display (Lilith, Old Man on #6)
test('every class the badge builds is in the stylesheet\'s display rule', () => {
    const css = readFileSync(new URL('../pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css', import.meta.url), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.split('}').find(r => /display:\s*flex/.test(r) && r.includes('.GeneLensMaster_badge,'));
    assert.ok(rule, 'the display rule');
    const listed = new Set((rule.split('{')[0].match(/\.GeneLensMaster_\w+/g) || []).map(c => c.slice(1)));
    const built = new Set();
    const walk = el => {
        for (const c of el.className.split(' ')) if (c.startsWith('GeneLensMaster_')) built.add(c);
        el.childNodes.forEach(walk);
    };
    walk(buildBadge(doc, readAnimal(row('market', WOLF)), 'market', true));
    assert.ok(built.size >= 9, [...built].join(' '));
    assert.deepEqual([...built].filter(c => !listed.has(c)), [], 'a class the badge builds is missing from the rule');
});
