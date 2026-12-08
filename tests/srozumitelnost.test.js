import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountSidebarToggle } from '../js/ui/sidebar.js';
import { legendFor } from '../js/glossary.js';
import { mountStepper } from '../js/ui/stepper.js';
import { TEXT_KINDS } from '../js/ui/inputs.js';
import { dominantniTest, faktorTest } from '../js/topics/test-priklady.js';

const page = () => new JSDOM('<!doctype html><body><div class="shell"><aside class="sidebar"><a class="brand">M</a></aside></div></body>').window.document;
const store = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };

test('levý panel jde zajet a zase vyjet a volba se pamatuje', () => {
  const doc = page();
  const storage = store();
  mountSidebarToggle(doc, storage);
  const hide = doc.querySelector('[data-role="sidebar-hide"]');
  const show = doc.querySelector('[data-role="sidebar-show"]');
  assert.ok(hide.closest('.sidebar'), 'tlačítko pro zajetí je v panelu');
  assert.equal(show.closest('.sidebar'), null, 'tlačítko pro vyjetí musí být mimo schovaný panel');
  hide.click();
  assert.equal(doc.body.dataset.sidebar, 'hidden');
  const again = page();
  mountSidebarToggle(again, storage);
  assert.equal(again.body.dataset.sidebar, 'hidden');
  again.querySelector('[data-role="sidebar-show"]').click();
  assert.equal(again.body.dataset.sidebar, undefined);
});

test('zkratky v kroku dostanou vysvětlení česky, slova jako TRH se za zkratku neberou', () => {
  const words = legendFor({ text: 'Platí MR = MC na TRHU.', board: [{ tex: 'TC_{DF}=5q' }, { tex: '\\pi=3' }] }).map(([k]) => k);
  assert.deepEqual([...words].sort(), ['DF', 'MC', 'MR', 'TC', 'π'].sort());
  assert.deepEqual(legendFor({ text: 'Jen obyčejná věta.' }), []);
});

test('postup ukáže pod krokem „Co je co“: vlastní písmena kroku i zkratky', () => {
  const doc = new JSDOM('<!doctype html><div id="r"></div>').window.document;
  const el = doc.getElementById('r');
  mountStepper(el, [{ title: 'k', text: 'MC je tady.', vars: [['q', 'kolik kusů vyrobí']] }, { title: 'dva', text: 'nic' }]);
  const legend = el.querySelector('[data-role="legend"]');
  assert.match(legend.textContent, /Co je co[\s\S]*q[\s\S]*kolik kusů vyrobí[\s\S]*MC[\s\S]*jeden kus navíc/);
  el.querySelector('[data-role="next"]').click();
  assert.equal(el.querySelector('[data-role="legend"]').hidden, true);
});

const text = (p) => p.solution.map((s) => `${s.title} ${s.text}`).join('\n');
const letters = (p) => p.solution.flatMap((s) => (s.vars || []).map(([k]) => k));

test('postupy z testu říkají lidsky, co se počítá, a vysvětlují písmena', () => {
  const d = dominantniTest.solve({ A: 5000, B: 2, a: 3400, b: 2, F: 300000, c: 1000 });
  for (const re of [/kolik ji stojí vyrobit jeden kus navíc/i, /kolik peněz přinese/i, /kolik má vyrobit/i, /kolik vydělá/i, /malé firmy/i, /ušetřili/i, /zdraž/i]) assert.match(text(d), re);
  assert.match(text(d), /nepružn/); // elasticita 0,79 je pod 1 a postup to řekne
  for (const k of ['q', 'P', 'Q_T']) assert.ok(letters(d).includes(k), `chybí vysvětlení ${k}`);
  const f = faktorTest.solve({ m: 300, n: 0.5, price: 10, w: 500 });
  for (const re of [/kolik lidí/i, /kusů navíc/i, /kolik peněz/i]) assert.match(text(f), re);
  for (const k of ['L', 'Q', 'P_Q']) assert.ok(letters(f).includes(k), `chybí vysvětlení ${k}`);
});

test('u odpovědí po částech (samá čísla) není tlačítko se znaky', () => {
  assert.equal(TEXT_KINDS.has('parts'), false);
});
