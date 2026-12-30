// Runs hooks through BEAST's own hookcore.js. BEAST=<path>, by default ../BEAST beside this repo.
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beast } from './beast.mjs';

const FILE = 'packs/BEAST/UI/UIGameface/js/beast/hookcore.js';
const fallback = join(process.cwd(), '..', 'BEAST');
export const BEAST = beast([FILE], `no BEAST checkout at ${fallback} (set BEAST)`, fallback);

function addClass(node) {
    if (node.attributes && node.attributes.className) node.attributes.className += ' other';
    for (const child of node.children || []) addClass(child);
}

// Before each hook runs one of another mod, which adds a class to every node.
// update(component, root): what the game's preact does after an update of a component whose root element has that class
export async function runHooks(hooks) {
    assert.ok(BEAST.ok, BEAST.why);
    const { createHooks } = await import(pathToFileURL(join(resolve(BEAST.root), ...FILE.split('/'))));
    const options = {}, reports = [];
    const { addComponentHook } = createHooks({ options, report: (...a) => reports.push(a), now: () => 0 });
    for (const hook of hooks) addComponentHook({ ...hook, mod: 'Another', change: addClass });
    for (const hook of hooks) assert.ok(addComponentHook({ mod: 'GeneLensMaster', ...hook }), `${hook.id}: ${reports}`);
    const update = (component, root) => {
        component.base = { classList: { contains: c => c === root } };
        options.afterUpdate(component);
    };
    return { update, reports };
}
