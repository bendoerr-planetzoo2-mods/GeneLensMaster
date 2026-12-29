import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addAverages, addStrands, createCompare, createCompareParts, replaceYoung, statusOf, strandsOf, youngOf } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/compare.js';

const h = (nodeName, attributes, ...children) => ({ nodeName, attributes: attributes || undefined, children: children.flat(3).filter(c => c != null && c !== false) });
class Component {
    constructor() { this.state = {}; }
    setState(s) { this.state = { ...this.state, ...s }; }
}
const [ListItem, StatItem, GenderIndicator, TooltipContainer, NeedsBarListItem, GenePotential, IconBadge, ScrollPane, Headers, ParentListItem] = Array.from({ length: 10 }, () => () => null);
const COLORS = { Negative: 'neg', Warning: 'warn', Positive: 'pos' };
const parts = createCompareParts({
    preact: { h, Component }, DataStoreComponent: { decorate: c => c }, ColourModifier: COLORS, EAnimalGender: { Male: 'male', Female: 'female' }, GenderIndicator, IconBadge, ListItem, NeedsBarListItem, StatItem,
    TooltipContainer, TooltipPosition: { Bottom: 'bottom' }, percentage_prop_floor: v => `${Math.floor(v * 100)}%`, stringLiteral: s => `<${s}>`, translate: s => MORPH_TEXTS[s] || s,
    bindDSPropsToState: (component, context, helper, fields) => { for (const f of fields) helper.addPropertyListener(context, f, v => component.setState({ [f]: v })); },
});
function mount(Type, props, store) {
    const c = new Type();
    c.props = props;
    const listeners = [];
    const helper = { addPropertyListener: (context, prop, fn) => listeners.push([[...context, prop].join('/'), fn]), getAllPropertiesNow: () => listeners.forEach(([k, fn]) => fn(store[k] === undefined ? null : store[k])) };
    c.onContextChanged(props.context, helper);
    return { c, draw: () => c.render(props, c.state), change: more => { Object.assign(store, more); helper.getAllPropertiesNow(); } };
}
const all = (v, pred) => (v && typeof v === 'object' ? [...(pred(v) ? [v] : []), ...v.children.flatMap(c => all(c, pred))] : []);
const has = c => n => !!n.attributes && String(n.attributes.className).split(' ').includes(c);
const drawn = s => all(s, has('GeneLensMaster_letter')).map(x => (has('GeneLensMaster_bad')(x) ? `(${x.children[0]})` : x.children[0])).join('');

const ICON = { longevity: 'img/icons/IconLongevity.svg', size: 'img/icons/IconSize.svg', fertility: 'img/icons/IconFertility.svg', immunity: 'img/icons/IconImmunity.svg' };
const PAIR = {
    longevity: ['BCBBAABABDAB', 'BBBADBCBAAAB'], size: ['BBABBBABBABB', 'BBBAABABBABA'], fertility: ['DAADBDBCBDAA', 'BDDABBDBCABD'], immunity: ['ADCACDDDABCC', 'CDCADBAACDCD'],
};
const at = (who, gene) => `compareMates/genelens/${who}_${gene}`;
const store = () => Object.fromEntries(Object.entries(PAIR).flatMap(([g, [m, f]]) => [[at('mother', g), m], [at('father', g), f]]));
const gameRow = g => h(GenePotential, { icon: ICON[g], min: 0.1, max: 0.9 });

test('strands: 12 letters in two halves; anything else is unknown', () => {
    assert.deepEqual(strandsOf('BCBBAABABDAB'), ['BCBBAA', 'BABDAB']);
    for (const t of ['', null, undefined, 'BCBBAABABDA', 'BCBBAABABDABA', '????????????', 'BCBBAABABDAE']) assert.equal(strandsOf(t), null, String(t));
});

test('a young\'s gene: A and B of 12 for Longevity and Vitality, places that differ of 6 for Fertility and Immunity', () => {
    assert.equal(youngOf('longevity', 'BCBBAA', 'BBBADB'), 10 / 12);
    assert.equal(youngOf('size', 'CDCDCD', 'ABABAB'), 0.5);
    assert.equal(youngOf('fertility', 'DAADBD', 'BDDABB'), 5 / 6);
    assert.equal(youngOf('immunity', 'AAAAAA', 'AAAAAA'), 0);
    assert.equal(youngOf('fertility', 'CCCCCC', 'DDDDDD'), 1, 'C and D aren\'t bad there');
});

