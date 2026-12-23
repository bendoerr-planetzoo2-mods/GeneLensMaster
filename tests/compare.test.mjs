// Gene Lens Master on the game's Compare Mates screen (compare.js), over nodes in the shape of the game's preact and
// stand-ins for the game's components.
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addStrands, createCompare, createCompareParts, replaceYoung, statusOf, strandsOf, youngOf } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/compare.js';

const h = (nodeName, attributes, ...children) => ({ nodeName, attributes: attributes || undefined, children: children.flat(3).filter(c => c != null && c !== false) });
class Component {
    constructor() { this.state = {}; }
    setState(s) { this.state = { ...this.state, ...s }; }
}
const [ListItem, StatItem, GenderIndicator, TooltipContainer, NeedsBarListItem, GenePotential] = Array.from({ length: 6 }, () => () => null);
const COLORS = { Negative: 'neg', Warning: 'warn', Positive: 'pos' };
const parts = createCompareParts({
    preact: { h, Component }, DataStoreComponent: { decorate: c => c }, ColourModifier: COLORS, EAnimalGender: { Male: 'male', Female: 'female' }, GenderIndicator, ListItem, StatItem,
    TooltipContainer, TooltipPosition: { Bottom: 'bottom' }, percentage_prop_floor: v => `${Math.floor(v * 100)}%`,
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
// a strand as drawn: its letters, the bad ones in brackets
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

// the matrix as text: the father's strands, then a line a strand of the mother's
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

// the game's two columns, as their render draws them
const details = (genes = ['longevity', 'size', 'fertility', 'immunity']) => h('div', { className: 'SelectedParentDetails_root' }, h('banner', null), h('div', { className: 'SelectedParentDetails_content' },
    h('div', { className: 'SelectedParentDetails_genes' }, genes.map(g => h(NeedsBarListItem, { icon: ICON[g], value: 0.5 })), h(ListItem, { icon: 'img/icons/Icon_ColourVariant.svg' }))));
const column = (...inside) => h('div', { className: 'OffspringDisplay_root' }, h('header', null), h('div', { className: 'OffspringDisplay_content' }, ...inside));
const genesBox = (...genes) => h('div', { className: 'OffspringDisplay_genes' }, genes.map(gameRow));
const of = list => ({ props: { context: ['compareMates', list, 'animal_7_0'] } });

test('a parent\'s details: its strands on each gene row, for the right parent, and not on the coat\'s', () => {
    for (const [list, who] of [['mothers', 'mother'], ['fathers', 'father']]) {
        const d = details();
        assert.equal(addStrands(d, of(list), h, parts), true);
        const rows = all(d, n => n.nodeName === NeedsBarListItem || n.nodeName === ListItem);
        assert.deepEqual(rows.map(r => r.children.map(c => `${c.nodeName === parts.Strands} ${c.attributes.who} ${c.attributes.gene}`)),
            [[`true ${who} longevity`], [`true ${who} size`], [`true ${who} fertility`], [`true ${who} immunity`], []]);
    }
    const two = details(['longevity', 'fertility']);
    assert.equal(addStrands(two, of('mothers'), h, parts), true);
    assert.equal(all(two, n => n.nodeName === parts.Strands).length, 2, 'an exhibit animal\'s two');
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
    const make = (fields, render) => class { constructor() { Object.assign(this, fields); this.redraws = 0; this.props = of('mothers').props; } render() { return render(); } enqueueForceUpdate() { this.redraws += 1; } };
    const Parent = make({ _dsCollection: {}, _offspringContext: [] }, details), Young = make({ _offspringContext: [] }, () => column(genesBox('longevity')));
    const Wrapper = make({}, () => h('div', null));
    const parent = new Parent(), young = new Young(), wrapper = new Wrapper();
    for (const c of [wrapper, parent, parent]) hooks.parent({}, c);
    for (const c of [wrapper, young, young]) hooks.young({}, c);
    assert.deepEqual([wrapper.redraws, parent.redraws, young.redraws], [0, 1, 1]);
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
