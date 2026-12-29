// The game sends the letters of all four genes but draws only Fertility's and Immunity's:
// genealogy/genetics/<gene>/genes/gene0..gene5, each "AB", one letter from each strand.
import { COLOR_ICON, COLOR_LABEL, MORPHS, carriedBy, createMorphBoxes, namesOf, shownBy } from './color.js';
import { attributesOf, childrenOf, find, redraw } from './redraw.js';
import { geneScore } from './scores.js';

export const POPUP_ROOT = 'GenealogyPopup_root';
const LEFT = 'GenealogyPopup_left';
const GENES = ['longevity', 'size', 'fertility', 'immunity'];    // "size" is the game's Vitality
const PLACES = ['gene0', 'gene1', 'gene2', 'gene3', 'gene4', 'gene5'];
const NO_FERTILITY = 0.01;    // what the Lua of these screens sends for a fertility of 0

// the two letters of a place, or null: "??" (an animal without known genes) isn't a pair
export function pairOf(text) {
    const m = /([A-D])([A-D])\|\]$/.exec(String(text));
    return m ? m[1] + m[2] : null;
}

// Fertility and Immunity count the places whose two letters differ, so what is bad is a pair: the same letter twice
export function isBadPair(gene, pair) {
    return (gene === 'fertility' || gene === 'immunity') && !!pair && pair[0] === pair[1];
}

// Longevity and Vitality count the A and B letters, wherever they are, so what is bad is a letter: a C or a D
export function isBadLetter(gene, letter) {
    return (gene === 'longevity' || gene === 'size') && (letter === 'C' || letter === 'D');
}

export function overallOf(values, isExhibit = false) {
    const genes = {};
    for (const gene of GENES) genes[gene] = values[gene];
    if (typeof genes.fertility === 'number' && genes.fertility <= NO_FERTILITY) genes.fertility = 0;
    return geneScore({ genes, isExhibit });
}

