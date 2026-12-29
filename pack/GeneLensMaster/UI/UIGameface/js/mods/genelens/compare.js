// For each gene, a young gets one whole strand from each parent: four equally likely young. Mutation, about 1% a letter, is
// left out. The letters, ranks and sort come from genelens.comparemates.lua. A gene keeps the game's row if a parent's
// letters are unknown. Then the color morph gene isn't shown, since the game has no row for it.
import { COLOR_ICON, COLOR_LABEL, MORPHS, carriedBy, counts, createMorphBoxes, namesOf, oddsOf, onStrand, shownBy } from './color.js';
import { isBadLetter, isBadPair, overallOf } from './genealogy.js';
import { attributesOf, childrenOf, find, redraw } from './redraw.js';

export const PARENT_ROOT = 'SelectedParentDetails_root';
export const YOUNG_ROOT = 'OffspringDisplay_root';
export const LIST_ROOT = 'ParentDisplay_root';
const LETTERS = ['compareMates', 'genelens'];
const PARENT_GENES = 'SelectedParentDetails_genes';
const YOUNG_GENES = 'OffspringDisplay_genes';
// a gene by its icon, which both of the game's columns give their rows; "size" is the game's Vitality
const GENES = {
    'img/icons/IconLongevity.svg': { gene: 'longevity', label: '[AnimalExchange_StatLongevity]' },
    'img/icons/IconSize.svg': { gene: 'size', label: '[AnimalExchange_StatSize]' },
    'img/icons/IconFertility.svg': { gene: 'fertility', label: '[AnimalExchange_StatFertility]' },
    'img/icons/IconImmunity.svg': { gene: 'immunity', label: '[AnimalExchange_StatImmunity]' },
};
const AVERAGE_ICON = 'img/icons/IconGenetics.svg';
const AVERAGE_COLUMN = '5';     // the game's columns are 0 to 4; genelens.comparemates.lua sorts by this one
const BEST = { 1: 'first', 2: 'second' };
const LETTER = 1.1666666667;    // a letter's width in rem, as .GeneLensMaster_strand's in genelens.css
const PAD = 0.3333333333;       // and the strand's padding

export function strandsOf(text) {
    return /^[A-D]{12}$/.test(String(text)) ? [text.slice(0, 6), text.slice(6)] : null;
}

// a young's gene, 0..1, from the strand of each parent: Longevity and Vitality count the A and B letters of both, Fertility
// and Immunity the places whose two letters differ
export function youngOf(gene, mother, father) {
    if (gene === 'longevity' || gene === 'size') return [...mother, ...father].filter(x => !isBadLetter(gene, x)).length / 12;
    return [...mother].filter((x, i) => !isBadPair(gene, x + father[i])).length / 6;
}

// the game's limits for this column (OffspringDisplay)
export function statusOf(value, colors) {
    return value <= 0.33 ? colors.Negative : value <= 0.66 ? colors.Warning : colors.Positive;
}

