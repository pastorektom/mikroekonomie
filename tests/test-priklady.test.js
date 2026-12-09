import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { makeRng } from '../js/rng.js';
import { check, checkParts } from '../js/checker.js';
import { mountPractice } from '../js/ui/practice.js';
import { buildExam, scoreExam } from '../js/exam.js';
import { topics } from '../js/topics/index.js';
import { dominantniTest, faktorTest } from '../js/topics/test-priklady.js';
import { verify } from './helpers/verify.js';
import { drawEcon } from '../js/viz/econ.js';

const spec = { kind: 'parts', value: [{ id: 'a', label: 'A', value: 10 }, { id: 'b', label: 'B', value: 0.714, tol: 0.02, abs: true }] };

test('parts: správně jen když sedí všechny části; checkParts vrací výsledek po částech', () => {
  assert.equal(check(spec, ['10', '0,71']).ok, true);
  assert.equal(check(spec, ['10', '-0,7']).ok, true);
  assert.equal(check(spec, ['9', '0,7']).ok, false);
  assert.deepEqual(checkParts(spec, ['9', '0,7']), [false, true]);
  assert.deepEqual(checkParts(spec, ['10', '']), [true, false]);
  assert.deepEqual(checkParts(spec, undefined), [false, false]);
  assert.equal(check(spec, ['10', 'abc((']).reason, 'syntax');
  assert.equal(check(spec, '10').reason, 'syntax');
});

const topicWith = (answerSpec) => ({ id: 't', title: 'T', order: 1, theory: [], types: [{ id: 'p', title: 'P', generate: () => ({ id: 'p', topic: 't', type: 'p', seed: 0, task: 'Úloha', answerSpec, solution: [] }) }] });

test('procvičování: části mají popsaná pole, po kontrole se označí správné a chybné a řekne kolik sedí', () => {
  const { window } = new JSDOM('<!doctype html><div id="r"></div>');
  window.HTMLCanvasElement.prototype.getContext = () => null;
  const el = window.document.getElementById('r');
  const calls = [];
  mountPractice(el, topicWith(spec), { record: (a) => { calls.push(a); return Promise.resolve({}); }, navigate: () => {} });
  const inputs = [...el.querySelectorAll('[data-role="answer"] input')];
  assert.equal(inputs.length, 2);
  assert.match(el.querySelector('[data-role="answer"]').textContent, /A[\s\S]*B/);
  inputs[0].value = '10';
  el.querySelector('[data-role="check"]').click();
  assert.match(el.querySelector('[data-role="feedback"]').textContent, /1 z 2/);
  assert.equal(inputs[0].closest('.part-row').dataset.state, 'ok');
  assert.equal(inputs[1].closest('.part-row').dataset.state, 'bad');
  assert.equal(calls[0].correct, false);
  inputs[1].value = '0,7';
  el.querySelector('[data-role="check"]').click();
  assert.match(el.querySelector('[data-role="feedback"]').textContent, /Správně/);
  assert.equal(calls[1].correct, true);
});

test('procvičování: Ukaž výsledek u úlohy po částech vypíše hodnoty po částech a nakreslí vzorový graf', () => {
  const { window } = new JSDOM('<!doctype html><div id="r"></div>');
  window.HTMLCanvasElement.prototype.getContext = () => null;
  const el = window.document.getElementById('r');
  const ref = { kind: 'econ', data: { domain: [0, 10], range: [0, 10], curves: [{ expr: 'x' }] } };
  mountPractice(el, topicWith({ ...spec, reference: ref }), { record: () => Promise.resolve({}), navigate: () => {} });
  el.querySelector('[data-role="reveal"]').click();
  const box = el.querySelector('[data-role="reveal-box"]');
  assert.match(box.textContent, /A: 10/);
  assert.match(box.textContent, /B: 0,714/);
  assert.ok(box.querySelector('.viz-board svg'));
});

test('zkouška: za úlohu po částech se body přidělí poměrně', () => {
  const p = { part: 'zapocet', points: 14, answerSpec: { kind: 'parts', value: [{ id: 'a', label: 'a', value: 1 }, { id: 'b', label: 'b', value: 2 }] } };
  const r = scoreExam('zapocet', [p], [{ value: ['1', '5'] }]);
  assert.equal(r.points, 7);
  assert.equal(r.autoMax, 14);
  assert.equal(r.perProblem[0].ok, false);
  assert.equal(scoreExam('zapocet', [p], [{ value: ['1', '2'] }]).points, 14);
  assert.equal(scoreExam('zapocet', [p], [undefined]).points, 0);
});