test('a young\'s color has the limits of the game\'s own column', () => {
    assert.deepEqual([0, 0.33, 1 / 3, 0.5, 0.66, 2 / 3, 1].map(v => statusOf(v, COLORS)), ['neg', 'neg', 'warn', 'warn', 'warn', 'pos', 'pos']);
});

test('a parent\'s row: its two strands; red are C and D for Longevity and Vitality, its own bad pairs for Fertility and Immunity', () => {
    const row = mount(parts.Strands, { context: ['compareMates', 'genelens'], who: 'mother', gene: 'longevity' }, store());
    const strands = () => all(row.draw(), has('GeneLensMaster_strand')).map(drawn);
    assert.deepEqual(strands(), ['B(C)BBAA', 'BAB(D)AB']);
    row.change({ [at('mother', 'longevity')]: 'AAAAAABBBBBB' });
    assert.deepEqual(strands(), ['AAAAAA', 'BBBBBB'], 'another mother');
    row.change({ [at('mother', 'longevity')]: '' });
    assert.deepEqual(row.draw(), h('div', null), 'unknown genes: nothing, not even the strands\' margin');
    const of = (who, gene) => all(mount(parts.Strands, { context: ['compareMates', 'genelens'], who, gene }, store()).draw(), has('GeneLensMaster_strand')).map(drawn);
    assert.deepEqual(of('father', 'fertility'), ['BDD(A)(B)B', 'DBC(A)(B)D'], 'the same letter at the same place of both strands');
    assert.deepEqual(of('mother', 'fertility'), ['DAA(D)BD', 'BCB(D)AA']);
    assert.deepEqual(of('mother', 'immunity'), ['A(D)CA(C)D', 'D(D)AB(C)C']);
});

const MORPH_TEXTS = { '[m0]': 'Albino: White coat', '[m1]': 'Erythristic: Golden coat' };
const morphs = { 'compareMates/genelens/morph0': '[m0]', 'compareMates/genelens/morph1': '[m1]' };
const colors = (mother, father) => ({ ...morphs, [at('mother', 'color')]: mother, [at('father', 'color')]: father });

test('under a parent\'s coat: each morph of its species with the parent\'s pair', () => {
    const coat = mount(parts.Morphs, { context: ['compareMates', 'genelens'], who: 'father' }, colors('ADCCCBBADBCD', 'BBBCDBBACBDC'));
    const boxes = () => all(coat.draw(), n => n.nodeName === StatItem).map(({ children: [name, pair] }) => `${name.children[0]}${has('GeneLensMaster_idle')(name) ? ' (faint)' : ''} ${
        pair.children.map(x => (has('GeneLensMaster_good')(x) ? `(${x.children[0]})` : x.children[0])).join('')}`);
    assert.deepEqual(boxes(), ['Albino (faint) BB', 'Erythristic B(A)']);
    coat.change({ [at('father', 'color')]: 'ADCCCBBADBCD' });
    assert.deepEqual(boxes(), ['Albino (A)B', 'Erythristic D(A)']);
    for (const none of ['', null]) {
        coat.change({ [at('father', 'color')]: none });
        assert.deepEqual(coat.draw(), h('div', { className: 'GeneLensMaster_noColor' }), 'unknown letters');
    }
});

const youngColumn = (genes = ['longevity', 'size', 'fertility', 'immunity']) => mount(parts.Young, { context: ['compareMates', 'genelens'], rows: genes.map(gameRow) }, store());
const results = v => all(v, n => n.nodeName === ListItem).map(n => n.attributes.rightInternalChildren.map(r => `${r.attributes.label} ${r.attributes.status}`).join(', '));

test('the young: four results a gene, lowest first, each in its color', () => {
    assert.deepEqual(results(youngColumn().draw()), ['83% pos, 83% pos, 83% pos, 83% pos', '100% pos, 100% pos, 100% pos, 100% pos',
        '50% warn, 83% pos, 83% pos, 100% pos', '33% warn, 50% warn, 83% pos, 83% pos']);
});

