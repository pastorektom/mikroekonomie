import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { makeRng } from '../js/rng.js';
import { mountExam } from '../js/ui/exam.js';

const num = (value, points = 5) => ({ id: `n${value}`, topic: 't', type: 'n', seed: 0, part: 'zapocet', points, task: `Kolik je ${value}?`, promptTex: `${value}`, answerSpec: { kind: 'number', value }, solution: [] });
const wb = (points = 5) => ({ id: 'w', topic: 't', type: 'w', seed: 0, part: 'zapocet', points, task: 'Nakresli graf', answerSpec: { kind: 'whiteboard', reference: { kind: 'x', data: {} } }, solution: [] });

function setup({ problems = [num(3), num(4), wb()], kind = 'zapocet', start = 1000 } = {}) {
  const { window } = new JSDOM('<!doctype html><div id="r"></div>');
  window.HTMLCanvasElement.prototype.getContext = () => null; // jsdom nemá canvas
  const el = window.document.getElementById('r');
  const state = { t: start, ticks: [], recorded: [], stopped: 0 };
  const exam = mountExam(el, kind, {
    topics: [], rng: makeRng(1), build: () => problems,
    now: () => state.t,
    schedule: (fn) => { state.ticks.push(fn); return () => { state.stopped++; }; },
    record: (r) => { state.recorded.push(r); return Promise.resolve({ saved: true }); },
  });
  const q = (s) => el.querySelector(s);
  const click = (role) => q(`[data-role="${role}"]`).click();
  const answer = (i, v) => { const input = el.querySelectorAll('[data-q]')[i].querySelector('input'); input.value = v; };
  return { el, state, exam, q, click, answer };
}

test('úvod ukazuje pravidla zápočtu a tlačítko Začít; časovač ještě neběží', () => {
  const { el, q, state } = setup();
  assert.match(el.textContent, /50 bodů/);
  assert.match(el.textContent, /30 bodů/);
  assert.match(el.textContent, /50 minut/);
  assert.ok(q('[data-role="start"]'));
  assert.equal(state.ticks.length, 0);
});

test('po Začít běží časovač 50:00, je vidět první úloha a počet úloh', () => {
  const { q, click, state } = setup();
  click('start');
  assert.equal(state.ticks.length, 1);
  assert.equal(q('[data-role="clock"]').textContent, '50:00');
  assert.match(q('[data-role="position"]').textContent, /Úloha 1 z 3/);
  assert.match(q('[data-role="current"]').textContent, /Kolik je 3\?/);
});

test('časovač odpočítává a ukazuje zbývající čas', () => {
  const { q, click, state } = setup();
  click('start');
  state.t += 49 * 60000 + 30000;
  state.ticks[0]();
  assert.equal(q('[data-role="clock"]').textContent, '0:30');
});

test('navigace Další/Předchozí zachová psanou odpověď', () => {
  const { q, click, answer, el } = setup();
  click('start');
  answer(0, '3');
  click('next');
  assert.match(q('[data-role="position"]').textContent, /Úloha 2 z 3/);
  click('prev');
  assert.equal(el.querySelectorAll('[data-q]')[0].querySelector('input').value, '3');
});

test('Odevzdat: přehled s body, odhadem a zápisem výsledku (kreslený graf mimo body)', async () => {
  const { q, click, answer, state, el } = setup();
  click('start');
  answer(0, '3'); // správně 5 b
  answer(1, '9'); // špatně
  state.t += 12 * 60000;
  click('finish');
  assert.match(q('[data-role="review"]').textContent, /5 z 10 b/);
  assert.match(q('[data-role="estimate"]').textContent, /25/);
  assert.match(q('[data-role="estimate"]').textContent, /nesplněn/i);
  assert.equal(state.stopped, 1, 'časovač se zastaví');
  q('[data-role="self-ok"]').click();
  assert.match(q('[data-role="self-total"]').textContent, /1 z 1/);
  click('save');
  await Promise.resolve();
  assert.equal(state.recorded.length, 1);
  assert.deepEqual(
    { kind: state.recorded[0].kind, points: state.recorded[0].points, maxPoints: state.recorded[0].maxPoints, ok: state.recorded[0].selfGradedOk, total: state.recorded[0].selfGradedTotal, ms: state.recorded[0].ms },
    { kind: 'zapocet', points: 25, maxPoints: 50, ok: 1, total: 1, ms: 12 * 60000 },
  );
  click('save');
  assert.equal(state.recorded.length, 1, 'druhé uložení se neprovede');
  assert.ok(el.querySelector('[data-role="wrong"]'), 'výpis chybných úloh');
});

