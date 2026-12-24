// The dim control: a chip that shows the dim level; a click steps through DIM_STEPS. No game imports, so Node can test it.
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