export function createCompareParts(game) {
    const { preact, DataStoreComponent, bindDSPropsToState, ColourModifier, EAnimalGender, GenderIndicator, IconBadge, ListItem, NeedsBarListItem, StatItem, TooltipContainer, TooltipPosition,
        percentage_prop_floor, stringLiteral, translate } = game;
    const h = preact.h;
    const percent = score => `[PERCENTAGE:Value=(${score})]`;

    const averageRow = (values, isExhibit) => {
        const score = overallOf(values, isExhibit);
        return h(NeedsBarListItem, {
            rootClassName: 'GeneLensMaster_average', focusable: false, icon: AVERAGE_ICON, label: stringLiteral('Average Genetics'),
            value: score === null ? undefined : score / 100, valueLabel: score === null ? undefined : percent(score),
            positiveThreshold: values.longevityHighPoint, negativeThreshold: values.longevityLowPoint,
        });
    };

    // an animal in the list to choose from: the game's row, and over it the average, left of the row's genes and as the row
    // draws those, and the outline of the best mates; props: { context: the animal's, isExhibit, row: the game's }
    const Mate = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, [...Object.values(GENES).map(({ gene }) => gene), 'longevityLowPoint', 'longevityHighPoint', 'genelensRank', 'genelensMorph']);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            const score = overallOf(state, props.isExhibit);
            const best = BEST[state.genelensRank];
            const color = score / 100 < state.longevityLowPoint ? 'negative' : score / 100 >= state.longevityHighPoint ? 'positive' : 'warning';
            return h('div', { className: 'GeneLensMaster_mate' },
                props.row,
                best && h('div', { className: `GeneLensMaster_best ${best}` }),
                state.genelensMorph > 0 && h('div', { className: 'GeneLensMaster_mateMorph' }, h(IconBadge, { modifiers: 'tiny trafficLightIconBackground positive', src: COLOR_ICON }),
                    h('div', { className: 'GeneLensMaster_mateMorphChance' }, translate(percent(state.genelensMorph)))),
                score !== null && h('div', { className: `ParentListItem_gene GeneLensMaster_mateAverage${props.isExhibit ? ' exhibit' : ''}` },
                    h(IconBadge, { modifiers: `tiny trafficLightIconBackground ${color}`, src: AVERAGE_ICON }),
                    h('div', { className: 'ParentListItem_genePercentage' }, translate(percent(score)))));
        }
    });

    // six letters; other: the animal's other strand, whose same letters make a bad pair of Fertility or Immunity
    const strand = (gene, letters, who, other = '') => h('div', { className: `GeneLensMaster_strand ${who}` }, [...letters].map((x, i) => {
        const bad = isBadLetter(gene, x) || isBadPair(gene, x + (other[i] || ''));
        return h('div', { className: bad ? 'GeneLensMaster_letter GeneLensMaster_bad' : 'GeneLensMaster_letter' }, x);
    }));
    const result = value => h(StatItem, { rootClassName: 'GeneLensMaster_result', label: percentage_prop_floor(value), status: statusOf(value, ColourModifier) });

    // a parent's two strands of one gene, on its row; props: { context: LETTERS, who, gene }
    const Strands = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, [`${this.props.who}_${this.props.gene}`]);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            const strands = strandsOf(state[`${props.who}_${props.gene}`]);
            if (!strands) return h('div', null);
            return h('div', { className: 'GeneLensMaster_strands' }, strands.map((s, i) => strand(props.gene, s, '', strands[1 - i])));
        }
    });

    const colorStrand = (names, letters, who) => h('div', { className: `GeneLensMaster_strand ${who}` },
        [...letters].map((x, i) => h('div', { className: `GeneLensMaster_letter ${counts(names, x, i) ? 'GeneLensMaster_good' : 'GeneLensMaster_idle'}` }, x)));
    const chance = value => h(StatItem, value > 0 ? { rootClassName: 'GeneLensMaster_result', label: percentage_prop_floor(value), status: ColourModifier.Positive }
        : { rootClassName: 'GeneLensMaster_result', label: percentage_prop_floor(value), modifiers: 'faded labelColor brown' });
    const colorResult = (names, strands) => {
        const shown = shownBy(names, strands), carried = carriedBy(names, strands);
        return h('div', { className: 'GeneLensMaster_morph' }, shown.map(i => h(StatItem, { label: stringLiteral(names[i]), status: ColourModifier.Positive })),
            (carried.length > 0 || !shown.length) && h('div', { className: 'GeneLensMaster_carried' }, carried.length ? `Carrier: ${carried.join(', ')}` : 'None'));
    };
    // a parent's strand, and under it the morphs it passes on
    const namedStrand = (names, letters, who) => h('div', { className: 'GeneLensMaster_named' }, colorStrand(names, letters, who),
        h('div', { className: 'GeneLensMaster_carried' }, onStrand(names, letters).join(', ') || '–'));

    const morphBoxes = createMorphBoxes({ h, StatItem });
    // props: { context: LETTERS, who }: a parent's pair for each morph of its species, under its coat
    const Morphs = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, [`${this.props.who}_color`, ...MORPHS]);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            const strands = strandsOf(state[`${props.who}_color`]);
            const boxes = strands ? morphBoxes(namesOf(state, translate), strands) : [];
            return h('div', { className: boxes.length ? 'GeneLensMaster_morphs' : 'GeneLensMaster_noColor' }, boxes);
        }
    });

    // draw(letters, who): a strand; young(m, f): what a young's box holds under its strands
    const table = (mother, father, draw, young) => h('div', { className: 'GeneLensMaster_matrix' },
        h('div', { className: 'GeneLensMaster_line' }, h('div', { className: 'GeneLensMaster_mother' }),
            father.map(f => h('div', { className: 'GeneLensMaster_father' }, h(GenderIndicator, { gender: EAnimalGender.Male }), draw(f, 'father')))),
        mother.map(m => h('div', { className: 'GeneLensMaster_line' },
            h('div', { className: 'GeneLensMaster_mother' }, h(GenderIndicator, { gender: EAnimalGender.Female }), draw(m, 'mother')),
            father.map(f => h('div', { className: 'GeneLensMaster_young' }, young(m, f))))));
    const matrix = (gene, mother, father) => table(mother, father, (s, who) => strand(gene, s, who), (m, f) => [
        h('div', { className: 'GeneLensMaster_pair' }, strand(gene, m, 'mother'), strand(gene, f, 'father'),
            [...m].map((x, i) => isBadPair(gene, x + f[i]) && h('span', { className: 'GeneLensMaster_same', style: { left: `${PAD + i * LETTER}rem` } }))),
        result(youngOf(gene, m, f))]);
    const colorMatrix = (names, mother, father) => h('div', { className: 'GeneLensMaster_colorMatrix' }, table(mother, father, (s, who) => namedStrand(names, s, who), (m, f) => [
        h('div', { className: 'GeneLensMaster_pair' }, colorStrand(names, m, 'mother'), colorStrand(names, f, 'father')),
        colorResult(names, [m, f])]));

    // the young's gene rows; props: { context: LETTERS, rows: the game's own rows }
    const Young = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, [...Object.values(GENES).flatMap(({ gene }) => [`mother_${gene}`, `father_${gene}`]), 'mother_color', 'father_color', ...MORPHS]);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            let open = null;
            const rows = props.rows.map(row => {
                const { icon } = attributesOf(row);
                const { gene, label } = GENES[icon] || {};
                const mother = strandsOf(state[`mother_${gene}`]), father = strandsOf(state[`father_${gene}`]);
                if (!mother || !father) return row;
                const on = state.on === gene;
                if (on) open = { gene, label, grid: matrix(gene, mother, father) };
                const values = mother.flatMap(m => father.map(f => youngOf(gene, m, f))).sort((a, b) => a - b);
                return h(ListItem, { rootClassName: `GeneLensMaster_results${on ? ' GeneLensMaster_on' : ''}`, modifiers: 'dimFill flex1 hideLabelContainer', icon,
                    rightInternalChildren: values.map(result), userData: gene, onHoverChanged: this.onHover });
            });
            const names = namesOf(state, translate), mother = strandsOf(state.mother_color), father = strandsOf(state.father_color);
            if (mother && father && names.some(Boolean)) {
                const on = state.on === 'color';
                if (on) open = { gene: 'color', label: COLOR_LABEL, grid: colorMatrix(names, mother, father) };
                const odds = oddsOf(names, mother, father);
                for (const { name, chance: value } of odds.length ? odds : [{ chance: 0 }]) {
                    rows.push(h(ListItem, { rootClassName: `GeneLensMaster_colorRow${on ? ' GeneLensMaster_on' : ''}`, modifiers: 'dimFill flex1', icon: COLOR_ICON,
                        label: name ? stringLiteral(name) : COLOR_LABEL, rightInternalChildren: chance(value), userData: 'color', onHoverChanged: this.onHover }));
                }
            }
            // under all the rows, whichever is pointed at, so the others stay in view
            return h('div', { className: YOUNG_GENES }, rows, open && h(TooltipContainer, { key: open.gene, target: this, position: TooltipPosition.Bottom,
                tooltipHeader: open.label, modifiers: 'noMaxWidth' }, open.grid));
        }

        onHover = (hover, gene) => {
            if (hover) this.setState({ on: gene });
            else if (this.state.on === gene) this.setState({ on: null });
        };
    });

    return { Mate, Morphs, Strands, Young, averageRow };
}