export function createRows(game) {
    const { preact, DataStoreComponent, bindDSPropsToState, InnerPanel, ListItem, NeedsBarListItem, NeedsBarListItemDS, StatItem, getRewardColourMod, stringLiteral, translate } = game;
    const h = preact.h;

    const Overall = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            for (const gene of GENES) dataHelper.addPropertyListener(context.concat(gene), 'value', value => this.setState({ [gene]: value }));
            bindDSPropsToState(this, context.concat('longevity'), dataHelper, ['positiveThreshold', 'negativeThreshold']);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            const score = overallOf(state);
            return h(NeedsBarListItem, {
                modifiers: 'dimFill noMinWidth', focusable: false, icon: 'IconGenetics', label: stringLiteral('Overall'),
                value: score === null ? undefined : score / 100, valueLabel: score === null ? undefined : `[PERCENTAGE:Value=(${score})]`,
                positiveThreshold: state.positiveThreshold, negativeThreshold: state.negativeThreshold,
            });
        }
    });

    // the game's GeneTag, a pair in its box: with an outline when the pair is bad, or its bad letters marked. The letters
    // are elements of their own only then; the box's text is one label
    const TAG = 'faded labelColor brown';
    const geneTag = (gene, text) => {
        const pair = pairOf(text);
        if (pair && [...pair].some(letter => isBadLetter(gene, letter))) {
            return h(StatItem, { rootClassName: 'GeneTag_root', modifiers: TAG }, h('div', { className: `StatItem_label ${TAG} GeneLensMaster_letters` },
                [...pair].map(letter => h('div', { className: isBadLetter(gene, letter) ? 'GeneLensMaster_letter GeneLensMaster_bad' : 'GeneLensMaster_letter' }, letter))));
        }
        return h(StatItem, { rootClassName: 'GeneTag_root', modifiers: TAG, label: text || '' }, isBadPair(gene, pair) && h('span', { className: 'GeneLensMaster_badPair' }));
    };

    const GeneRow = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context.concat('genes'), dataHelper, PLACES);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            return h('div', { className: 'GeneticIdentity_root' },
                h(NeedsBarListItemDS, { rootClassName: 'GeneticIdentity_needsBar', context: props.context, modifiers: 'dimFill', focusable: false }),
                h('div', { className: 'GeneticIdentity_content' },
                    h('div', { className: 'GeneticIdentity_geneContainer' }, PLACES.map(place => geneTag(props.gene, state[place])))));
        }
    });

    const morphBoxes = createMorphBoxes({ h, StatItem });
    const BOXES = 3;    // in the one row that the screen has room for
    // the color morph gene; props: { context: genealogy/genelens }
    const ColorRow = DataStoreComponent.decorate(class extends preact.Component {
        onContextChanged(context, dataHelper) {
            if (!context) return;
            bindDSPropsToState(this, context, dataHelper, ['color', ...MORPHS]);
            dataHelper.getAllPropertiesNow();
        }

        render(props, state) {
            const names = namesOf(state, translate), letters = /^[A-D]{12}$/.test(state.color) ? state.color : '';
            if (!letters || !names.some(Boolean)) return h('div', { className: 'GeneLensMaster_noColor' });
            const strands = [letters.slice(0, 6), letters.slice(6)], boxes = morphBoxes(names, strands, BOXES);
            return h('div', { className: 'GeneticIdentity_root' },
                h(ListItem, { rootClassName: 'GeneticIdentity_needsBar GeneLensMaster_colorHead', modifiers: 'dimFill', focusable: false, icon: COLOR_ICON, label: COLOR_LABEL,
                    value: shownBy(names, strands).map(i => names[i]).join(', ') || (carriedBy(names, strands).length ? 'Carrier' : 'None'), noTranslateValue: true }),
                boxes.length > 0 && h('div', { className: 'GeneticIdentity_content' }, h('div', { className: 'GeneLensMaster_morphs' }, boxes)));
        }
    });

    // what is left of the Birth Certificate: its Source row, with the medal if the animal has one. The top of the
    // screen already shows the rest
    const SourceRow = props => {
        const tier = getRewardColourMod(props.rewardTier);
        return h(InnerPanel, null, h(ListItem, {
            rootClassName: 'GeneLensMaster_source', modifiers: 'flex01 lightLabel dimFill', focusable: false, label: '[InfoPanel_Animal_SourceHeader]', value: props.source,
            rightInternalChildren: tier ? h('div', { className: `AnimalCertificate_medal GeneLensMaster_medal ${tier}` }) : undefined,
        }));
    };

    return { ColorRow, Overall, GeneRow, SourceRow };
}

const geneOf = v => {
    const context = attributesOf(v).context;
    return Array.isArray(context) ? context[context.length - 1] : undefined;
};

export function rebuild(popup, h, { ColorRow, Overall, GeneRow, SourceRow }) {
    const left = find(popup, LEFT);
    const [, , panel, certificate] = childrenOf(left);
    const kids = childrenOf(panel);
    const [box, line1, fertility, line2, immunity] = kids;
    const drawn = [...childrenOf(box), fertility, immunity].map(geneOf).join();
    const { source, rewardTier } = attributesOf(certificate);
    if (childrenOf(left).length !== 4 || !('source' in attributesOf(certificate)) || kids.length !== 5 || drawn !== GENES.join()) return false;
    const genetics = attributesOf(fertility).context.slice(0, -1);
    const group = (...genes) => h('div', { className: 'GeneLensMaster_genes' }, genes.map(gene => (gene === 'color' ? h(ColorRow, { context: [...genetics.slice(0, -1), 'genelens'] })
        : h(GeneRow, { gene, context: genetics.concat(gene) }))));
    // all of it made before the game's popup is touched, so an error leaves that whole
    const genes = [h(Overall, { context: genetics }), line1, group('longevity', 'size'), line2, group('fertility', 'immunity', 'color')];
    const sourceRow = h(SourceRow, { source, rewardTier });
    panel.children = genes;
    left.children = [...left.children.slice(0, 3), sourceRow];
    return true;
}

// env: { h, rows (createRows'), report(status, text) }. after is BEAST's component hook on the popup's root element. Other
// components share that element (the game's focus wrapper and modal): only the popup has the genes
export function createGenealogy(env) {
    return {
        after: redraw({
            name: 'the Genealogy screen', report: env.report,
            sees: component => !!component._geneticsContext,
            change: popup => rebuild(popup, env.h, env.rows),
        }),
    };
}
