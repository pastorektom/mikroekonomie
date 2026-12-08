// Zápočtový test má pevnou stavbu 8 úloh za 50 bodů (podle testu z minulého roku, který prošel vyučující na
// přípravné přednášce). Kontrolní výsledky jsou ty, které vyučující spočítal na tabuli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { makeRng } from '../js/rng.js';
import { topics } from '../js/topics/index.js';
import { buildExam } from '../js/exam.js';
import { check, checkParts } from '../js/checker.js';
import { createAnswerInput } from '../js/ui/inputs.js';
import { formatAnswer } from '../js/ui/practice.js';
import {
  posunTest, elasticitaTest, nakladyTest, rozhodnutiTest, uzitekTest, stropTest, monopolTest,
} from '../js/topics/test-zapocet.js';
import { checkOrigins } from './helpers/puvod.js';

const values = (p) => Object.fromEntries(p.answerSpec.value.map((x) => [x.id, x.value]));
const NEW = [posunTest, elasticitaTest, nakladyTest, rozhodnutiTest, uzitekTest, stropTest, monopolTest];

test('elasticita: poptávka Q = 2000 − 2P, 500 kusů → cena 750, výdaje 375 000, elasticita 3', () => {
  assert.deepEqual(values(elasticitaTest.solve({ a: 2000, b: 2, Q: 500 })), { P: 750, TR: 375000, E: 3 });
});

test('tabulka nákladů: AFC(2) = 20, AVC(3) = 30, MC(4) = 20 → X = 150', () => {
  assert.deepEqual(values(nakladyTest.solve({ q1: 2, afc: 20, avc: 30, mc: 20 })), { FC: 40, VC: 90, TC3: 130, X: 150 });
});

test('rozhodnutí firmy: LAC 80, AFC 35, AVC 55, ceny 95, 85, 45', () => {
  const v = values(rozhodnutiTest.solve({ lac: 80, afc: 35, avc: 55, prices: [95, 85, 45] }));
  assert.deepEqual(v, { k0: 'zisk', d0: 'zisk', k1: 'ztrata', d1: 'zisk', k2: 'konec', d2: 'konec' });
});

test('užitek: TU = 80Q − 2Q², cena 4, MU/P ostatních 10 → MU = 80 − 4Q, maximum 20, nákup 10', () => {
  assert.deepEqual(values(uzitekTest.solve({ m: 80, n: 2, P: 4, k: 10 })), { m: 80, s: 4, Qmax: 20, Q: 10 });
});

test('cenový strop: P = 600 − 6Q, P = 100 + 4Q, strop 240 → 50, 300, 60, 35, nedostatek 25', () => {
  assert.deepEqual(values(stropTest.solve({ A: 600, B: 6, C: 100, D: 4, strop: 240 })), { Q: 50, P: 300, QD: 60, QS: 35, rozdil: 25 });
});

test('monopol: TC = 200Q + 1000, P = 600 − 5Q → Q 40, P 400, zisk 7000, CS 4000, elasticita 2', () => {
  assert.deepEqual(values(monopolTest.solve({ A: 600, B: 5, c: 200, F: 1000 })), { Q: 40, P: 400, zisk: 7000, CS: 4000, E: 2 });
});

test('posun křivek: omezení dovozu, zlevnění substitutu, zlevnění suroviny', () => {
  const p = posunTest.solve({ events: ['dovoz', 'substitut-dolu', 'surovina-dolu'] });
  assert.deepEqual(p.answerSpec.value.map((x) => x.value), ['s-vlevo', 'd-vlevo', 's-vpravo']);
});

test('vygenerované úlohy mají rozumná čísla (celá a kladná, strop pod rovnovážnou cenou)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const type of NEW) {
      const p = type.generate(makeRng(seed));
      for (const x of p.answerSpec.value) {
        if (x.options) { assert.ok(x.options.some((o) => o.id === x.value), `${type.id} ${seed}`); continue; }
        assert.ok(Number.isFinite(x.value) && x.value > 0, `${type.id} seed ${seed}: ${x.id} = ${x.value}`);
        if (x.id !== 'E') assert.ok(Number.isInteger(x.value), `${type.id} seed ${seed}: ${x.id} = ${x.value}`);
      }
    }
    const s = stropTest.generate(makeRng(seed));
    assert.ok(s.data.strop < values(s).P);
    const r = rozhodnutiTest.generate(makeRng(seed));
    assert.deepEqual([values(r).k0, values(r).k1, values(r).k2], ['zisk', 'ztrata', 'konec']);
  }
});

test('v postupech nových úloh není žádné číslo odnikud a začínají zadáním', () => {
  for (const type of NEW) {
    for (let seed = 1; seed <= 100; seed++) checkOrigins(type.generate(makeRng(seed)), `${type.id} seed ${seed}`);
    const first = type.generate(makeRng(1)).solution[0];
    assert.match(first.title, /v zadání/i, type.id);
    assert.match(first.text, /hledáme|hledáš/i, type.id);
  }
});

test('zápočet nanečisto: 8 úloh v pořadí a s body jako ve skutečném testu', () => {
  const last = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const ex = buildExam('zapocet', topics, makeRng(seed));
    assert.deepEqual(ex.map((p) => p.points), [6, 4, 5, 4, 5, 6, 6, 14], `seed ${seed}`);
    assert.deepEqual(ex.slice(0, 7).map((p) => p.type), ['posun-test', 'elasticita-test', 'faktor-test', 'naklady-test', 'rozhodnuti-test', 'uzitek-test', 'strop-test']);
    last.add(ex[7].type);
    assert.ok(ex.every((p) => p.part === 'zapocet' && p.topic));
  }
  assert.deepEqual([...last].sort(), ['dominantni-test', 'monopol-test']);
});

test('část s výběrem z nabídky: pole je seznam, vyhodnotí se a správná odpověď se vypíše slovy', () => {
  const p = rozhodnutiTest.solve({ lac: 80, afc: 35, avc: 55, prices: [95, 85, 45] });
  const doc = new JSDOM('<!doctype html>').window.document;
  const input = createAnswerInput(doc, p.answerSpec);
  assert.equal(input.el.querySelectorAll('select').length, 6);
  assert.equal(input.isEmpty(), true);
  input.inputs.forEach((sel, i) => { sel.value = p.answerSpec.value[i].value; });
  assert.equal(input.isEmpty(), false);
  assert.equal(check(p.answerSpec, input.getValue()).ok, true);
  assert.deepEqual(checkParts(p.answerSpec, ['ztrata', '', '', '', '', '']), [false, false, false, false, false, false]);
  assert.match(formatAnswer(p).text, /95[\s\S]*se ziskem/);
  assert.doesNotMatch(formatAnswer(p).text, /NaN/);
});