test('zápočet nanečisto vždy obsahuje oba příklady z testu: oligopol nebo monopol za 14 b a výrobní faktor za 5 b, součet 50', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const ex = buildExam('zapocet', topics, makeRng(seed));
    const dom = ex.filter((p) => p.type === 'dominantni-test');
    const fak = ex.filter((p) => p.type === 'faktor-test');
    assert.equal(dom.length + ex.filter((p) => p.type === 'monopol-test').length, 1, `seed ${seed}`);
    assert.equal(fak.length, 1, `seed ${seed}`);
    assert.equal(fak[0].points, 5);
    assert.equal(ex.reduce((s, p) => s + p.points, 0), 50);
    assert.ok(ex.every((p) => p.points >= 1));
  }
});

test('zkouška (ústní témata) příklady ze zápočtu neobsahuje', () => {
  const ex = buildExam('zkouska', topics, makeRng(3));
  assert.ok(ex.every((p) => !['dominantni-test', 'faktor-test'].includes(p.type)));
});

test('oba typy jsou v tématech 6 a 7 a stojí na začátku seznamu typů', () => {
  const t6 = topics.find((t) => t.id === 'nedokonala-konkurence');
  const t7 = topics.find((t) => t.id === 'faktory');
  assert.equal(t6.types[0].id, 'dominantni-test');
  assert.equal(t7.types[0].id, 'faktor-test');
});

// Nezávislé výpočty: hrubé hledání maxima zisku a plochy, žádné vzorce z generátoru.
function bruteDominant(d) {
  const { A, B, a, b, F, c } = d;
  let q = 0; let best = -Infinity;
  for (let x = 0; x <= 4000; x++) { const pr = (a - b * x) * x - (F + c * x); if (pr > best) { best = pr; q = x; } }
  const P = a - b * q;
  let QT = 0; let gap = Infinity;
  for (let x = 0; x <= 8000; x += 0.5) { const g = Math.abs(A - B * x - P); if (g < gap) { gap = g; QT = x; } }
  let cs = 0; const n = 2000; for (let i = 0; i < n; i++) { const x = (QT * (i + 0.5)) / n; cs += (A - B * x - P) * (QT / n); }
  const h = 1e-3; const slopeDQ = -1 / ((A - B * (QT + h) - (A - B * (QT - h))) / (2 * h));
  const E = Math.abs(slopeDQ * (P / QT));
  return [q, P, best, QT - q, cs, E];
}

test('oligopol z testu: 300 variant sedí s nezávislým výpočtem a postup má aspoň 5 kroků', () => {
  verify({ id: 'x', types: [dominantniTest] }, { n: 300, minDistinct: { 'dominantni-test': 100 } });
  for (let seed = 1; seed <= 300; seed++) {
    const p = dominantniTest.generate(makeRng(seed));
    const want = bruteDominant(p.data);
    p.answerSpec.value.forEach((part, i) => assert.ok(Math.abs(part.value - want[i]) <= Math.max(0.5, Math.abs(want[i]) * 1e-6) + (i === 5 ? -0.49 : 0), `seed ${seed} část ${part.id}: ${part.value} ≠ ${want[i]}`));
    assert.ok(p.solution.length >= 5);
    assert.ok(want[3] > 0, 'konkurenční lem musí něco vyrábět');
    assert.ok(want[2] > 0, 'zisk dominantní firmy kladný');
  }
});

test('optimum výrobního faktoru z testu: 300 variant sedí s hledáním maxima zisku', () => {
  verify({ id: 'x', types: [faktorTest] }, { n: 300, minDistinct: { 'faktor-test': 100 } });
  for (let seed = 1; seed <= 300; seed++) {
    const p = faktorTest.generate(makeRng(seed));
    const { m, n, price, w } = p.data;
    let L = 0; let best = -Infinity;
    for (let x = 0; x <= 2000; x++) { const pr = price * (m * x - n * x * x) - w * x; if (pr > best + 1e-9) { best = pr; L = x; } }
    const v = Object.fromEntries(p.answerSpec.value.map((o) => [o.id, o.value]));
    assert.equal(v.L, L, `seed ${seed}`);
    assert.ok(Math.abs(v.a - price * m) < 1e-9);
    assert.ok(Math.abs(v.s - price * 2 * n) < 1e-9);
  }
});

test('ručně spočítané zadání: dominantní firma i optimum faktoru dají výsledky z papíru', () => {
  const d = dominantniTest.solve({ A: 5000, B: 2, a: 3400, b: 2, F: 300000, c: 1000 });
  const v = Object.fromEntries(d.answerSpec.value.map((o) => [o.id, o.value]));
  assert.equal(v.q, 600);
  assert.equal(v.P, 2200);
  assert.equal(v.zisk, 420000);
  assert.equal(v.lem, 800);
  assert.equal(v.CS, 1960000);
  assert.ok(Math.abs(v.E - 0.785714) < 1e-5);
  assert.equal(check(d.answerSpec, ['600', '2200', '420000', '800', '1960000', '0,79']).ok, true);
  const f = faktorTest.solve({ m: 300, n: 0.5, price: 10, w: 500 });
  assert.equal(check(f.answerSpec, ['3000', '10', '250']).ok, true);
});

