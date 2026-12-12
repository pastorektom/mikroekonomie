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
  posunTest, elasticitaTest, nakladyTest, rozhodnutiTest, uzitekTest, stropTest, monopolTest, vstupyTest,
} from '../js/topics/test-zapocet.js';
import { checkOrigins } from './helpers/puvod.js';

const values = (p) => Object.fromEntries(p.answerSpec.value.map((x) => [x.id, x.value]));
const NEW = [posunTest, elasticitaTest, nakladyTest, rozhodnutiTest, uzitekTest, stropTest, monopolTest];

test('elasticita: poptávka Q = 2000 − 2P, 500 kusů → cena 750, výdaje 375 000, elasticita 3', () => {
  assert.deepEqual(values(elasticitaTest.solve({ a: 2000, b: 2, Q: 500 })), { P: 750, TR: 375000, E: 3 });
});

const TABULKA_Z_TESTU = { given: [['AFC', 2, 20], ['AVC', 3, 30], ['MC', 4, 20]], x: ['TC', 4] };

test('tabulka nákladů: AFC(2) = 20, AVC(3) = 30, MC(4) = 20 → X = TC(4) = 150', () => {
  const p = nakladyTest.solve(TABULKA_Z_TESTU);
  assert.deepEqual(values(p), { X: 150 });
  assert.match(p.solution.map((s) => s.title).join(' | '), /FC/);
});

test('tabulka nákladů: X může být v kterémkoli sloupci a řádku a vždy jde dopočítat ze tří zadaných čísel', () => {
  const columns = new Set(); const rows = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const p = nakladyTest.generate(makeRng(seed));
    const { given, x } = p.data;
    columns.add(x[0]); rows.add(x[1]);
    assert.equal(given.length, 3, `seed ${seed}`);
    assert.ok(!given.some(([c, q]) => c === x[0] && (c === 'FC' || q === x[1])), `seed ${seed}: X je i mezi zadanými`);
    assert.ok(Number.isInteger(values(p).X) && values(p).X > 0, `seed ${seed}: X = ${values(p).X}`);
    assert.ok(given.every(([, , v]) => Number.isInteger(v) && v > 0), `seed ${seed}`);
    assert.match(p.promptTex, /X/);
  }
  assert.ok(columns.size >= 5, `X bylo jen ve sloupcích ${[...columns]}`);
  assert.equal(rows.size, 4);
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
    assert.ok(s.data.minimum ? s.data.minimum > values(s).P : s.data.strop < values(s).P);
    const r = rozhodnutiTest.generate(makeRng(seed));
    assert.equal(values(r).k0, 'zisk');
    assert.notEqual(values(r).k2, 'zisk');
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

// druhý skutečný test A (hlavička 12. 12. 2026)
test('druhý test, úloha 1: vyšší mzdy, noví výrobci a levnější komplement', () => {
  const p = posunTest.solve({ events: ['mzdy', 'producenti', 'komplement-dolu'] });
  assert.deepEqual(values(p), { a: 's-vlevo', b: 's-vpravo', c: 'd-vpravo' });
});

test('druhý test, úloha 4: AFC(2) = 4, AVC(2) = 16, AVC(3) = 14 → MC(3) = 10 přímo z rozdílu VC', () => {
  const p = nakladyTest.solve({ given: [['AFC', 2, 4], ['AVC', 2, 16], ['AVC', 3, 14]], x: ['MC', 3] });
  assert.deepEqual(values(p), { X: 10 });
  assert.equal(p.solution.length, 4, p.solution.map((s) => s.title).join(' | '));
});

test('druhý test, úloha 5: dlouhodobé náklady mohou být i vyšší než krátkodobé', () => {
  const p = rozhodnutiTest.solve({ lac: 62, afc: 21, avc: 28, prices: [33, 51, 65] });
  assert.deepEqual(values(p), { k0: 'ztrata', d0: 'konec', k1: 'zisk', d1: 'konec', k2: 'zisk', d2: 'zisk' });
  const sides = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    const { lac, afc, avc, prices } = rozhodnutiTest.generate(makeRng(seed)).data;
    sides.add(lac > afc + avc);
    assert.equal(new Set(prices).size, 3, `seed ${seed}: ${prices}`);
    assert.ok(prices.some((x) => x >= lac) && prices.some((x) => x < lac), `seed ${seed}: LAC ${lac}, ceny ${prices}`);
  }
  assert.deepEqual([...sides].sort(), [false, true]);
});

// úloha 7: zadání v testu začíná „Q =“; cvičebnice 15 a 16
const graphOf = (p) => p.answerSpec.reference.data;

test('strop ve tvaru Q =: test (150 − 3P, 10 + P, strop 30) a cvičebnice 15', () => {
  const p = stropTest.solve({ form: 'Q', A: 150, B: 3, C: 10, D: 1, strop: 30 });
  assert.deepEqual(values(p), { Q: 45, P: 35, QD: 60, QS: 40, rozdil: 20 });
  assert.match(p.task, /\$Q=150-3P\$.*\$Q=10\+P\$/);
  assert.match(graphOf(p).spans[0].label, /převis poptávky/);
  assert.deepEqual([graphOf(p).spans[0].from, graphOf(p).spans[0].to], [40, 60]);
  assert.deepEqual(values(stropTest.solve({ form: 'Q', A: 1020, B: 6, C: 180, D: 4, strop: 50 })), { Q: 516, P: 84, QD: 720, QS: 380, rozdil: 340 });
});

