// What the game's h() makes: { nodeName, attributes, children }
export const childrenOf = v => (v && Array.isArray(v.children) ? v.children : []);
export const attributesOf = v => (v && v.attributes) || {};

// one class of several: another mod may have added its own
export const hasClass = (v, name) => String(attributesOf(v).className || '').split(/\s+/).includes(name);

export function find(v, className) {
    if (hasClass(v, className)) return v;
    for (const k of childrenOf(v)) {
        const hit = find(k, className);
        if (hit) return hit;
    }
    return null;
}
