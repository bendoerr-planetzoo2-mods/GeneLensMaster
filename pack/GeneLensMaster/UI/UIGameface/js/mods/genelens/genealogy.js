// Gene Lens Master on the game's Genealogy screen (the zoo page): an Overall row above Longevity, gene letters for
// Longevity and Vitality like the game's own for Fertility and Immunity, what is bad marked in the game's negative
// color, and no line between Fertility and Immunity. The Birth Certificate makes the room: of what it says, only the
// source and the medal aren't at the top of the screen already, and they stay as one row. No game imports: park.js
// passes the game's parts in, so Node tests it.
//
// The game's Lua sends the letters of all four genes (genealogy/genetics/<gene>/genes/gene0..gene5, "AB": the letter
// of each strand); its screen draws them for two. The game's popup is drawn as the game does it, then the children of
// its genes panel are put together again from the game's own parts:
//   Overall | line | Longevity, Vitality | line | Fertility, Immunity
// A popup whose left column isn't the one this was written for stays as the game drew it, and so do the popups after it
// until the zoo is loaded again: a game update has changed the screen.
import { geneScore } from './scores.js';

export const POPUP_ROOT = 'GenealogyPopup_root';
const LEFT = 'GenealogyPopup_left';
const WRAPPED = '__geneLensMaster';
const GENES = ['longevity', 'size', 'fertility', 'immunity'];    // "size" is the game's Vitality
const PLACES = ['gene0', 'gene1', 'gene2', 'gene3', 'gene4', 'gene5'];
const NO_FERTILITY = 0.01;    // what this screen's Lua sends for a fertility of 0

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

// the badges' gene score (0..100) of the values this screen has, or null before they come
export function overallOf(values) {
    const genes = {};
    for (const gene of GENES) genes[gene] = values[gene];
    if (typeof genes.fertility === 'number' && genes.fertility <= NO_FERTILITY) genes.fertility = 0;
    return geneScore({ genes });
}

// the rows, as components. game: { preact, DataStoreComponent, bindDSPropsToState, InnerPanel, ListItem,
// NeedsBarListItem, NeedsBarListItemDS, StatItem, getRewardColourMod, stringLiteral }, all the game's own
export function createRows(game) {
    const { preact, DataStoreComponent, bindDSPropsToState, InnerPanel, ListItem, NeedsBarListItem, NeedsBarListItemDS, StatItem, getRewardColourMod, stringLiteral } = game;
    const h = preact.h;

    // the game's bar row; props.context: genealogy/genetics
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

    // the game's GeneticIdentity (its bar row and six letter pairs), with what is bad marked; props.context:
    // genealogy/genetics/<props.gene>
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

    // what is left of the Birth Certificate: its Source row, with the medal if the animal has one
    const SourceRow = props => {
        const tier = getRewardColourMod(props.rewardTier);
        return h(InnerPanel, null, h(ListItem, {
            rootClassName: 'GeneLensMaster_source', modifiers: 'flex01 lightLabel dimFill', focusable: false, label: '[InfoPanel_Animal_SourceHeader]', value: props.source,
            rightInternalChildren: tier ? h('div', { className: `AnimalCertificate_medal GeneLensMaster_medal ${tier}` }) : undefined,
        }));
    };

    return { Overall, GeneRow, SourceRow };
}

const childrenOf = v => (v && Array.isArray(v.children) ? v.children : []);
const attributesOf = v => (v && v.attributes) || {};
const geneOf = v => {
    const context = attributesOf(v).context;
    return Array.isArray(context) ? context[context.length - 1] : undefined;
};

// the node with this class, in the game's drawing of the popup
function find(v, className) {
    if (attributesOf(v).className === className) return v;
    for (const k of childrenOf(v)) {
        const hit = find(k, className);
        if (hit) return hit;
    }
    return null;
}

// the game's popup with its left column put together again; false when it isn't the one this was written for
export function rebuild(popup, h, { Overall, GeneRow, SourceRow }) {
    const left = find(popup, LEFT);
    const [, , panel, certificate] = childrenOf(left);
    const kids = childrenOf(panel);
    const [box, line1, fertility, line2, immunity] = kids;
    const drawn = [...childrenOf(box), fertility, immunity].map(geneOf).join();
    const { source, rewardTier } = attributesOf(certificate);
    if (childrenOf(left).length !== 4 || !('source' in attributesOf(certificate)) || kids.length !== 5 || drawn !== GENES.join()) return false;
    const genetics = attributesOf(fertility).context.slice(0, -1);
    const group = (...genes) => h('div', { className: 'GeneLensMaster_genes' }, genes.map(gene => h(GeneRow, { gene, context: genetics.concat(gene) })));
    // all of it made before the game's popup is touched, so an error leaves that whole
    const genes = [h(Overall, { context: genetics }), line1, group('longevity', 'size'), line2, group('fertility', 'immunity')];
    const sourceRow = h(SourceRow, { source, rewardTier });
    panel.children = genes;
    left.children = [...left.children.slice(0, 3), sourceRow];
    return true;
}

// env: { h, rows (createRows'), report(status, text) }. after is BEAST's component hook on the popup's root element: the
// first time it sees the popup, the popup's render is wrapped, on its class, so later popups open with the change
export function createGenealogy(env) {
    let off = false;
    const stop = why => {
        off = true;
        env.report('error', `the Genealogy screen stays the game's own: ${why}`);
    };
    return {
        after(el, component) {
            // other components share that root element (the game's focus wrapper and modal): only the popup has the genes
            if (off || !component || !component._geneticsContext || component.render[WRAPPED]) return;
            const type = Object.getPrototypeOf(component);
            const original = type.render;
            type.render = function (...args) {
                const popup = original.apply(this, args);
                if (off) return popup;
                try {
                    if (!rebuild(popup, env.h, env.rows)) stop('its left column has changed');
                } catch (e) {
                    stop((e && e.message) || e);
                }
                return popup;
            };
            type.render[WRAPPED] = true;
            // not setState({}): the game's preact skips a redraw whose props and state are the same
            component.enqueueForceUpdate();
        },
    };
}
