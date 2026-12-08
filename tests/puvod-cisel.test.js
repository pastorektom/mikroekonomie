// Stížnost uživatele: v postupu se objevují čísla odnikud. Každé číslo na tabuli proto musí mít v kroku uvedený
// původ („Odkud jsou čísla“), nebo být výsledkem některého řádku téhož kroku.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { makeRng } from '../js/rng.js';
import { mountStepper } from '../js/ui/stepper.js';
import { dominantniTest, faktorTest } from '../js/topics/test-priklady.js';
import { stepVisual, disposeStepVisual } from '../js/viz/step.js';

const numbers = (tex) => (String(tex)
  .replace(/\\htmlClass\{[^}]*\}/g, '')
  .replace(/\\,/g, '').replace(/\{,\}/g, ',')
  .replace(/\^\{?2\}?/g, '')            // druhá mocnina
  .replace(/_\{[^}]*\}|_\w/g, '')       // dolní indexy
  .match(/\d+(,\d+)?/g) || []);
const result = (tex) => numbers(String(tex).split(/=|\\doteq/).pop()).slice(-1);

function check(p, label) {
  p.solution.forEach((step, i) => {
    const board = step.board || [];
    const known = new Set([...(step.from || []).flatMap(([k]) => numbers(k)), ...board.flatMap((l) => result(l.tex))]);
    for (const l of board) for (const n of numbers(l.tex)) assert.ok(known.has(n), `${label}, krok ${i + 1} „${step.title}“: číslo ${n} se objevilo odnikud (${l.tex})`);
    if (board.length) assert.ok((step.from || []).length, `${label}, krok ${i + 1}: chybí „Odkud jsou čísla“`);
  });
}

test('oligopol z testu: žádné číslo v postupu není odnikud', () => {
  check(dominantniTest.solve({ A: 5000, B: 2.5, a: 3400, b: 2, F: 300000, c: 1000 }), 'ruční');
  for (let seed = 1; seed <= 200; seed++) check(dominantniTest.generate(makeRng(seed)), `seed ${seed}`);
});

test('výrobní faktor z testu: žádné číslo v postupu není odnikud', () => {
  check(faktorTest.solve({ m: 300, n: 0.75, price: 8, w: 400 }), 'ruční');
  for (let seed = 1; seed <= 200; seed++) check(faktorTest.generate(makeRng(seed)), `seed ${seed}`);
});

test('oba postupy začínají tím, co je v zadání a co se hledá', () => {
  for (const p of [dominantniTest.generate(makeRng(1)), faktorTest.generate(makeRng(1))]) {
    assert.match(p.solution[0].title, /v zadání/i);
    assert.match(p.solution[0].text, /hledáme|hledáš/i);
  }
});

test('krok ukáže „Odkud jsou čísla“ a u textFirst je vysvětlení nad tabulí', () => {
  const doc = new JSDOM('<!doctype html><div id="r"></div>').window.document;
  const el = doc.getElementById('r');
  mountStepper(el, [{ title: 'a', text: 'vysvětlení', tex: 'x', textFirst: true, from: [['400', 'ze zadání']] }, { title: 'b', text: 'y', tex: 'x' }]);
  const box = el.querySelector('[data-role="from"]');
  assert.match(box.textContent, /Odkud jsou čísla[\s\S]*400[\s\S]*ze zadání/);
  const order = () => [...el.querySelector('.stepper').children].map((c) => c.className.split(' ')[0]);
  assert.ok(order().indexOf('stepper-body') < order().indexOf('stepper-visual'));
  el.querySelector('[data-role="next"]').click();
  assert.equal(box.hidden, true);
  assert.ok(order().indexOf('stepper-body') > order().indexOf('stepper-visual'));
});

test('u malých kroků je na tabuli jen výpočet toho kroku, jinak se řádky sčítají jako dřív', () => {
  const doc = new JSDOM('<!doctype html><div id="r"></div>').window.document;
  const el = doc.getElementById('r');
  const steps = (small) => [{ board: [{ tex: 'PRVNI' }], textFirst: small }, { board: [{ tex: 'DRUHY' }], textFirst: small }];
  stepVisual(el, steps(true)[1], 1, steps(true));
  assert.match(el.textContent, /DRUHY/);
  assert.doesNotMatch(el.textContent, /PRVNI/);
  disposeStepVisual(el);
  el.textContent = '';
  stepVisual(el, steps(false)[1], 1, steps(false));
  assert.match(el.textContent, /PRVNI/);
});
