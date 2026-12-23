// Gene Lens Master's stylesheet writes nothing Gameface doesn't support: no var() fallback, and no variable inside a
// shorthand such as border-color or border (as Trade Center Master's and BEAST's tests; the game writes neither form).
// Chrome draws both, so a preview there doesn't show the mistake.
// Run from the repo root:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../pack/GeneLensMaster/UI/UIGameface/css/mods/genelens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const declarations = css.split(/[;{}]/).map(d => d.trim()).filter(d => d.includes(':'));
const body = selector => (css.match(new RegExp(`(?:^|})\\s*${selector.replace(/\./g, '\\.')} \\{([^}]*)}`)) || [])[1] || '';

test('no var() fallback', () => {
    assert.deepEqual(declarations.filter(d => /var\(\s*--[\w-]+\s*,/.test(d)), []);
});

test('no variable inside a shorthand', () => {
    const shorthand = /^(border|border-color|border-(top|right|bottom|left)|background|font|margin|padding|outline)\s*:/;
    assert.deepEqual(declarations.filter(d => shorthand.test(d) && d.includes('var(')), []);
});

test('what is bad is drawn in the game\'s negative color, which the player can change, never in a fixed one', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
        assert.match(body('.GeneLensMaster_badPair'), new RegExp(`border-${side}-width: [\\d.]+rem;\\s*border-${side}-style: solid;\\s*border-${side}-color: var\\(--negative\\);`), side);
    }
    assert.match(body('.GeneLensMaster_letter.GeneLensMaster_bad'), /(^|\s)color: var\(--negative\);/);
});

test('the best mates are outlined in the game\'s positive color, the second best in its warning color', () => {
    assert.match(body('.GeneLensMaster_best'), /border-width: [\d.]+rem;\s*border-style: solid;/);
    for (const [rank, color] of [['first', 'positive'], ['second', 'warning']]) {
        for (const side of ['top', 'right', 'bottom', 'left']) assert.match(body(`.GeneLensMaster_best.${rank}`), new RegExp(`border-${side}-color: var\\(--${color}\\);`), `${rank} ${side}`);
    }
});