test('vypršení času odevzdá test automaticky a neodpovězené úlohy dají 0', () => {
  const { q, click, state } = setup();
  click('start');
  state.t += 51 * 60000;
  state.ticks[0]();
  assert.ok(q('[data-role="review"]'));
  assert.match(q('[data-role="review"]').textContent, /0 z 10 b/);
  assert.equal(state.stopped, 1);
  state.ticks[0]();
  assert.equal(state.stopped, 1, 'druhý tik nic nedělá');
});

test('test bez automaticky kontrolovaných úloh nehodí výjimku ani NaN', () => {
  const { q, click } = setup({ problems: [wb(10), wb(10)], kind: 'zkouska' });
  click('start');
  click('finish');
  assert.ok(!/NaN|Infinity|undefined/.test(q('[data-role="review"]').textContent));
  assert.match(q('[data-role="estimate"]').textContent, /nelze/i);
});

test('prázdný test (žádné hotové téma) ukáže vysvětlení a žádné tlačítko Začít', () => {
  const { q, el } = setup({ problems: [] });
  assert.equal(q('[data-role="start"]'), null);
  assert.match(el.textContent, /zatím nejsou/i);
});

test('destroy zastaví časovač', () => {
  const { click, exam, state } = setup();
  click('start');
  exam.destroy();
  assert.equal(state.stopped, 1);
});

const withSteps = (p, word) => ({ ...p, solution: [{ title: `Začátek ${word}`, text: 'první' }, { title: 'Konec', text: 'druhý' }] });
const HOW = '[data-role="how"]';

test('zápočet: u každé úlohy je tlačítko, které ukáže postup přímo v testu a zase ho skryje', () => {
  const { el, click, answer, q } = setup({ problems: [withSteps(num(3), 'tři'), withSteps(num(4), 'čtyři')] });
  click('start');
  const panel = el.querySelectorAll('[data-q]')[0];
  const btn = panel.querySelector(HOW);
  assert.match(btn.textContent, /jak se to řeší/);
  assert.equal(btn.getAttribute('aria-expanded'), 'false');
  assert.doesNotMatch(panel.textContent, /Začátek tři/);
  answer(0, '7');
  btn.click();
  assert.equal(btn.getAttribute('aria-expanded'), 'true');
  assert.match(panel.textContent, /Začátek tři[\s\S]*|Krok 1 z 2/);
  assert.equal(panel.querySelector('input').value, '7', 'rozepsaná odpověď zůstane');
  assert.match(q('[data-role="position"]').textContent, /Úloha 1 z 2/);
  btn.click();
  assert.doesNotMatch(panel.textContent, /Začátek tři/);
  assert.equal(btn.getAttribute('aria-expanded'), 'false');
});

test('zápočet: výsledek upozorní, u kolika úloh se během testu ukazoval postup', () => {
  const a = setup({ problems: [withSteps(num(3), 'a'), withSteps(num(4), 'b')] });
  a.click('start');
  const btn = a.el.querySelectorAll('[data-q]')[1].querySelector(HOW);
  btn.click(); btn.click(); btn.click();
  a.click('finish');
  assert.match(a.q('[data-role="review"]').textContent, /ukázal postup: 1/);
  const b = setup({ problems: [withSteps(num(3), 'a')] });
  b.click('start');
  b.click('finish');
  assert.doesNotMatch(b.q('[data-role="review"]').textContent, /ukázal postup/);
});

test('přehled: postup u chybné i kreslené úlohy se ukáže na místě a patří ke stejnému zadání', () => {
  const { el, click, q } = setup({ problems: [withSteps(num(3), 'chybná'), withSteps(wb(), 'kreslená')] });
  click('start');
  click('finish');
  const buttons = [...el.querySelectorAll(`[data-role="review"] ${HOW}`)];
  assert.equal(buttons.length, 2);
  buttons[0].click(); // kreslené grafy jsou v přehledu první
  assert.match(el.querySelector('.exam-self').textContent, /Začátek kreslená/);
  buttons[1].click();
  assert.match(q('[data-role="wrong"]').textContent, /Začátek chybná/);
});

test('zkouška nanečisto: během testu postup k nahlédnutí není', () => {
  const { el, click } = setup({ kind: 'zkouska', problems: [withSteps(num(3), 'a')] });
  click('start');
  assert.equal(el.querySelector(HOW), null);
});

test('postup v testu je boční panel se zadáním, tlačítkem Zavřít a najednou je otevřený jen jeden', () => {
  const { el, click } = setup({ problems: [withSteps(num(3), 'a'), withSteps(num(4), 'b')] });
  click('start');
  const panels = [...el.querySelectorAll('[data-q]')];
  panels[0].querySelector(HOW).click();
  const side = panels[0].querySelector('.side-panel');
  assert.match(side.textContent, /Zadání[\s\S]*Kolik je 3\?/);
  panels[1].querySelector(HOW).click();
  assert.equal(side.textContent, '', 'předchozí panel se zavřel');
  assert.equal(panels[0].querySelector(HOW).getAttribute('aria-expanded'), 'false');
  panels[1].querySelector('[data-role="how-close"]').click();
  assert.equal(panels[1].querySelector('.side-panel').textContent, '');
  assert.equal(panels[1].querySelector(HOW).getAttribute('aria-expanded'), 'false');
});