test('procvičování se dá otevřít rovnou na daném typu (odkaz z domovské stránky)', () => {
  const { window } = new JSDOM('<!doctype html><div id="r"></div>');
  window.HTMLCanvasElement.prototype.getContext = () => null;
  const el = window.document.getElementById('r');
  const t = topics.find((x) => x.id === 'faktory');
  const p = mountPractice(el, t, { type: 'faktor-test', record: () => Promise.resolve({}), navigate: () => {} });
  assert.equal(p.problem.type, 'faktor-test');
  assert.equal(el.querySelector('[data-role="type-faktor-test"]').getAttribute('aria-pressed'), 'true');
  const bad = mountPractice(window.document.createElement('div'), t, { type: 'neexistuje', record: () => Promise.resolve({}), navigate: () => {} });
  assert.ok(bad.problem);
});

// Vzorové grafy mají obsahovat totéž, co kreslí vyučující: hodnoty na osách, AC, zisk, CS a lem.
const HAND = { A: 5000, B: 2, a: 3400, b: 2, F: 300000, c: 1000 };
function render(ref) {
  const { window } = new JSDOM('<!doctype html><svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const svg = window.document.querySelector('svg');
  assert.equal(drawEcon(svg, ref.data), true);
  const texts = (sel) => [...svg.querySelectorAll(sel)].map((e) => e.textContent);
  return { svg, ticks: texts('.viz-ticks text'), all: texts('text') };
}

test('graf oligopolu: na osách stojí přesně hodnoty, které se v testu popisují', () => {
  const g = render(dominantniTest.solve(HAND).answerSpec.reference);
  // svislá osa A, a, P, AC, MC; vodorovná q, konec MR, QT, konec d, konec D
  assert.deepEqual([...g.ticks].sort(), ['5000', '3400', '2200', '1500', '1000', '600', '850', '1400', '1700', '2500'].sort());
});

test('graf oligopolu: vyznačený zisk, přebytek spotřebitele, průměrné náklady a konkurenční lem', () => {
  const g = render(dominantniTest.solve(HAND).answerSpec.reference);
  for (const label of ['zisk', 'CS', 'AC', 'lem']) assert.ok(g.all.includes(label), `chybí popisek ${label}`);
  assert.ok(g.svg.querySelector('.viz-span'), 'lem má být vyznačen svorkou nad osou');
});

test('graf optima faktoru: MRP při nule, mzda, optimum L a průsečík MRP s vodorovnou osou', () => {
  const g = render(faktorTest.solve({ m: 300, n: 0.75, price: 8, w: 400 }).answerSpec.reference);
  assert.deepEqual([...g.ticks].sort(), ['2400', '400', '166,67', '200'].sort());
});

test('blízké hodnoty na vodorovné ose se nepřepisují přes sebe', () => {
  const g = render({ data: { domain: [0, 1000], range: [0, 10], curves: [{ expr: '5' }], xTicks: [{ v: 500, label: '500' }, { v: 520, label: '520' }] } });
  const [a, b] = [...g.svg.querySelectorAll('.viz-ticks text')];
  assert.notEqual(a.getAttribute('y'), b.getAttribute('y'));
});

test('postup oligopolu i faktoru vypíše, co v grafu nesmí chybět', () => {
  const last = (p) => p.solution[p.solution.length - 1].text;
  assert.match(last(dominantniTest.solve(HAND)), /AC[\s\S]*lem[\s\S]*CS/);
  assert.match(last(faktorTest.solve({ m: 300, n: 0.5, price: 10, w: 500 })), /300[\s\S]*MFC/);
});

test('popisek křivky se dá umístit vpravo od zvoleného místa na ní (labelAt)', () => {
  const g = render({ data: { domain: [0, 10], range: [0, 10], curves: [{ expr: '10 - x', label: 'D', labelAt: 2 }] } });
  const label = [...g.svg.querySelectorAll('text.viz-label')].find((e) => e.textContent === 'D');
  assert.equal(label.getAttribute('text-anchor'), 'start');
  // x = 2 z rozsahu 0–10 leží v první čtvrtině grafu (šířka viewBoxu 420)
  assert.ok(Number(label.getAttribute('x')) > 100 && Number(label.getAttribute('x')) < 140, label.getAttribute('x'));
});

test('faktor z testu: optimum leží aspoň o čtvrtinu před koncem čáry MRP, ať se popisky v grafu nepřekrývají', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const { data } = faktorTest.generate(makeRng(seed));
    const mrp0 = data.price * data.m;
    assert.ok(data.w >= 0.25 * mrp0, `seed ${seed}: mzda ${data.w}, začátek MRP ${mrp0}`);
  }
});
