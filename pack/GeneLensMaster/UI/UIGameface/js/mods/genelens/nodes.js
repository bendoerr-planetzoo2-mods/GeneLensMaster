// What the game's h() makes: { nodeName, attributes, children }
export const childrenOf = v => (v && Array.isArray(v.children) ? v.children : []);
export const attributesOf = v => (v && v.attributes) || {};

export function find(v, className) {
    if (attributesOf(v).className === className) return v;
    for (const k of childrenOf(v)) {
        const hit = find(k, className);
        if (hit) return hit;
    }
    return null;
}