test('a gene without the letters of both parents keeps the game\'s row, the others don\'t', () => {
    const young = youngColumn();
    young.change({ [at('father', 'fertility')]: '' });
    const v = young.draw();
    assert.deepEqual(v.children.map(c => (c.nodeName === GenePotential ? 'game' : 'mod')), ['mod', 'mod', 'game', 'mod']);
    assert.equal(v.children[2].attributes.min, 0.1);
    const exhibit = youngColumn(['longevity', 'fertility']);
    exhibit.change(Object.fromEntries(['size', 'immunity'].flatMap(g => [[at('mother', g), ''], [at('father', g), '']])));
    assert.deepEqual(results(exhibit.draw()), ['83% pos, 83% pos, 83% pos, 83% pos', '50% warn, 83% pos, 83% pos, 100% pos'], 'an exhibit animal\'s two genes');
});

test('the matrix shows for the gene pointed at, under all rows, titled with the gene\'s name alone', () => {
    const young = youngColumn();
    const tip = () => all(young.draw(), n => n.nodeName === TooltipContainer);
    const on = () => all(young.draw(), n => n.nodeName === ListItem).filter(n => n.attributes.rootClassName.includes('GeneLensMaster_on')).map(n => n.attributes.userData);
    assert.equal(tip().length, 0);
    young.c.onHover(true, 'fertility');
    assert.equal(tip().length, 1);
    const { target, position, tooltipHeader } = tip()[0].attributes;
    assert.deepEqual([target === young.c, position, tooltipHeader, on()], [true, 'bottom', '[AnimalExchange_StatFertility]', ['fertility']]);
    young.c.onHover(true, 'immunity');
    young.c.onHover(false, 'fertility');
    assert.deepEqual(on(), ['immunity'], 'the row left after the next was entered closes nothing');
    young.c.onHover(false, 'immunity');
    assert.equal(tip().length, 0);
});

test('a pair\'s odds of each morph are rows of their own under the genes, and the four young show when one is pointed at', () => {
    const young = youngColumn();
    const colorRows = () => all(young.draw(), n => n.nodeName === ListItem && n.attributes.userData === 'color')
        .map(n => [n.attributes.label, n.attributes.rightInternalChildren.attributes.label, n.attributes.rightInternalChildren.attributes.status]);
    assert.deepEqual(colorRows(), [], 'without the letters');
    young.change(colors('ADCCCBBADBCD', 'BBBCDBBACBDC'));
    assert.equal(young.draw().children.length, 5);
    assert.deepEqual(colorRows(), [['<Erythristic>', '25%', 'pos']]);
    young.c.onHover(true, 'color');
    const [tip] = all(young.draw(), n => n.nodeName === TooltipContainer);
    assert.equal(tip.attributes.tooltipHeader, '[Zoopedia_Filter_Colourmorph]');
    const good = v => all(v, has('GeneLensMaster_letter')).map(x => (has('GeneLensMaster_good')(x) ? `(${x.children[0]})` : x.children[0])).join('');
    const words = v => [...all(v, n => n.nodeName === StatItem).map(s => s.attributes.label), ...all(v, has('GeneLensMaster_carried')).map(c => c.children[0])].join(' ');
    assert.deepEqual(all(tip, has('GeneLensMaster_young')).map(y => `${all(y, has('GeneLensMaster_strand')).map(good).join('/')} ${words(y)}`),
        ['(A)DCCCB/BBBCDB Carrier: Albino', '(A)DCCCB/B(A)CBDC Carrier: Albino, Erythristic', 'B(A)DBCD/BBBCDB Carrier: Erythristic', 'B(A)DBCD/B(A)CBDC <Erythristic>']);
    assert.deepEqual(all(tip, has('GeneLensMaster_named')).map(s => `${good(s)} ${words(s)}`), ['BBBCDB –', 'B(A)CBDC Erythristic', '(A)DCCCB Albino', 'B(A)DBCD Erythristic'], 'each parent\'s strand names its morphs');
    young.change(colors('AABBBBBBBBBB', 'AABBBBBBBBBB'));
    assert.deepEqual(all(young.draw(), has('GeneLensMaster_young')).map(words), ['<Albino> Carrier: Erythristic', 'Carrier: Albino, Erythristic', 'Carrier: Albino, Erythristic', 'None'], 'a young that shows one and carries another');
    young.change(colors('ABBBBBBABBBB', 'ABBBBBBABBBB'));
    assert.deepEqual(colorRows(), [['<Albino>', '25%', 'pos'], ['<Erythristic>', '25%', 'pos']], 'two possible morphs');
    young.change(colors('BBBBBBBBBBBB', 'ABBBBBBABBBB'));
    assert.deepEqual(colorRows(), [['[Zoopedia_Filter_Colourmorph]', '0%', undefined]], 'none possible');
    young.change({ ...colors('', 'ABBBBBBABBBB') });
    assert.deepEqual(colorRows(), [], 'one parent unknown');
    young.change({ ...colors('ABBBBBABBBBB', 'ABBBBBBABBBB'), 'compareMates/genelens/morph0': '', 'compareMates/genelens/morph1': '' });
    assert.deepEqual(colorRows(), [], 'a species without morphs');
});

