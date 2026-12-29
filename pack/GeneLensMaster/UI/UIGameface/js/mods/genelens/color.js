// The color morph gene, sent by genelens.color.lua. It has two strands of 6 letters like the others, but only an A counts, and
// only at a place where the species has a morph. With an A at the same place of both strands the animal shows that place's
// morph. The first five places are whole coats: of several the first one shows. The sixth, Piebald or King, is a layer over
// the coat and shows as well. With one A, or with a morph that another hides, it is a carrier.
export const MORPHS = ['morph0', 'morph1', 'morph2', 'morph3', 'morph4', 'morph5'];
export const COLOR_ICON = 'img/icons/Icon_ColourVariant.svg';
export const COLOR_LABEL = '[Zoopedia_Filter_Colourmorph]';    // the game's "Colormorph"

// The morphs that the game describes but doesn't name, by species and place
const NAMES = {
    beaver_eurasian0: 'Dark', chimpanzee_western3: 'Dark', elephant_indian5: 'Piebald', lion_african3: 'Dark', owl_longeared0: 'Albino', wolf_grey0: 'White', wolf_grey2: 'Red',
};

// The species whose first morph has no such layer: pPiebaldWithAlbino is 0 in the materials of their coats (for the puffer, of
// its usual body; the inflated one has the layer)
const NO_LAYER = ['wildebeest_blue', 'puffer_blackspotted', 'shark_blacktipreef'];
const LAYER = 5;

// [, species, place] of a morph's text key
const idOf = key => /(\w+)_variation_colourmorph(\d)/i.exec(key);

// a species' morphs by place, '' for none. The game's texts are "Albino: White coat": the part before the colon names it, without a
// word at its end that says no more: "King springbok" is King
export function namesOf(state, translate) {
    const names = MORPHS.map(key => {
        if (!state[key]) return '';
        const id = idOf(state[key]);
        return (id && NAMES[(id[1] + id[2]).toLowerCase()]) || String(translate(state[key])).split(/[:：]/)[0].trim().replace(/ (morph|mutation|springbok|wildebeest|cheetah)$/i, '');
    });
    const id = idOf(state[MORPHS[0]]);
    if (id && NO_LAYER.includes(id[1].toLowerCase())) names.noLayer = true;
    return names;
}

export const counts = (names, letter, place) => letter === 'A' && !!names[place];

// the places of the morphs shown with these two strands
export function shownBy(names, [one, other]) {
    const both = names.map((name, i) => i).filter(i => counts(names, one[i], i) && counts(names, other[i], i));
    return both.filter(i => i === both[0] || (i === LAYER && !(names.noLayer && both[0] === 0)));
}

export function carriedBy(names, strands) {
    const shown = shownBy(names, strands);
    return names.filter((name, i) => !shown.includes(i) && strands.some(s => counts(names, s[i], i)));
}

// the morphs on one strand
export const onStrand = (names, strand) => names.filter((name, i) => counts(names, strand[i], i));

// the places to show for an animal: all of its species' morphs, but only those it has a letter of if there are more than max
export function placesOf(names, strands, max = names.length) {
    const places = names.map((name, i) => i).filter(i => names[i]);
    return places.length <= max ? places : places.filter(i => strands.some(s => counts(names, s[i], i)));
}

// a box for each of those places: the morph's name and the animal's pair there
export function createMorphBoxes({ h, StatItem }) {
    const LABEL = 'StatItem_label faded labelColor brown';
    return (names, strands, max) => placesOf(names, strands, max).map(i => {
        const has = strands.some(s => counts(names, s[i], i));
        return h(StatItem, { rootClassName: 'GeneLensMaster_morphBox', modifiers: 'faded labelColor brown' },
            h('div', { className: `${LABEL} GeneLensMaster_morphName${has ? '' : ' GeneLensMaster_idle'}` }, names[i]),
            h('div', { className: `${LABEL} GeneLensMaster_letters` },
                strands.map(s => h('div', { className: `GeneLensMaster_letter ${counts(names, s[i], i) ? 'GeneLensMaster_good' : 'GeneLensMaster_idle'}` }, s[i]))));
    });
}

// the morphs that a pair's four equally likely young show, each with its chance, the likeliest first
export function oddsOf(names, mother, father) {
    const shown = mother.flatMap(m => father.flatMap(f => shownBy(names, [m, f])));
    return names.map((name, i) => ({ name, chance: shown.filter(x => x === i).length / 4 })).filter(o => o.chance > 0).sort((a, b) => b.chance - a.chance);
}
