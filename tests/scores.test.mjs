// Gene Lens Master's scores against PZ2QoL's: the fixtures of PZ2QoL's tests/scores.test.mjs (fork commit 4b1a3b4)
// for the functions Gene Lens ports, and, when PZ2QOL points at a clone of the fork, the same answers as
// PZ2QoL's own scores.js over a grid of animals.
// Run from the repo root:  node --test "tests/*.test.mjs"
//   PZ2QOL=<fork clone> node --test "tests/*.test.mjs"     (adds the comparison with PZ2QoL's code)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { breederScore, geneScore, isBestValueCandidate, relevantGenes, scoreTier, valueIndex } from '../pack/GeneLensMaster/UI/UIGameface/js/mods/genelens/scores.js';

const animal = (id, over = {}) => Object.assign({
    id, isShoal: false, isExhibit: false, price: 1000, isCC: false,
    genes: { size: 0.5, longevity: 0.5, fertility: 0.5, immunity: 0.5 },
}, over);

test('geneScore averages relevant genes (PZ2QoL fixture)', () => {
    assert.equal(geneScore(animal('a', { genes: { size: 1, longevity: 0.5, fertility: 0.5, immunity: 0 } })), 50);
    assert.equal(geneScore(animal('b', { genes: { size: 0.9, longevity: 0.81, fertility: 0.8, immunity: 0.8 } })), 83);
});

test('geneScore: exhibit uses longevity+fertility, shoal is null, missing is null (PZ2QoL fixture)', () => {
    assert.equal(geneScore(animal('a', { isExhibit: true, genes: { size: 0, longevity: 1, fertility: 0.5, immunity: 0 } })), 75);
    assert.equal(geneScore(animal('b', { isShoal: true })), null);
    assert.equal(geneScore(animal('c', { genes: {} })), null);
    assert.deepEqual(relevantGenes(animal('d', { isExhibit: true })), ['longevity', 'fertility']);
});

test('breederScore weights fertility most (PZ2QoL fixture)', () => {
    assert.equal(breederScore(animal('a', { genes: { size: 0, longevity: 0.5, fertility: 1, immunity: 0.5 } })), 70);
    assert.equal(breederScore(animal('b', { genes: { size: 0, longevity: 1, fertility: 0, immunity: 1 } })), 60);
    assert.equal(breederScore(animal('c', { isShoal: true })), null);
});

test('valueIndex per 1k cash and per 100 CC (PZ2QoL fixture)', () => {
    assert.equal(valueIndex(animal('a', { price: 2000 })), 25);
    assert.equal(valueIndex(animal('b', { price: 200, isCC: true })), 25);
    assert.equal(valueIndex(animal('c', { price: 0 })), null);
    assert.equal(valueIndex(animal('d', { price: undefined })), null);
});

test('isBestValueCandidate: a gene score of 60 or more and a value index (the PZ2QoL rule)', () => {
    assert.equal(isBestValueCandidate(animal('a', { genes: { size: 0.6, longevity: 0.6, fertility: 0.6, immunity: 0.6 } })), true);
    assert.equal(isBestValueCandidate(animal('b', { genes: { size: 0.59, longevity: 0.59, fertility: 0.59, immunity: 0.59 } })), false);
    assert.equal(isBestValueCandidate(animal('c', { price: 0, genes: { size: 1, longevity: 1, fertility: 1, immunity: 1 } })), false);
});

test('scoreTier thresholds (PZ2QoL fixture)', () => {
    assert.equal(scoreTier(null), 'none');
    assert.equal(scoreTier(80), 'great');
    assert.equal(scoreTier(60), 'good');
    assert.equal(scoreTier(40), 'fair');
    assert.equal(scoreTier(39), 'poor');
});

const fork = process.env.PZ2QOL;
const forkScores = fork && join(fork, 'mods', 'PZ2QoL', 'UI', 'UIGameface', 'js', 'mods', 'pz2qol', 'scores.js');
test('the same answers as PZ2QoL\'s scores.js over a grid of animals', { skip: !(forkScores && existsSync(forkScores)) && 'set PZ2QOL to a clone of the fork' }, async () => {
    const q = await import(pathToFileURL(forkScores).href);
    const steps = [undefined, 0, 0.17, 0.33, 0.5, 0.66, 0.83, 1];
    let n = 0;
    for (const isExhibit of [false, true]) {
        for (const isShoal of [false, true]) {
            for (const s of steps) for (const l of steps) for (const f of [undefined, 0, 0.5, 1]) for (const i of [0, 0.66]) {
                for (const [price, isCC] of [[1500, false], [250, true], [0, false]]) {
                    const a = animal('x', { isExhibit, isShoal, price, isCC, genes: { size: s, longevity: l, fertility: f, immunity: i } });
                    assert.equal(geneScore(a), q.geneScore(a));
                    assert.equal(breederScore(a), q.breederScore(a));
                    assert.equal(valueIndex(a), q.valueIndex(a));
                    assert.equal(scoreTier(geneScore(a)), q.scoreTier(q.geneScore(a)));
                    assert.equal(isBestValueCandidate(a), q.isBestValueCandidate(a));
                    n += 1;
                }
            }
        }
    }
    assert.ok(n > 4000);
});