function matrixOf(gene) {
    const young = youngColumn();
    young.c.onHover(true, gene);
    const m = all(young.draw(), has('GeneLensMaster_matrix'))[0];
    const [head, ...lines] = m.children;
    const genders = n => all(n, x => x.nodeName === GenderIndicator).map(x => x.attributes.gender).join();
    return {
        fathers: head.children.slice(1).map(f => `${genders(f)} ${drawn(f)}`),
        lines: lines.map(l => [`${genders(l.children[0])} ${drawn(l.children[0])}`, ...l.children.slice(1).map(y => `${all(y, has('GeneLensMaster_strand')).map(drawn).join('/')} ${all(y, n => n.nodeName === StatItem)[0].attributes.label}`)]),
        same: lines.map(l => l.children.slice(1).map(y => all(y, has('GeneLensMaster_same')).map(x => x.attributes.style.left))),
        texts: all(m, n => n.children.some(c => typeof c === 'string')).filter(n => !has('GeneLensMaster_letter')(n)).length,
    };
}

test('Fertility\'s matrix: the letters that meet the same letter are outlined, and none is red', () => {
    const m = matrixOf('fertility');
    assert.deepEqual(m.fathers, ['male BDDABB', 'male DBCABD']);
    assert.deepEqual(m.lines, [
        ['female DAADBD', 'DAADBD/BDDABB 83%', 'DAADBD/DBCABD 50%'],
        ['female BCBDAA', 'BCBDAA/BDDABB 83%', 'BCBDAA/DBCABD 100%'],
    ]);
    const x = i => `${0.3333333333 + i * 1.1666666667}rem`;
    assert.deepEqual(m.same, [[[x(4)], [x(0), x(4), x(5)]], [[x(0)], []]]);
    assert.equal(m.texts, 0, 'no captions');
});

test('Longevity\'s matrix: C and D are red wherever they are, and no pair is outlined', () => {
    const m = matrixOf('longevity');
    assert.deepEqual(m.fathers, ['male BBBA(D)B', 'male (C)BAAAB']);
    assert.deepEqual(m.lines, [
        ['female B(C)BBAA', 'B(C)BBAA/BBBA(D)B 83%', 'B(C)BBAA/(C)BAAAB 83%'],
        ['female BAB(D)AB', 'BAB(D)AB/BBBA(D)B 83%', 'BAB(D)AB/(C)BAAAB 83%'],
    ]);
    assert.deepEqual(m.same, [[[], []], [[], []]]);
});

test('an outline is as wide as a letter in the stylesheet, and starts after a strand\'s padding', () => {
    const css = readFileSync(new URL('../pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css', import.meta.url), 'utf8').replace(/\r/g, '');
    const rule = selector => css.slice(css.indexOf(`\n${selector} {`)).split('}')[0];
    assert.match(rule('.GeneLensMaster_strand .GeneLensMaster_letter'), /width: 1\.1666666667rem;/);
    assert.match(rule('.GeneLensMaster_same'), /width: 1\.1666666667rem;/);
    assert.match(rule('.GeneLensMaster_strand'), /padding: 0rem 0\.3333333333rem;/);
});

const details = (genes = ['longevity', 'size', 'fertility', 'immunity']) => h('div', { className: 'SelectedParentDetails_root' }, h('banner', null), h('div', { className: 'SelectedParentDetails_content' },
    h('div', { className: 'SelectedParentDetails_genes' }, genes.map(g => h(NeedsBarListItem, { icon: ICON[g], value: 0.5 })), h(ListItem, { icon: 'img/icons/Icon_ColourVariant.svg' }))));
