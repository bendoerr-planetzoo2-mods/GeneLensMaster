import test from 'node:test';
import assert from 'node:assert/strict';
import { createGenealogy, createRows, isBadLetter, isBadPair, overallOf, pairOf, rebuild } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/genealogy.js';

const lit = s => `[STRING_LITERAL:Value=|${s}|]`;

// the game's h: children flattened, false and null dropped here (the game's keeps them as empty text)
const h = (nodeName, attributes, ...children) => ({ nodeName, attributes: attributes || undefined, children: children.flat(3).filter(c => c != null && c !== false) });
class Component {
    constructor() { this.state = {}; }
    setState(s) { this.state = { ...this.state, ...s }; }
}
const [Divider, GeneticIdentity, NeedsBarListItemDS, NeedsBarListItem, StatItem, InnerPanel, ListItem, AnimalCertificate] = Array.from({ length: 8 }, () => () => null);
const rows = createRows({
    preact: { h, Component }, DataStoreComponent: { decorate: c => c }, InnerPanel, ListItem, NeedsBarListItem, NeedsBarListItemDS, StatItem, stringLiteral: lit, translate: s => ({ '[m0]': 'Albino: White coat', '[m1]': 'Erythristic: Golden coat' })[s],
    getRewardColourMod: tier => ['bronze', 'silver', 'gold'][tier] || '',
    bindDSPropsToState: (component, context, helper, fields) => { for (const f of fields) helper.addPropertyListener(context, f, v => component.setState({ [f]: v })); },
});
const { ColorRow, Overall, GeneRow, SourceRow } = rows;

function mount(Type, props, store) {
    const c = new Type();
    const listeners = [];
    const helper = { addPropertyListener: (context, prop, fn) => listeners.push([[...context, prop].join('/'), fn]), getAllPropertiesNow: () => listeners.forEach(([k, fn]) => fn(store[k] === undefined ? null : store[k])) };
    c.onContextChanged(props.context, helper);
    return { draw: () => c.render(props, c.state), change: more => { Object.assign(store, more); helper.getAllPropertiesNow(); } };
}
const all = (v, pred) => (v && typeof v === 'object' ? [...(pred(v) ? [v] : []), ...v.children.flatMap(c => all(c, pred))] : []);

const G = ['genealogy', 'genetics'];
const certificate = () => h(AnimalCertificate, { name: lit('Theo'), source: lit('City Zoo'), rewardTier: 0 });
const popup = (panel, ...below) => h('modal', { rootClassName: 'GenealogyPopup_root', header: '[GENEALOGY]' },
    h('div', { className: 'GenealogyPopup_content' }, h('div', { className: 'GenealogyPopup_rightBg' }),
        h('div', { className: 'GenealogyPopup_left' }, h('button', null), h('status', null), panel, ...(below.length ? below : [certificate()])),
        h('div', { className: 'GenealogyPopup_center' })));
const line = () => h(Divider, null);
const gamePanel = () => h(InnerPanel, { modifiers: 'extraLargeSpacing' },
    h('div', { className: 'GenealogyPopup_genes' }, h(NeedsBarListItemDS, { context: [...G, 'longevity'] }), h(NeedsBarListItemDS, { context: [...G, 'size'] })),
    line(), h(GeneticIdentity, { context: [...G, 'fertility'] }), line(), h(GeneticIdentity, { context: [...G, 'immunity'] }));

test('a pair is read from the game\'s text; unknown genes aren\'t a pair', () => {
    assert.equal(pairOf(lit('AB')), 'AB');
    for (const t of [lit('??'), lit('A?'), '', null, undefined]) assert.equal(pairOf(t), null, String(t));
});

test('Fertility and Immunity: the same letter twice is a bad pair, whatever the letter; no letter is bad alone', () => {
    for (const gene of ['fertility', 'immunity']) {
        for (const p of ['AA', 'BB', 'CC', 'DD']) assert.equal(isBadPair(gene, p), true, `${gene} ${p}`);
        for (const p of ['AB', 'CD', 'DA', null]) assert.equal(isBadPair(gene, p), false, `${gene} ${p}`);
        for (const l of 'ABCD') assert.equal(isBadLetter(gene, l), false, `${gene} ${l}`);
    }
});

