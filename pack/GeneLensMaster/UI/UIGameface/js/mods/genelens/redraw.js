// Changes what a game component draws, by wrapping its class's render. BEAST's hook runs at a component's first update: the
// first match is wrapped and redrawn, later ones are changed from their first draw. No game imports, so Node can test it.
const WRAPPED = '__geneLensMaster';

// spec: { sees(component) -> is it the one, change(drawn, component) -> false when it isn't what this was written for (then
// drawn must be as it was), name (for the log), report(status, text) }. Returns BEAST's after(el, component)
export function redraw({ sees, change, name, report }) {
    let off = false;
    const stop = why => {
        off = true;
        report('error', `${name} stays the game's own: ${why}`);
    };
    return (el, component) => {
        if (off || !component || typeof component.render !== 'function' || component.render[WRAPPED] || !sees(component)) return;
        const type = Object.getPrototypeOf(component);
        const original = type.render;
        type.render = function (...args) {
            const drawn = original.apply(this, args);
            if (off) return drawn;
            try {
                if (change(drawn, this) === false) stop('it has changed');
            } catch (e) {
                stop((e && e.message) || e);
            }
            return drawn;
        };
        type.render[WRAPPED] = true;
        // not setState({}): the game's preact skips a redraw whose props and state are the same
        component.enqueueForceUpdate();
    };
}

export const childrenOf = v => (v && Array.isArray(v.children) ? v.children : []);
export const attributesOf = v => (v && v.attributes) || {};

// the node with this class, in what a component drew
export function find(v, className) {
    if (attributesOf(v).className === className) return v;
    for (const k of childrenOf(v)) {
        const hit = find(k, className);
        if (hit) return hit;
    }
    return null;
}