const geneOf = row => (GENES[attributesOf(row).icon] || {}).gene;

// true without a list too: a chosen parent's details and an empty list have none
export function addAverages(display, component, h, { Mate }) {
    const list = find(display, 'ParentDisplay_selectionList');
    const { choosingParent, items, selectedParentContext, sortAscending, sortedColumn } = component.state;
    if (!list) return !(items && items.length && (choosingParent || !selectedParentContext));
    const { isExhibit } = component.props;
    const [headers, pane] = childrenOf(list);
    const [name, ...genes] = attributesOf(headers).tabData || [];
    const rows = childrenOf(pane);
    if (!genes.length || !rows.length || !rows.every(row => Array.isArray(attributesOf(row).context))) return false;
    const toggled = sortedColumn === AVERAGE_COLUMN;
    const average = { rootClassName: 'ParentDisplay_tab GeneLensMaster_averageTab', focusable: true, icon: AVERAGE_ICON, toggled, isUp: sortAscending && toggled, headerId: AVERAGE_COLUMN };
    const mates = rows.map(row => h(Mate, { context: attributesOf(row).context, isExhibit, row }));
    headers.attributes.tabData = [{ ...name, rootClassName: `${name.rootClassName} GeneLensMaster_nameTab` }, average, ...genes];
    pane.children = mates;
    return true;
}