test('Longevity and Vitality: a C or a D is a bad letter; no pair is bad', () => {
    for (const gene of ['longevity', 'size']) {
        assert.deepEqual([...'ABCD?'].map(l => isBadLetter(gene, l)), [false, false, true, true, false], gene);
        for (const p of ['AA', 'CC', 'CD', null]) assert.equal(isBadPair(gene, p), false, `${gene} ${p}`);
    }
});

test('Overall is the badges\' gene score; this screen\'s 1% for a fertility of 0 counts as 0', () => {
    assert.equal(overallOf({ longevity: 10 / 12, size: 9 / 12, fertility: 1, immunity: 1 / 6 }), 69);
    assert.equal(overallOf({ longevity: 0.5, size: 0.5, fertility: 0.01, immunity: 0.495 }), 37, '1.495 / 4 is 37.4; the 1% would make it 37.6, so 38');
    assert.equal(overallOf({}), null);
    assert.equal(overallOf({ longevity: null, size: null, fertility: null, immunity: null }), null, 'before the values come');
});

test('the left column: Overall, line, Longevity and Vitality, line, Fertility, Immunity and the color; then the source', () => {
    const p = popup(gamePanel());
    const left = p.children[0].children[1];
    const [button, status, panel] = left.children;
    const [, line1, , line2] = panel.children;
    assert.equal(rebuild(p, h, rows), true);
    const [overall, a, first, b, second, ...rest] = panel.children;
    assert.equal(rest.length, 0);
    assert.equal(overall.nodeName, Overall);
    assert.deepEqual(overall.attributes.context, G);
    assert.ok(a === line1 && b === line2, 'the game\'s own two lines, and no third');
    assert.deepEqual([first, second].map(g => g.children.map(r => [r.nodeName === GeneRow, r.attributes.gene, r.attributes.context.join('/')])), [
        [[true, 'longevity', 'genealogy/genetics/longevity'], [true, 'size', 'genealogy/genetics/size']],
        [[true, 'fertility', 'genealogy/genetics/fertility'], [true, 'immunity', 'genealogy/genetics/immunity'], [false, undefined, 'genealogy/genelens']],
    ]);
    assert.equal(second.children[2].nodeName, ColorRow);
    assert.ok(left.children[0] === button && left.children[1] === status && left.children[2] === panel);
    assert.deepEqual(left.children.slice(3).map(c => [c.nodeName === SourceRow, c.attributes]), [[true, { source: lit('City Zoo'), rewardTier: 0 }]], 'in the certificate\'s place');
});

test('the color row: whether the animal shows or carries a morph, and each of its species\' morphs with its pair', () => {
    const at = 'genealogy/genelens/';
    const row = mount(ColorRow, { context: ['genealogy', 'genelens'] }, { [`${at}color`]: 'ADCCCBBADBCD', [`${at}morph0`]: '[m0]', [`${at}morph1`]: '[m1]' });
    const head = () => { const { label, value, noTranslateValue } = all(row.draw(), n => n.nodeName === ListItem)[0].attributes; return [label, value, noTranslateValue]; };
    assert.deepEqual(head(), ['[Zoopedia_Filter_Colourmorph]', 'Carrier', true]);
    const letter = x => (x.attributes.className.includes('GeneLensMaster_good') ? `(${x.children[0]})` : x.children[0]);
    const boxes = () => all(row.draw(), n => n.nodeName === StatItem).map(t => {
        const [name, pair] = t.children;
        return `${name.children[0]}${name.attributes.className.includes('idle') ? ' (faint)' : ''} ${pair.children.map(letter).join('')}`;
    });
    assert.deepEqual(boxes(), ['Albino (A)B', 'Erythristic D(A)']);
    row.change({ [`${at}color`]: 'BABBBBBABBBB' });
    assert.deepEqual([head()[1], ...boxes()], ['Erythristic', 'Albino (faint) BB', 'Erythristic (A)(A)']);
    row.change({ [`${at}color`]: 'BBAAAABBAAAA' });
    assert.deepEqual([head()[1], ...boxes()], ['None', 'Albino (faint) BB', 'Erythristic (faint) BB']);
    const nothing = h('div', { className: 'GeneLensMaster_noColor' });
    row.change({ [`${at}color`]: '' });
    assert.deepEqual(row.draw(), nothing, 'unknown letters');
    row.change({ [`${at}color`]: 'ADCCCBBADBCD', [`${at}morph0`]: '', [`${at}morph1`]: '' });
    assert.deepEqual(row.draw(), nothing, 'a species without morphs');
});