const column = (...inside) => h('div', { className: 'OffspringDisplay_root' }, h('header', null), h('div', { className: 'OffspringDisplay_content' }, ...inside));
const genesBox = (...genes) => h('div', { className: 'OffspringDisplay_genes' }, genes.map(gameRow));
const GRADES = { longevity: 1, size: 7 / 12, fertility: 5 / 6, immunity: 0.5, longevityLowPoint: 1 / 3, longevityHighPoint: 2 / 3 };
const of = (list, isExhibit) => ({ props: { context: ['compareMates', list, 'animal_7_0'], isExhibit }, state: GRADES });

test('a parent\'s details: its strands on each gene row, for the right parent, and not on the coat\'s', () => {
    for (const [list, who] of [['mothers', 'mother'], ['fathers', 'father']]) {
        const d = details();
        assert.equal(addStrands(d, of(list), h, parts), true);
        const rows = all(d, n => n.nodeName === NeedsBarListItem || n.nodeName === ListItem);
        assert.deepEqual(rows.map(r => r.children.map(c => `${c.nodeName === parts.Strands} ${c.attributes.who} ${c.attributes.gene}`)),
            [[], [`true ${who} longevity`], [`true ${who} size`], [`true ${who} fertility`], [`true ${who} immunity`], []]);
    }
    const coat = details();
    addStrands(coat, of('fathers'), h, parts);
    const [text, morphsRow] = all(coat, has('SelectedParentDetails_genes'))[0].children.slice(-2);
    assert.deepEqual([text.attributes.icon, morphsRow.nodeName === parts.Morphs, morphsRow.attributes.who], ['img/icons/Icon_ColourVariant.svg', true, 'father'], 'the morphs go under the coat');
    const two = details(['longevity', 'fertility']);
    assert.equal(addStrands(two, of('mothers'), h, parts), true);
    assert.equal(all(two, n => n.nodeName === parts.Strands).length, 2, 'an exhibit animal\'s two');
});

test('a parent\'s average is the row above Longevity: the badges\' score, in the limits of the game\'s rows', () => {
    const average = (component, genes) => {
        const d = details(genes);
        assert.equal(addStrands(d, component, h, parts), true);
        const [row, next] = d.children[1].children[0].children;
        assert.equal(next.attributes.icon, ICON.longevity);
        const a = row.attributes;
        assert.equal(a.rootClassName, 'GeneLensMaster_average', 'its place in the banner');
        return [a.label, a.icon, a.value, a.valueLabel, a.positiveThreshold, a.negativeThreshold, a.focusable];
    };
    assert.deepEqual(average(of('mothers')), ['<Average Genetics>', 'img/icons/IconGenetics.svg', 0.73, '[PERCENTAGE:Value=(73)]', 2 / 3, 1 / 3, false]);
    assert.deepEqual(average(of('fathers', true), ['longevity', 'fertility']).slice(2, 4), [0.92, '[PERCENTAGE:Value=(92)]'], 'an exhibit animal\'s two genes, whatever the game sends for the others');
    assert.deepEqual(average({ ...of('mothers'), state: {} }).slice(2, 4), [undefined, undefined], 'before the values come');
});

const HEADINGS = [['0', '[AnimalList_Name]'], ['1'], ['3'], ['2'], ['4']].map(([headerId, label]) => ({ rootClassName: 'ParentDisplay_tab', label, headerId }));
const mates = (n = 3, tabData = HEADINGS) => h('div', { className: 'ParentDisplay_root mother' }, h('div', { className: 'ParentDisplay_content' }, h('div', { className: 'ParentDisplay_selectionList' },
    h(Headers, { tabData }), h(ScrollPane, null, Array.from({ length: n }, (_, i) => h(ParentListItem, { context: ['compareMates', 'mothers', `animal_${i}_0`] }))))));
const choosing = (more, isExhibit) => ({ props: { isExhibit }, state: { items: [1, 2, 3], choosingParent: false, selectedParentContext: undefined, sortAscending: true, sortedColumn: '0', ...more } });

