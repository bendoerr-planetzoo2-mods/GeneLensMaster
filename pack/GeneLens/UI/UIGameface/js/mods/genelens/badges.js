// Gene Lens 0.1.0 on BEAST's hub page: a score badge on every Trading and Storage row, through BEAST's
// row helper (BEAST spec 4.7), which keeps it on the row through the game's redraws and calls render()
// only when the row's animal changes.
import { addRowBadge } from '/js/beast/rows.js';
import { report } from '/js/beast/beast.js';
import { buildBadge, readAnimal } from './badge.js';

const ok = addRowBadge({
    mod: 'GeneLens',
    id: 'score',
    screens: ['market', 'storage'],
    order: 10,
    render: row => buildBadge(document, readAnimal(row), row.screen),
});

report('GeneLens', 'info', ok ? 'score badges on Trading and Storage rows' : 'the score badge was not registered');
