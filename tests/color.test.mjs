import test from 'node:test';
import assert from 'node:assert/strict';
import { carriedBy, namesOf, oddsOf, onStrand, placesOf, shownBy } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/color.js';

const TEXTS = { '[m4]': 'Golden Morph: Pale orange coat with brown stripes', '[m0]': 'Albino: White coat', '[m1]': 'Erythristic：Golden coat', '[m3]': 'White fur coat with grey mottling' };
const NAMES = ['Albino', 'Erythristic', '', '', '', ''];

test('a morph\'s name is the game\'s text before the colon, or all of it', () => {
    assert.deepEqual(namesOf({ morph0: '[m0]', morph1: '[m1]', morph2: '', morph3: '[m3]', morph4: '[m4]', morph5: null }, s => TEXTS[s]),
        ['Albino', 'Erythristic', '', 'White fur coat with grey mottling', 'Golden', '']);
});

test('a morph that the game only describes has a short name of the mod\'s, whatever its shade', () => {
    const wolf = { morph0: '[Wolf_Grey_Variation_Colourmorph0_Value333]', morph1: '[Wolf_Grey_Variation_Colourmorph1]', morph2: '[wolf_grey_variation_colourmorph2_value666]' };
    assert.deepEqual(namesOf(wolf, s => (s.includes('morph1') ? 'Melanistic: Black fur coat' : 'White fur coat with grey mottling')), ['White', 'Melanistic', 'Red', '', '', '']);
});

test('a morph shows with an A at its place on both strands, the first place first', () => {
    assert.equal(shownBy(NAMES, ['ABBBBB', 'ACCCCC']), 0);
    assert.equal(shownBy(NAMES, ['BABBBB', 'CACCCC']), 1);
    assert.equal(shownBy(NAMES, ['AABBBB', 'AACCCC']), 0, 'two at once');
    assert.equal(shownBy(NAMES, ['ABBBBB', 'BACCCC']), -1, 'one A of each');
    assert.equal(shownBy(NAMES, ['BBABBB', 'BBABBB']), -1, 'a place without a morph for the species');
});

test('it carries what it doesn\'t show', () => {
    assert.deepEqual(carriedBy(NAMES, ['ABBBBB', 'BACCCC']), ['Albino', 'Erythristic']);
    assert.deepEqual(carriedBy(NAMES, ['AABBBB', 'AACCCC']), ['Erythristic'], 'a morph that the shown one hides');
    assert.deepEqual(carriedBy(NAMES, ['BBAAAA', 'BBAAAA']), []);
});

test('a strand\'s morphs, in the order of its letters', () => {
    assert.deepEqual([onStrand(NAMES, 'AABBBB'), onStrand(NAMES, 'BABBBB'), onStrand(NAMES, 'BBAAAA')], [['Albino', 'Erythristic'], ['Erythristic'], []]);
});

test('an animal shows a box for each morph of its species, but where only three fit, with more than three only for those it has', () => {
    assert.deepEqual(placesOf(NAMES, ['BBBBBB', 'BBBBBB'], 3), [0, 1]);
    const zebra = ['Erythristic', 'Amelanistic', 'Part-Melanistic', 'Pseudomelanistic', '', ''];
    assert.deepEqual(placesOf(zebra, ['BABBBB', 'BBBAAB'], 3), [1, 3]);
    assert.deepEqual(placesOf(zebra, ['BBBBBB', 'BBBBBB'], 3), []);
    assert.deepEqual(placesOf(zebra, ['BBBBBB', 'BBBBBB']), [0, 1, 2, 3]);
});

test('a pair\'s odds: each of the four young counts for the morph it shows', () => {
    const odds = (...pair) => oddsOf(NAMES, ...pair).map(o => `${o.name} ${o.chance}`);
    assert.deepEqual(odds(['ADCCCB', 'BADBCD'], ['BBBCDB', 'BACBDC']), ['Erythristic 0.25']);
    assert.deepEqual(odds(['ABBBBB', 'BABBBB'], ['ABBBBB', 'BABBBB']), ['Albino 0.25', 'Erythristic 0.25']);
    assert.deepEqual(odds(['BABBBB', 'AABBBB'], ['BABBBB', 'AABBBB']), ['Erythristic 0.75', 'Albino 0.25'], 'the likeliest first; both at once count for the first place');
    assert.deepEqual(odds(['ABBBBB', 'BBBBBB'], ['BABBBB', 'BBBBBB']), []);
});