test('the list: the average\'s heading after the name\'s, sorted by its own column, and every row in a Mate', () => {
    const d = mates(), before = all(d, n => n.nodeName === ParentListItem);
    assert.equal(addAverages(d, choosing({}, true), h, parts), true);
    const [headers, pane] = d.children[0].children[0].children;
    const [name, average, ...genes] = headers.attributes.tabData;
    assert.deepEqual(name, { ...HEADINGS[0], rootClassName: 'ParentDisplay_tab GeneLensMaster_nameTab' });
    assert.deepEqual([average.icon, average.headerId, average.toggled, average.isUp, average.focusable], ['img/icons/IconGenetics.svg', '5', false, false, true]);
    assert.deepEqual(genes, HEADINGS.slice(1));
    assert.deepEqual(pane.children.map(m => [m.nodeName === parts.Mate, m.attributes.context.join('/'), m.attributes.isExhibit]), [0, 1, 2].map(i => [true, `compareMates/mothers/animal_${i}_0`, true]));
    assert.ok(pane.children.every((m, i) => m.attributes.row === before[i]));
    const heading = state => { const e = mates(); addAverages(e, choosing(state), h, parts); const a = e.children[0].children[0].children[0].attributes.tabData[1]; return [a.toggled, a.isUp]; };
    assert.deepEqual(heading({ sortedColumn: '5' }), [true, true]);
    assert.deepEqual(heading({ sortedColumn: '5', sortAscending: false }), [true, false]);
});

test('the list: nothing to do for a chosen parent or no animals; a list that has changed stays the game\'s', () => {
    const none = () => h('div', { className: 'ParentDisplay_root mother' });
    assert.equal(addAverages(none(), choosing({ selectedParentContext: ['a'] }), h, parts), true, 'a chosen parent');
    assert.equal(addAverages(none(), choosing({ items: [] }), h, parts), true, 'no animals');
    assert.equal(addAverages(none(), choosing({ selectedParentContext: ['a'], choosingParent: true }), h, parts), false, 'a list, but not where it was');
    const odd = mates();
    odd.children[0].children[0].children[1].children.push(h('div', null));
    for (const d of [mates(3, []), mates(0), odd]) {
        const before = JSON.stringify(d);
        assert.equal(addAverages(d, choosing({}), h, parts), false);
        assert.equal(JSON.stringify(d), before);
    }
});

test('a mate: the game\'s row, its average in its color, and an outline for the best and the second best', () => {
    const row = h(ParentListItem, null), context = ['compareMates', 'mothers', 'animal_7_0'];
    const grades = more => Object.fromEntries(Object.entries({ ...GRADES, ...more }).map(([k, v]) => [[...context, k].join('/'), v]));
    const mate = (more, isExhibit) => {
        const v = mount(parts.Mate, { context, isExhibit, row }, grades(more)).draw();
        assert.ok(v.children[0] === row);
        const average = all(v, has('GeneLensMaster_mateAverage'))[0];
        return [all(v, has('GeneLensMaster_best')).map(b => b.attributes.className.split(' ')[1]).join(), average && average.children[1].children[0], average && average.children[0].attributes.modifiers.split(' ').pop(), !!average && has('exhibit')(average)];
    };
    const odds = more => all(mount(parts.Mate, { context, row }, grades(more)).draw(), has('GeneLensMaster_mateMorph')).map(m => m.children[1].children[0]);
    assert.deepEqual([odds({ genelensMorph: 25 }), odds({ genelensMorph: 0 }), odds({})], [['[PERCENTAGE:Value=(25)]'], [], []], 'the odds of a morph, if there are any');
    assert.deepEqual(mate({ genelensRank: 1 }), ['first', '[PERCENTAGE:Value=(73)]', 'positive', false]);
    assert.deepEqual(mate({ genelensRank: 2, longevity: 0.5 }), ['second', '[PERCENTAGE:Value=(60)]', 'warning', false]);
    assert.deepEqual(mate({ genelensRank: 0, longevity: 0, size: 0, fertility: 0.01 }), ['', '[PERCENTAGE:Value=(13)]', 'negative', false], 'the game sends 1% for a fertility of 0');
    assert.deepEqual(mate({ longevity: 1 / 3, size: 1 / 3, fertility: 1 / 3, immunity: 1 / 3, longevityLowPoint: 0.33, longevityHighPoint: 0.66 }), ['', '[PERCENTAGE:Value=(33)]', 'warning', false], 'on the game\'s low point');
    assert.deepEqual(mate({ longevity: 0.66, size: 0.66, fertility: 0.66, immunity: 0.66, longevityLowPoint: 0.33, longevityHighPoint: 0.66 }), ['', '[PERCENTAGE:Value=(66)]', 'positive', false], 'on the game\'s high point');
    assert.deepEqual(mate({}, true), ['', '[PERCENTAGE:Value=(92)]', 'positive', true], 'an exhibit animal\'s two genes');
    assert.deepEqual(mate(Object.fromEntries(Object.keys(GRADES).map(k => [k, undefined]))), ['', undefined, undefined, false], 'before the values come');
});

