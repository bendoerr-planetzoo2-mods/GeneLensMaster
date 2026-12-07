// Gene Lens Master's scores. Pure: no game imports, so it runs under Node tests.
// Ported from PZ2QoL scores.js at fork commit 4b1a3b4 (credited in ACKNOWLEDGMENTS.md): the gene score,
// the breeder score, the value index, the tiers and (0.2) the best-value candidate, unchanged, so the badges
// show the same numbers.
//
// An "animal" here is a plain object: { id, isShoal, isExhibit, price, isCC, genes: { size, longevity,
// fertility, immunity } }. Gene values are 0..1 as the game sends them; missing genes are undefined.

function isNum(v) {
    return typeof v === 'number' && isFinite(v);
}

// Which genes count for this animal. The game shows a dash for size and immunity on exhibit animals
// and for every gene on shoals.
export function relevantGenes(a) {
    if (a.isShoal) {
        return [];
    }
    if (a.isExhibit) {
        return ['longevity', 'fertility'];
    }
    return ['size', 'longevity', 'fertility', 'immunity'];
}

// Mean of the relevant genes, 0..100, or null when unknown.
export function geneScore(a) {
    const genes = a.genes || {};
    const values = relevantGenes(a).map(k => genes[k]).filter(isNum);
    if (values.length == 0) {
        return null;
    }
    return Math.round(values.reduce((s, v) => s + v, 0) / values.length * 100);
}

// Weighted for breeding: fertility matters most, then longevity, immunity.
export function breederScore(a) {
    const genes = a.genes || {};
    const weights = a.isExhibit ? { fertility: 0.55, longevity: 0.45 } : { fertility: 0.4, longevity: 0.3, immunity: 0.3 };
    if (a.isShoal) {
        return null;
    }
    let total = 0;
    let weightSum = 0;
    for (const k in weights) {
        if (isNum(genes[k])) {
            total += genes[k] * weights[k];
            weightSum += weights[k];
        }
    }
    return weightSum > 0 ? Math.round(total / weightSum * 100) : null;
}

// Gene score per price unit: per 1,000 cash or per 100 CC. Higher is better.
export function valueIndex(a) {
    const score = geneScore(a);
    if (score == null || !isNum(a.price) || a.price <= 0) {
        return null;
    }
    const units = a.isCC ? a.price / 100 : a.price / 1000;
    return Math.round(score / units * 10) / 10;
}

// The ★ "best value" only goes to animals that are worth having at all.
export const BEST_VALUE_MIN_SCORE = 60;

export function isBestValueCandidate(a) {
    const g = geneScore(a);
    return g != null && g >= BEST_VALUE_MIN_SCORE && valueIndex(a) != null;
}

export function scoreTier(score) {
    if (score == null) {
        return 'none';
    }
    if (score >= 80) {
        return 'great';
    }
    if (score >= 60) {
        return 'good';
    }
    if (score >= 40) {
        return 'fair';
    }
    return 'poor';
}
