// Gene Lens Master's badge: the animal read from a row, and the element. No game imports (the document is passed
// in), so Node tests it. The look is PZ2QoL's score badge at fork commit 4b1a3b4 (credited in
// ACKNOWLEDGMENTS.md), less the strand marks and market picks (they need PZ2QoL's herd data). 0.2: the
// list's "best value" star (lens.js picks the row).
import { breederScore, geneScore, relevantGenes, scoreTier, valueIndex } from './scores.js';

export const GENES = [
    { id: 'size', label: 'Size' },
    { id: 'longevity', label: 'Longevity' },
    { id: 'fertility', label: 'Fertility' },
    { id: 'immunity', label: 'Immunity' },
];

// what readAnimal reads, so BEAST's data layer reads it with the row (BEAST spec 4.7, `fields`)
export const FIELDS = ['id', 'isShoal', 'isExhibit', 'auctionPrice', 'auctionIsConservationCredits',
    ...GENES.map(g => `genetics/${g.id}/value`)];

// a number from the game's row, which may come as display text ("1,250")
function toNumber(v) {
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (typeof v === 'string') {
        const n = parseFloat(v.replace(/[^\d.-]/g, ''));
        return isFinite(n) ? n : undefined;
    }
    return undefined;
}

// the animal from BEAST's row (row.get, row.getAt; BEAST spec 4.7), as PZ2QoL's readAnimal reads it
export function readAnimal(row) {
    // the game sends 0..1 (PZ2QoL, proven; S18). A value outside it isn't a gene value: unknown, so its bar
    // shows off and the scores leave it out. A 0..100 guess per value read a 1% gene as 100% (GeneLens#1 review)
    const gene = id => {
        const v = toNumber(row.getAt(['genetics', id], 'value'));
        return v !== undefined && v >= 0 && v <= 1 ? v : undefined;
    };
    return {
        id: row.get('id'),
        isShoal: !!row.get('isShoal'),
        isExhibit: !!row.get('isExhibit'),
        price: toNumber(row.get('auctionPrice')),
        isCC: !!row.get('auctionIsConservationCredits'),
        genes: { size: gene('size'), longevity: gene('longevity'), fertility: gene('fertility'), immunity: gene('immunity') },
    };
}

function fmt(v) {
    return v == null ? '–' : String(v);
}

function tierOf(score) {
    return `tier_${scoreTier(score)}`;
}

function el(doc, className, text) {
    const e = doc.createElement('div');
    e.className = className;
    if (text != null) e.textContent = String(text);
    return e;
}

// what the badge shows, for tests and for its tooltip
export function badgeData(a, screen) {
    const g = geneScore(a);
    const b = breederScore(a);
    const v = screen === 'market' ? valueIndex(a) : null;
    return { g, b, v, tier: scoreTier(g), relevant: relevantGenes(a) };
}

// the element BEAST's helper keeps on the row: score, four gene bars, B (breeder), V (value, Trading only),
// and a star on the list's best value (isBest; Trading only)
export function buildBadge(doc, a, screen, isBest = false) {
    const d = badgeData(a, screen);
    const tips = [`Gene score ${fmt(d.g)} (average of ${d.relevant.join(', ') || 'no genes'})`, `Breeder score ${fmt(d.b)} (fertility-weighted)`];
    if (d.v != null) tips.push(`Value ${d.v}: gene score per ${a.isCC ? '100 CC' : '1,000 cash'}`);
    if (isBest) tips.push('Best value on this page');
    const badge = el(doc, `GeneLensMaster_badge ${tierOf(d.g)} ${screen}${isBest ? ' best' : ''}`);
    badge.title = tips.join('\n');
    badge.appendChild(el(doc, 'GeneLensMaster_score', fmt(d.g)));
    const bars = el(doc, 'GeneLensMaster_bars');
    for (const gdef of GENES) {
        const v = a.genes ? a.genes[gdef.id] : undefined;
        const on = d.relevant.includes(gdef.id) && typeof v === 'number';
        const bar = el(doc, `GeneLensMaster_bar${on ? '' : ' off'}`);
        const fill = el(doc, `GeneLensMaster_barFill${on ? ` ${tierOf(v * 100)}` : ''}`);
        fill.style.height = `${on ? Math.max(8, Math.round(v * 100)) : 0}%`;
        bar.appendChild(fill);
        bars.appendChild(bar);
    }
    badge.appendChild(bars);
    const stat = (key, value, extra) => {
        const s = el(doc, `GeneLensMaster_stat${extra ? ` ${extra}` : ''}`);
        s.appendChild(el(doc, 'GeneLensMaster_key', key));
        s.appendChild(el(doc, 'GeneLensMaster_val', value));
        return s;
    };
    badge.appendChild(stat('B', fmt(d.b)));
    if (d.v != null) badge.appendChild(stat('V', String(d.v), 'value'));
    if (isBest) badge.appendChild(el(doc, 'GeneLensMaster_star', '★'));
    return badge;
}
