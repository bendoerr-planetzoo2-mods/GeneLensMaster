// Gene Lens Master's dim control: a small chip, bottom right while Trading shows animals (wire.js), "Gene Lens Master: dim below 60". A click steps
// through DIM_STEPS (Off, 50 ... 90). No game imports (the document is passed in), so Node tests it. A later
// version may move it into the Trading toolbar, as PZ2QoL's market bar has it.
import { DIM_STEPS, nextDim } from './lens.js';

export function dimLabel(n) {
    return `Gene Lens Master: dim ${n > 0 ? `below ${n}` : 'off'}`;
}

// doc: the document; onPick(n): the step clicked to. Returns { el, show(n) }
export function createControl(doc, onPick) {
    const el = doc.createElement('div');
    el.className = 'GeneLensMaster_control';
    el.title = `Fade Trading listings whose gene score is below this, or unknown (${DIM_STEPS.filter(n => n > 0).join(', ')}, off)`;
    let shown = 0;
    const show = n => {
        shown = n;
        el.textContent = dimLabel(n);
    };
    show(0);
    el.addEventListener('click', () => onPick(nextDim(shown)));
    return { el, show };
}
