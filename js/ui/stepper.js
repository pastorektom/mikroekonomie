// Krokovač řešeného postupu: vpřed/vzad, „Krok N z M“, u každého kroku popis + grafika.
// Grafiku kroku může dodat volající: opts.renderStepVisual(target, step, index, steps)
// vrátí true, pokud krok vykreslil (např. tabule z js/viz/board.js pro step.board
// nebo SVG z js/viz/* pro step.viz). Jinak se zobrazí step.tex, je-li zadán.
// opts.disposeStepVisual(target) se zavolá při destroy() (uvolnění pozorovatelů apod.).
import { renderTex, renderText, h } from '../render.js';
import { legendFor } from '../glossary.js';

export function clampStep(i, n) {
  if (!(n > 0)) return 0;
  return Math.min(Math.max(Math.trunc(Number(i) || 0), 0), n - 1);
}

export function stepCounterText(i, n) {
  return `Krok ${i + 1} z ${n}`;
}

// Výsledek na tabuli je řádek zvýrazněný třídou bt-vysledek (viz result() v js/topics/lib.js).
const RESULT = /^\\htmlClass\{bt-vysledek\}\{([\s\S]*)\}$/;
const resultsOf = (step) => (step?.textFirst ? step.board || [] : [])
  .map((l) => RESULT.exec(l.tex)?.[1]).filter(Boolean)
  .map((tex) => [tex, step.title || '', true]);

export function mountStepper(el, steps, opts = {}) {
  const doc = el.ownerDocument;
  const list = Array.isArray(steps) ? steps : [];
  el.textContent = '';

  if (list.length === 0) {
    el.appendChild(h(doc, 'p', { class: 'empty', text: 'Postup k tomuto příkladu zatím není k dispozici.' }));
    return { get index() { return 0; }, go() {}, next() {}, prev() {}, destroy() {} };
  }

  const counter = h(doc, 'p', { class: 'stepper-counter', 'data-role': 'counter', 'aria-live': 'polite' });
  const progress = h(doc, 'ol', { class: 'stepper-progress', 'aria-hidden': 'true' },
    list.map(() => h(doc, 'li')));
  const title = h(doc, 'h3', { class: 'stepper-title', 'data-role': 'title' });
  // „Krok N z M.“ v popisku pod tabulí (viditelný jen u kroků s tabulí, viz css/board.css);
  // čtečkám stačí živé počítadlo v hlavičce.
  const captionCount = h(doc, 'span', { class: 'stepper-caption-count', 'aria-hidden': 'true' });
  const text = h(doc, 'div', { class: 'stepper-text prose', 'data-role': 'text' });
  const visual = h(doc, 'div', { class: 'stepper-visual', 'data-role': 'visual' });
  const legend = h(doc, 'div', { class: 'step-legend', 'data-role': 'legend' });
  const from = h(doc, 'div', { class: 'step-legend step-from', 'data-role': 'from' });
  const done = h(doc, 'div', { class: 'step-legend step-done', 'data-role': 'done' });
  const body = h(doc, 'div', { class: 'stepper-body' }, [captionCount, title, text]);
  const prev = h(doc, 'button', { type: 'button', class: 'btn btn-quiet', 'data-role': 'prev' }, 'Předchozí');
  const next = h(doc, 'button', { type: 'button', class: 'btn btn-primary', 'data-role': 'next' }, 'Další krok');
  const root = h(doc, 'section', { class: 'stepper', 'aria-label': 'Postup krok za krokem' }, [
    h(doc, 'header', { class: 'stepper-head' }, [counter, progress]),
    visual,
    body,
    ...(opts.doneTarget ? [] : [done]),
    from,
    legend,
    h(doc, 'nav', { class: 'stepper-nav', 'aria-label': 'Krokování' }, [prev, next]),
  ]);
  el.appendChild(root);
  if (opts.doneTarget) { opts.doneTarget.textContent = ''; opts.doneTarget.appendChild(done); }

  let index = -1;

  function table(box, heading, rows) {
    box.textContent = '';
    box.hidden = rows.length === 0;
    if (!rows.length) return;
    const dl = h(doc, 'dl', {});
    for (const [key, meaning, isTex] of rows) {
      const dt = h(doc, 'dt', {});
      if (isTex) renderTex(dt, key); else dt.textContent = key;
      dl.append(dt, h(doc, 'dd', { text: meaning }));
    }
    box.append(h(doc, 'p', { text: heading }), dl);
  }

  function show(i) {
    const target = clampStep(i, list.length);
    if (target === index) return;
    index = target;
    const step = list[index] || {};
    counter.textContent = stepCounterText(index, list.length);
    captionCount.textContent = `${stepCounterText(index, list.length)}.`;
    [...progress.children].forEach((li, k) => {
      li.className = k < index ? 'done' : k === index ? 'current' : '';
    });
    title.textContent = step.title || '';
    renderText(text, step.text || '');

    // U malých kroků stojí vysvětlení nad výpočtem, jinak pod ním.
    if (step.textFirst) root.insertBefore(body, visual); else root.insertBefore(body, from);

    // Malé kroky mají na tabuli jen svůj výpočet, dřívější výsledky proto zůstávají vypsané pod ní.
    table(done, 'Co už máme spočítáno', list.slice(0, index).flatMap(resultsOf));

    // „Odkud jsou čísla“: ke každému číslu na tabuli, kde se vzalo (step.from = [[číslo v TeXu, původ]]).
    table(from, 'Odkud jsou čísla', (step.from || []).map(([tex, meaning]) => [tex, meaning, true]));

    // „Co je co“: písmena, která si krok sám popsal (step.vars = [[tex, význam]]), a zkratky, které v něm stojí.
    const words = [...(step.vars || []).map(([tex, meaning]) => [tex, meaning, true]), ...legendFor(step)];
    table(legend, 'Co je co', words);

    visual.textContent = '';
    let drawn = false;
    if (typeof opts.renderStepVisual === 'function') {
      try { drawn = !!opts.renderStepVisual(visual, step, index, list); } catch { drawn = false; }
    }
    if (!drawn && step.tex) {
      renderTex(visual, step.tex, { display: true });
      drawn = true;
    }
    visual.hidden = !drawn;

    const active = doc.activeElement;
    prev.disabled = index === 0;
    next.disabled = index === list.length - 1;
    if (active === prev && prev.disabled) next.focus();
    if (active === next && next.disabled) prev.focus();
    if (typeof opts.onChange === 'function') opts.onChange(index);
  }

  // Po kliknutí na tlačítko ukaž nový krok od začátku, když jeho začátek odjel nad obrazovku.
  const step = (d) => {
    show(index + d);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView?.({ block: 'start' });
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  root.addEventListener('keydown', (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { show(index + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { show(index - 1); e.preventDefault(); }
  });

  show(opts.start ?? 0);

  return {
    get index() { return index; },
    go: show,
    next: () => show(index + 1),
    prev: () => show(index - 1),
    destroy: () => {
      // Volající uvolní svou grafiku (např. disposeBoard z js/viz/board.js).
      if (typeof opts.disposeStepVisual === 'function') {
        try { opts.disposeStepVisual(visual); } catch { /* ignorováno */ }
      }
      el.textContent = '';
      done.remove();
    },
  };
}
