// Dispečer grafických pomůcek kroku: step.viz = { kind, data } -> js/viz/<kind>.js draw(svg, data).
// Pomůcka se kreslí do stejného tmavého rámu jako tabule (třída .board), takže řešení působí jednotně.
import * as econ from './econ.js';

const MODULES = { econ };
// Další druhy grafiky lze přidat přes registerViz(druh, modul); ekonomické grafy jsou druh „econ“.
export function registerViz(kind, mod) { MODULES[kind] = mod; VIZ_KINDS.add(kind); }
export const VIZ_KINDS = new Set(Object.keys(MODULES));

export function disposeViz(target) {
  if (!target?.querySelectorAll) return;
  for (const e of target.querySelectorAll('.viz-board, .viz-scroll')) e.remove();
}

// Vrací true, když se něco nakreslilo; jinak nechá cíl beze změny (krokovač ukáže step.tex).
// Volba join: pomůcka se přidá do již nakresleného rámu tabule (pod řádky postupu).
export function drawViz(target, viz, { join = false } = {}) {
  disposeViz(target);
  if (!target || !viz || typeof viz !== 'object' || !Object.hasOwn(MODULES, viz.kind)) return false;
  const doc = target.ownerDocument;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  let ok = false;
  try { ok = MODULES[viz.kind].draw(svg, viz.data) === true; } catch { ok = false; }
  if (!ok) return false;
  const scroll = doc.createElement('div');
  scroll.className = 'viz-scroll';
  scroll.appendChild(svg);
  const host = join ? target.querySelector(':scope > .board') : null;
  if (host) { scroll.classList.add('viz-joined'); host.appendChild(scroll); return true; }
  const frame = doc.createElement('div');
  frame.className = 'board viz-board';
  frame.appendChild(scroll);
  target.appendChild(frame);
  return true;
}

// Vzorové řešení úlohy: jeden graf, nebo seznam grafů (např. a, b, c). Vrací true, když se něco nakreslilo.
export function drawReference(target, ref) {
  if (!Array.isArray(ref)) return drawViz(target, ref);
  disposeViz(target);
  let any = false;
  for (const v of ref) {
    const slot = target.ownerDocument.createElement('div');
    if (drawViz(slot, v)) { target.appendChild(slot); any = true; }
  }
  return any;
}