export function addStrands(details, component, h, { Morphs, Strands, averageRow }) {
    const box = find(details, PARENT_GENES);
    const rows = childrenOf(box).filter(geneOf);
    const list = (component.props.context || [])[1];
    if (!rows.length || (list !== 'mothers' && list !== 'fathers')) return false;
    const who = list === 'mothers' ? 'mother' : 'father';
    const strands = rows.map(row => h(Strands, { context: LETTERS, who, gene: geneOf(row) }));
    const average = averageRow(component.state, component.props.isExhibit);
    rows.forEach((row, i) => { row.children = [...childrenOf(row), strands[i]]; });
    box.children = [average, ...childrenOf(box), h(Morphs, { context: LETTERS, who })];
    return true;
}

// true without genes too: the game draws the column so until both parents are chosen
export function replaceYoung(column, h, { Young }) {
    const box = find(column, YOUNG_GENES);
    if (!box) return !childrenOf(column).some(c => attributesOf(c).className === 'OffspringDisplay_content');
    const rows = childrenOf(box).filter(geneOf);
    if (!rows.length) return false;
    const young = h(Young, { context: LETTERS, rows });
    const content = find(column, 'OffspringDisplay_content');
    content.children = content.children.map(c => (c === box ? young : c));
    return true;
}

// env: { h, parts (createCompareParts'), report(status, text) }: BEAST's component hooks for the lists and the columns
export function createCompare(env) {
    return {
        list: redraw({
            name: 'the list of mates on Compare Mates', report: env.report,
            sees: component => typeof component.getTabData === 'function' && '_collection' in component,
            change: (drawn, component) => addAverages(drawn, component, env.h, env.parts),
        }),
        parent: redraw({
            name: 'a parent on Compare Mates', report: env.report,
            sees: component => !!component._offspringContext,
            change: (drawn, component) => addStrands(drawn, component, env.h, env.parts),
        }),
        young: redraw({
            name: 'the young on Compare Mates', report: env.report,
            sees: component => !!component._offspringContext,
            change: drawn => replaceYoung(drawn, env.h, env.parts),
        }),
    };
}