test('přehled: u úlohy po částech je vidět, která část vyšla a která ne, s tvou odpovědí i správnou', () => {
  const parts = { id: 'p', topic: 't', type: 'p', seed: 0, part: 'zapocet', points: 6, task: 'Úloha po částech', answerSpec: { kind: 'parts', value: [
    { id: 'a', label: 'a) Cena', value: 80 },
    { id: 'b', label: 'b) Výdaje', value: 32000 },
    { id: 'c', label: 'c) Rozhodnutí', value: 'zisk', options: [{ id: 'zisk', text: 'Výroba se ziskem' }, { id: 'konec', text: 'Ukončení výroby' }] },
    { id: 'd', label: 'd) Elasticita', value: 2 },
  ] }, solution: [] };
  const { el, click, q } = setup({ problems: [parts] });
  click('start');
  const fields = el.querySelectorAll('[data-q]')[0].querySelectorAll('input, select');
  fields[0].value = '80';
  fields[1].value = '3200';
  fields[2].value = 'konec';
  click('finish');
  const rows = [...q('[data-role="wrong"]').querySelectorAll('.part-review li')];
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map((r) => r.dataset.ok), ['true', 'false', 'false', 'false']);
  assert.match(rows[1].textContent, /b\) Výdaje/);
  assert.match(rows[1].textContent, /Tvoje odpověď: 3200/);
  assert.match(rows[1].textContent, /Správně: 32000/);
  assert.match(rows[2].textContent, /Tvoje odpověď: Ukončení výroby/);
  assert.match(rows[2].textContent, /Správně: Výroba se ziskem/);
  assert.match(rows[3].textContent, /nevyplněno/);
  assert.doesNotMatch(rows[0].textContent, /Správně:/);
});

const withGraph = (points = 6) => ({ id: 'g', topic: 't', type: 'g', seed: 0, part: 'zapocet', points, task: 'Urči posun a nakresli graf', answerSpec: { kind: 'parts', reference: { kind: 'x', data: {} }, value: [{ id: 'a', label: 'a) Cena', value: 5 }] }, solution: [] });

function draw(window, canvas, pts) {
  pts.forEach(([x, y], i) => {
    const e = new window.Event(i === 0 ? 'pointerdown' : i === pts.length - 1 ? 'pointerup' : 'pointermove', { bubbles: true, cancelable: true });
    Object.assign(e, { pointerId: 1, clientX: x, clientY: y, pressure: 0.5, pointerType: 'mouse', button: 0, buttons: 1 });
    canvas.dispatchEvent(e);
  });
}

test('test: úloha po částech s grafem má pod odpověďmi tabuli na kreslení', () => {
  const { el, click } = setup({ problems: [withGraph()] });
  click('start');
  assert.ok(el.querySelector('[data-q="0"] .practice-board canvas'), 'tabule u úlohy s grafem');
});

test('test: úloha po částech bez grafu tabuli nemá', () => {
  const plain = { ...withGraph(), answerSpec: { kind: 'parts', value: [{ id: 'a', label: 'a) Cena', value: 5 }] } };
  const { el, click } = setup({ problems: [plain] });
  click('start');
  assert.equal(el.querySelector('[data-q="0"] .practice-board'), null);
});

test('přehled: tvoje kresba je vidět vedle vzorového grafu (i když části vyšly)', () => {
  const { el, click, q } = setup({ problems: [withGraph()] });
  click('start');
  const win = el.ownerDocument.defaultView;
  draw(win, el.querySelector('[data-q="0"] canvas'), [[10, 10], [40, 20], [80, 60]]);
  el.querySelectorAll('[data-q]')[0].querySelector('input').value = '5';
  click('finish');
  const cmp = q('[data-role="review"] .graph-compare');
  assert.ok(cmp, 'srovnání kresby se vzorem');
  assert.ok(cmp.querySelector('[data-role="my-drawing"] svg polyline'), 'moje kresba je nakreslená');
  assert.ok(cmp.querySelector('[data-role="ref-drawing"]'), 'vedle je vzor');
  assert.match(cmp.textContent, /Tvoje kresba/);
  assert.match(cmp.textContent, /Správně/);
});

test('přehled: bez kresby je u grafu napsáno, že nic nenakreslil', () => {
  const { el, click, q } = setup({ problems: [withGraph()] });
  click('start');
  click('finish');
  assert.match(q('[data-role="review"] .graph-compare [data-role="my-drawing"]').textContent, /nic nenakreslil/i);
});