test('minimální cena (cvičebnice 16): převis nabídky a náklady vlády na výkup', () => {
  const p = stropTest.solve({ A: 400, B: 1, C: 100, D: 0.5, minimum: 250 });
  assert.deepEqual(values(p), { Q: 200, P: 200, QD: 150, QS: 300, rozdil: 150, naklady: 37500 });
  assert.match(p.task, /minimální/);
  assert.match(graphOf(p).spans[0].label, /převis nabídky/);
  assert.deepEqual([graphOf(p).spans[0].from, graphOf(p).spans[0].to], [150, 300]);
  assert.doesNotMatch(p.task + p.solution.map((s) => s.text).join(), /[^\d,]1[QP]/);
});

test('úloha 7 losuje strop i minimální cenu, hlavně ve tvaru Q =, s celými čísly a bez čísel odnikud', () => {
  const seen = {};
  for (let seed = 1; seed <= 400; seed++) {
    const p = stropTest.generate(makeRng(seed));
    const kind = p.data.minimum ? 'minimum' : 'strop';
    const key = `${p.data.form === 'Q' ? 'Q' : 'P'}-${kind}`;
    seen[key] = (seen[key] || 0) + 1;
    const v = values(p);
    assert.ok(Object.values(v).every((x) => Number.isInteger(x) && x > 0), `seed ${seed}: ${JSON.stringify(p.data)} ${JSON.stringify(v)}`);
    assert.ok(kind === 'minimum' ? p.data.minimum > v.P : p.data.strop < v.P, `seed ${seed}`);
    checkOrigins(p, `strop-test seed ${seed}`);
  }
  assert.equal(Object.keys(seen).length, 4, JSON.stringify(seen));
  assert.ok(seen['Q-strop'] + seen['Q-minimum'] > seen['P-strop'] + seen['P-minimum'], JSON.stringify(seen));
});

test('graf úlohy 7: vyšrafovaný trojúhelník a svorka s popiskem přímo na cenové čáře, jako u vyučujícího', () => {
  const cases = [
    [{ form: 'Q', A: 150, B: 3, C: 10, D: 1, strop: 30 }, [[40, 45], [45, 60]], 30, true],
    [{ A: 400, B: 1, C: 100, D: 0.5, minimum: 250 }, [[150, 200], [200, 300]], 250, false],
  ];
  for (const [data, areas, cena, below] of cases) {
    const g = graphOf(stropTest.solve(data));
    assert.deepEqual(g.areas.map((a) => [a.from, a.to]), areas);
    assert.ok(g.areas.every((a) => a.between.includes(String(cena))));
    assert.equal(g.spans[0].y, cena);
    assert.equal(g.spans[0].below, below);
    assert.equal(g.spans[1].y, undefined);
    assert.equal(g.spans[1].label, undefined);
  }
});

test('graf úlohy 7: vylosovaná vládní cena je dost daleko od rovnováhy, aby se čáry neslily', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const p = stropTest.generate(makeRng(seed));
    const g = graphOf(p);
    const v = values(p);
    const cena = p.data.minimum ?? p.data.strop;
    const price = Math.abs(cena - v.P) / g.range[1];
    const qty = v.rozdil / g.domain[1];
    assert.ok(cena / g.range[1] >= 0.2, `seed ${seed}: cena ${cena} leží u vodorovné osy`);
    assert.ok(price >= 0.1 && qty >= 0.18, `seed ${seed}: cena ${price.toFixed(2)}, množství ${qty.toFixed(2)}, ${JSON.stringify(p.data)}`);
  }
});

// příklad z přednášky 10. 12.: dva vstupy a minimalizace nákladů
const VSTUPY = { Q: 100, l: { qty: 20, price: 10, mpp: 8 }, k: { qty: 15, price: 20, mpp: 5 } };

test('dva vstupy: L 20×10 (MPP 8), K 15×20 (MPP 5) → TC 500, pravidlo neplatí, +5 ks, víc práce a méně kapitálu', () => {
  const p = vstupyTest.solve(VSTUPY);
  assert.deepEqual(values(p), { TC: 500, pravidlo: 'ne', TPP: 5, postup: 'vic-l' });
  assert.match(p.solution.map((s) => (s.board || []).map((l) => l.tex).join()).join(), /0\{,\}8.*0\{,\}25/);
});

test('dva vstupy: losuje všechny tři doporučení, čísla vycházejí a v postupu není nic odnikud', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const p = vstupyTest.generate(makeRng(seed));
    const { l, k } = p.data;
    const v = values(p);
    assert.equal(v.TC, l.qty * l.price + k.qty * k.price, `seed ${seed}`);
    assert.equal(v.TPP, k.mpp);
    assert.equal(v.pravidlo, l.mpp * k.price === k.mpp * l.price ? 'ano' : 'ne', `seed ${seed}`);
    for (const x of [l.mpp / l.price, k.mpp / k.price]) assert.ok(Math.abs(x * 100 - Math.round(x * 100)) < 1e-9, `seed ${seed}: ${x}`);
    seen.add(v.postup);
    checkOrigins(p, `vstupy seed ${seed}`);
  }
  assert.deepEqual([...seen].sort(), ['nic', 'vic-k', 'vic-l']);
});

test('vyrábět, nebo skončit: žádná cena se nerovná nákladům (při rovnosti je zisk nulový a odpověď by byla sporná)', () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const { lac, afc, avc, prices } = rozhodnutiTest.generate(makeRng(seed)).data;
    for (const p of prices) {
      assert.ok(![lac, afc + avc, avc].includes(p), `seed ${seed}: cena ${p}, LAC ${lac}, AC ${afc + avc}, AVC ${avc}`);
    }
  }
});

test('posun: vzor k tabuli jsou tři grafy (a, b, c), každý s novým bodem E\'', () => {
  const p = posunTest.generate(makeRng(3));
  const ref = p.answerSpec.reference;
  assert.ok(Array.isArray(ref) && ref.length === 3, 'tři grafy');
  assert.ok(ref.every((v) => v.kind === 'econ'));
});