test('a left column this wasn\'t written for stays the game\'s', () => {
    const more = gamePanel();
    more.children.push(line());
    const swapped = gamePanel();
    swapped.children.reverse();
    const other = gamePanel();
    other.children[2].attributes.context = [...G, 'resilience'];
    const popups = {
        more: popup(more), swapped: popup(swapped), other: popup(other), none: popup(h(InnerPanel, null)),
        'another certificate': popup(gamePanel(), h(AnimalCertificate, { name: lit('Theo') })),
        'one more below': popup(gamePanel(), certificate(), h('button', null)),
    };
    for (const [name, p] of Object.entries(popups)) {
        const before = JSON.stringify(p);
        assert.equal(rebuild(p, h, rows), false, name);
        assert.equal(JSON.stringify(p), before, name);
    }
});

function boxes(gene, pairs) {
    const at = list => Object.fromEntries(list.split(' ').map((p, i) => [`genealogy/genetics/${gene}/genes/gene${i}`, lit(p)]));
    const row = mount(GeneRow, { gene, context: [...G, gene] }, at(pairs));
    const has = (n, c) => !!n.attributes && String(n.attributes.className).split(' ').includes(c);
    const show = () => all(row.draw(), n => n.nodeName === StatItem).map(n => {
        const letters = all(n, x => has(x, 'GeneLensMaster_letter')).map(x => (has(x, 'GeneLensMaster_bad') ? `(${x.children[0]})` : x.children[0])).join('');
        const label = n.attributes.label === undefined ? '' : (/\|(.*)\|/.exec(n.attributes.label) || ['', ''])[1];
        assert.ok(!letters || !label, 'the letters or the label, never both');
        return all(n, x => has(x, 'GeneLensMaster_badPair')).length ? `[${letters}${label}]` : letters + label;
    }).join(' ');
    return { show, row, change: list => row.change(at(list)) };
}

test('Fertility\'s and Immunity\'s row: the game\'s bar and six pairs, only the bad pairs outlined', () => {
    const immunity = boxes('immunity', 'AA CC AB BB AA AA');
    assert.deepEqual(all(immunity.row.draw(), n => n.nodeName === NeedsBarListItemDS).map(n => n.attributes.context.join('/')), ['genealogy/genetics/immunity']);
    assert.equal(immunity.show(), '[AA] [CC] AB [BB] [AA] [AA]');
    immunity.change('AD CD BB ?? AB DD');
    assert.equal(immunity.show(), 'AD CD [BB] ?? AB [DD]', 'another animal in the same popup');
    assert.equal(boxes('fertility', 'BA AB BD BA BA BB').show(), 'BA AB BD BA BA [BB]');
});

test('Longevity\'s and Vitality\'s row: only the bad letters marked, never the pair', () => {
    const longevity = boxes('longevity', 'BA AA BB CA BD CC');
    assert.equal(longevity.show(), 'BA AA BB (C)A B(D) (C)(C)');
    longevity.change('?? ?? ?? ?? ?? ??');
    assert.equal(longevity.show(), '?? ?? ?? ?? ?? ??');
    assert.equal(boxes('size', 'AB CD AA BB CA AB').show(), 'AB (C)(D) AA BB (C)A AB');
});

