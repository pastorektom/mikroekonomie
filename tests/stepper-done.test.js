import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountStepper } from '../js/ui/stepper.js';
import { line, result } from '../js/topics/lib.js';


const STEPS = [
  { title: 'Zadání', text: 'a', textFirst: true, board: [line('P=80')] },
  { title: 'Cena', text: 'b', textFirst: true, board: [line('80-50=30'), result('P=84')] },
  { title: 'Poptávka', text: 'c', textFirst: true, board: [result('Q_D=720')] },
  { title: 'Graf', text: 'd' },
];

function mount() {
  const doc = new JSDOM('<!doctype html><div id="x"></div>').window.document;
  const el = doc.getElementById('x');
  const api = mountStepper(el, STEPS);
  const box = () => el.querySelector('[data-role="done"]');
  return { api, box };
}

test('pod tabulí jsou výsledky z předchozích kroků s názvem kroku, bez mezivýpočtů a bez aktuálního kroku', () => {
  const { api, box } = mount();
  assert.equal(box().hidden, true);
  api.go(1);
  assert.equal(box().hidden, true, 'před krokem 2 ještě nic spočítáno není');
  api.go(2);
  assert.equal(box().hidden, false);
  assert.match(box().textContent, /Co už máme spočítáno/);
  assert.deepEqual([...box().querySelectorAll('dd')].map((d) => d.textContent), ['Cena']);
  assert.deepEqual([...box().querySelectorAll('dt')].map((d) => d.textContent), ['P=84'], 'bez kreslení vzorců je vidět jejich zdroj, bez obalu na zvýraznění');
  api.go(3);
  assert.deepEqual([...box().querySelectorAll('dd')].map((d) => d.textContent), ['Cena', 'Poptávka']);
  assert.doesNotMatch(box().innerHTML, /bt-vysledek/);
});

test('panel se spočítanými výsledky jde umístit vedle (k zadání) a po zrušení krokovače zmizí', () => {
  const doc = new JSDOM('<!doctype html><div id="x"></div><div id="vedle"></div>').window.document;
  const side = doc.getElementById('vedle');
  const el = doc.getElementById('x');
  const api = mountStepper(el, STEPS, { doneTarget: side });
  api.go(2);
  assert.equal(el.querySelector('[data-role="done"]'), null);
  assert.match(side.textContent, /Co už máme spočítáno/);
  api.destroy();
  assert.equal(side.textContent, '');
});