test('the young\'s column: the gene rows are this mod\'s, the rest stays; before both parents are chosen, nothing', () => {
    const issues = h('noContent', null);
    const c = column(genesBox('longevity', 'fertility'), issues);
    assert.equal(replaceYoung(c, h, parts), true);
    const content = c.children[1];
    assert.equal(content.children[0].nodeName, parts.Young);
    assert.deepEqual(content.children[0].attributes.rows.map(r => r.attributes.icon), [ICON.longevity, ICON.fertility]);
    assert.ok(content.children[1] === issues);
    const empty = h('div', { className: 'OffspringDisplay_root empty' }, h('noContent', null));
    assert.equal(replaceYoung(empty, h, parts), true);
    assert.equal(all(empty, n => n.nodeName === parts.Young).length, 0);
});

test('columns this wasn\'t written for stay the game\'s', () => {
    const cases = [
        [details([]), d => addStrands(d, of('mothers'), h, parts)], [details(), d => addStrands(d, of('uncles'), h, parts)], [h('div', null), d => addStrands(d, of('mothers'), h, parts)],
        [column(h('div', { className: 'other' })), d => replaceYoung(d, h, parts)], [column(genesBox()), d => replaceYoung(d, h, parts)],
    ];
    for (const [d, change] of cases) {
        const before = JSON.stringify(d);
        assert.equal(change(d), false);
        assert.equal(JSON.stringify(d), before);
    }
});

test('the hooks take each column\'s own component, and change it once', () => {
    const reports = [];
    const hooks = createCompare({ h, parts, report: (...a) => reports.push(a) });
    const make = (fields, render) => class { constructor() { Object.assign(this, { props: of('mothers').props, state: GRADES }, fields); this.redraws = 0; } render() { return render(); } enqueueForceUpdate() { this.redraws += 1; } };
    const Parent = make({ _dsCollection: {}, _offspringContext: [] }, details), Young = make({ _offspringContext: [] }, () => column(genesBox('longevity')));
    const List = make({ _collection: null, getTabData: () => HEADINGS, ...choosing({}) }, () => mates());
    const Wrapper = make({}, () => h('div', null));
    const parent = new Parent(), young = new Young(), list = new List(), wrapper = new Wrapper();
    for (const c of [wrapper, list, list]) hooks.list({}, c);
    for (const c of [wrapper, parent, parent]) hooks.parent({}, c);
    for (const c of [wrapper, young, young]) hooks.young({}, c);
    assert.deepEqual([wrapper.redraws, list.redraws, parent.redraws, young.redraws], [0, 1, 1, 1]);
    assert.equal(all(list.render(), n => n.nodeName === parts.Mate).length, 3);
    assert.equal(all(parent.render(), n => n.nodeName === parts.Strands).length, 4);
    assert.equal(all(new Young().render(), n => n.nodeName === parts.Young).length, 1, 'later ones from their first draw');
    assert.deepEqual(reports, []);
});

test('a column that has changed stays the game\'s from then on, says so once, and leaves the other column alone', () => {
    const reports = [];
    const hooks = createCompare({ h, parts, report: (...a) => reports.push(a) });
    const make = render => class { constructor() { this._offspringContext = []; this.props = of('mothers').props; } render() { return render(); } enqueueForceUpdate() {} };
    const Changed = make(() => column(genesBox('longevity'))), Young = make(() => column(genesBox('longevity')));
    const changed = new Changed(), young = new Young();
    hooks.parent({}, changed);
    hooks.young({}, young);
    for (let i = 0; i < 3; i++) assert.deepEqual(changed.render(), column(genesBox('longevity')));
    assert.deepEqual(reports, [['error', 'a parent on Compare Mates stays the game\'s own: it has changed']]);
    assert.equal(all(young.render(), n => n.nodeName === parts.Young).length, 1);
});
