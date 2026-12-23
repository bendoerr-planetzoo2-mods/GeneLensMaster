// Gene Lens Master on the game's Compare Mates screen (a zoo's and Trading & Storage's): each parent's two strands on its
// gene rows, the four possible young of each gene in place of the game's range, and under the rows, while the pointer is on
// a gene, the matrix they come from. No game imports: popups.js passes the game's parts in, so Node tests it.
//
// A young gets one whole strand of each parent, gene by gene, so a gene has four young, all as likely (mutation, about 1%
// a letter, left out). The game sends this screen only grades; genelens.comparemates.lua puts the letters beside them, at
// compareMates/genelens/<mother|father>_<gene>. Without the letters of both parents a row stays the game's.
import { isBadLetter, isBadPair } from './genealogy.js';
import { attributesOf, childrenOf, find, redraw } from './redraw.js';

export const PARENT_ROOT = 'SelectedParentDetails_root';
export const YOUNG_ROOT = 'OffspringDisplay_root';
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
const LETTER = 1.1666666667;    // a letter's width in rem, as .GeneLensMaster_strand's in genelens.css
const PAD = 0.3333333333;       // and the strand's padding

// "ABCDABBBBBBB" -> its two strands, or null
export function strandsOf(text) {
    return /^[A-D]{12}$/.test(String(text)) ? [text.slice(0, 6), text.slice(6)] : null;
}

// a young's gene, 0..1, from the strand of each parent: Longevity and Vitality count the A and B letters of both, Fertility
// and Immunity the places whose two letters differ
export function youngOf(gene, mother, father) {
    if (gene === 'longevity' || gene === 'size') return [...mother, ...father].filter(x => !isBadLetter(gene, x)).length / 12;
    return [...mother].filter((x, i) => !isBadPair(gene, x + father[i])).length / 6;
}

// the game's color of a young's gene, by the limits it uses in this column
export function statusOf(value, colors) {
    return value <= 0.33 ? colors.Negative : value <= 0.66 ? colors.Warning : colors.Positive;
}

// the parts, as components. game: { preact, DataStoreComponent, bindDSPropsToState, ColourModifier, EAnimalGender,
// GenderIndicator, ListItem, StatItem, TooltipContainer, TooltipPosition, percentage_prop_floor }, all the game's own
export function createCompareParts(game) {
    const { preact, DataStoreComponent, bindDSPropsToState, ColourModifier, EAnimalGender, GenderIndicator, ListItem, StatItem, TooltipContainer, TooltipPosition, percentage_prop_floor } = game;
    const h = preact.h;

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

    // one gene's matrix: the father's strands across, the mother's down, the young of each two where they meet, with its bad
    // pairs outlined
    const matrix = (gene, mother, father) => h('div', { className: 'GeneLensMaster_matrix' },
        h('div', { className: 'GeneLensMaster_line' }, h('div', { className: 'GeneLensMaster_mother' }),
            father.map(f => h('div', { className: 'GeneLensMaster_father' }, h(GenderIndicator, { gender: EAnimalGender.Male }), strand(gene, f, 'father')))),
        mother.map(m => h('div', { className: 'GeneLensMaster_line' },
            h('div', { className: 'GeneLensMaster_mother' }, h(GenderIndicator, { gender: EAnimalGender.Female }), strand(gene, m, 'mother')),
            father.map(f => h('div', { className: 'GeneLensMaster_young' },
                h('div', { className: 'GeneLensMaster_pair' }, strand(gene, m, 'mother'), strand(gene, f, 'father'),
                    [...m].map((x, i) => isBadPair(gene, x + f[i]) && h('span', { className: 'GeneLensMaster_same', style: { left: `${PAD + i * LETTER}rem` } }))),
                result(youngOf(gene, m, f)))))));

    // the young's gene rows; props: { context: LETTERS, rows: the game's own rows }
    const Young = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, Object.values(GENES).flatMap(({ gene }) => [`mother_${gene}`, `father_${gene}`]));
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
                if (on) open = { gene, label, mother, father };
                const values = mother.flatMap(m => father.map(f => youngOf(gene, m, f))).sort((a, b) => a - b);
                return h(ListItem, { rootClassName: `GeneLensMaster_results${on ? ' GeneLensMaster_on' : ''}`, modifiers: 'dimFill flex1 hideLabelContainer', icon,
                    rightInternalChildren: values.map(result), userData: gene, onHoverChanged: this.onHover });
            });
            // under all the rows, whichever is pointed at, so the others stay in view
            return h('div', { className: YOUNG_GENES }, rows, open && h(TooltipContainer, { key: open.gene, target: this, position: TooltipPosition.Bottom,
                tooltipHeader: open.label, modifiers: 'noMaxWidth' }, matrix(open.gene, open.mother, open.father)));
        }

        onHover = (hover, gene) => {
            if (hover) this.setState({ on: gene });
            else if (this.state.on === gene) this.setState({ on: null });
        };
    });

    return { Strands, Young };
}

const geneOf = row => (GENES[attributesOf(row).icon] || {}).gene;

// a parent's details with its strands between each gene's name and bar; false when they aren't what this was written for
export function addStrands(details, component, h, { Strands }) {
    const rows = childrenOf(find(details, PARENT_GENES)).filter(geneOf);
    const list = (component.props.context || [])[1];
    if (!rows.length || (list !== 'mothers' && list !== 'fathers')) return false;
    const strands = rows.map(row => h(Strands, { context: LETTERS, who: list === 'mothers' ? 'mother' : 'father', gene: geneOf(row) }));
    rows.forEach((row, i) => { row.children = [...childrenOf(row), strands[i]]; });
    return true;
}

// the young's column with this mod's rows; the column is drawn without genes until both parents are chosen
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

// env: { h, parts (createCompareParts'), report(status, text) }: BEAST's component hooks for the two columns
export function createCompare(env) {
    return {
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