test('the Overall row: the game\'s bar with the score, colored by the game\'s thresholds, following the animal', () => {
    const value = (l, s, f, i) => ({ 'genealogy/genetics/longevity/value': l, 'genealogy/genetics/size/value': s, 'genealogy/genetics/fertility/value': f, 'genealogy/genetics/immunity/value': i });
    const row = mount(Overall, { context: G }, { ...value(10 / 12, 9 / 12, 1, 1 / 6), 'genealogy/genetics/longevity/positiveThreshold': 2 / 3, 'genealogy/genetics/longevity/negativeThreshold': 1 / 3 });
    const shown = () => { const v = row.draw(); assert.equal(v.nodeName, NeedsBarListItem); return v.attributes; };
    let a = shown();
    assert.deepEqual([a.label, a.value, a.valueLabel, a.positiveThreshold, a.negativeThreshold, a.focusable], [lit('Overall'), 0.69, '[PERCENTAGE:Value=(69)]', 2 / 3, 1 / 3, false]);
    row.change(value(0, 0, 0.01, 0));
    a = shown();
    assert.deepEqual([a.value, a.valueLabel], [0, '[PERCENTAGE:Value=(0)]'], 'an animal without known genes, as the game shows its genes');
    a = mount(Overall, { context: G }, {}).draw().attributes;
    assert.deepEqual([a.value, a.valueLabel], [undefined, undefined], 'nothing before the values come');
});

test('the Source row: the certificate\'s source, and its medal when there is one', () => {
    const item = props => all(SourceRow(props), n => n.nodeName === ListItem)[0].attributes;
    const a = item({ source: lit('City Zoo'), rewardTier: 0 });
    assert.deepEqual([a.label, a.value, a.focusable], ['[InfoPanel_Animal_SourceHeader]', lit('City Zoo'), false]);
    assert.equal(a.rightInternalChildren.attributes.className, 'AnimalCertificate_medal GeneLensMaster_medal bronze');
    assert.equal(item({ source: lit('City Zoo'), rewardTier: undefined }).rightInternalChildren, undefined);
});

function popupClass(panel) {
    return class {
        constructor() { this._geneticsContext = G; this.redraws = 0; }
        render() { return popup(panel()); }
        enqueueForceUpdate() { this.redraws += 1; }
    };
}
const isOurs = p => all(p, n => n.nodeName === Overall).length === 1;

test('the hook changes the popup\'s class once, redraws the open one, and later popups open changed', () => {
    const Popup = popupClass(gamePanel);
    const reports = [];
    const g = createGenealogy({ h, rows, report: (...a) => reports.push(a) });
    const modal = { render() {} };
    g.after({}, modal);
    g.after({}, null);
    const first = new Popup();
    assert.equal(isOurs(first.render()), false);
    g.after({}, first);
    g.after({}, first);
    assert.equal(first.redraws, 1);
    assert.equal(isOurs(first.render()), true);
    const next = new Popup();
    assert.equal(isOurs(next.render()), true, 'changed from its first draw');
    g.after({}, next);
    assert.equal(next.redraws, 0);
    assert.deepEqual(reports, []);
});

test('a changed screen: said once, and the game\'s own popup from then on', () => {
    let panel = () => h(InnerPanel, null);
    const Popup = popupClass(() => panel());
    const reports = [];
    const g = createGenealogy({ h, rows, report: (...a) => reports.push(a) });
    const p = new Popup();
    g.after({}, p);
    assert.equal(isOurs(p.render()), false);
    panel = gamePanel;
    assert.equal(isOurs(p.render()), false);
    assert.deepEqual(reports, [['error', 'the Genealogy screen stays the game\'s own: it has changed']]);
});

test('an error while changing it: the popup still opens, the game\'s own', () => {
    const Popup = popupClass(gamePanel);
    const reports = [];
    // the last node made for the change fails, so a half-changed popup would show
    const g = createGenealogy({ h: (type, ...rest) => { if (type === SourceRow) throw new Error('no'); return h(type, ...rest); }, rows, report: (...a) => reports.push(a) });
    const p = new Popup();
    g.after({}, p);
    const drawn = p.render();
    assert.equal(JSON.stringify(drawn), JSON.stringify(popup(gamePanel())));
    assert.equal(isOurs(drawn), false);
    assert.deepEqual(reports, [['error', 'the Genealogy screen stays the game\'s own: no']]);
});
