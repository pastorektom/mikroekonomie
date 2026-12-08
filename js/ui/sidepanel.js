// Boční panel s postupem: zadání a kroky řešení stojí vedle polí na odpovědi, takže se nemusí rolovat sem a tam.
// Panel se plní do prvku `slot` (prázdný slot není vidět, rozložení řeší css/app.css, třída .side-panel).
import { renderTex, renderText, h } from '../render.js';
import { drawViz, disposeViz } from '../viz/index.js';
import { stepVisual, disposeStepVisual } from '../viz/step.js';
import { mountStepper } from './stepper.js';

export function openSidePanel(slot, problem, { onClose } = {}) {
  const doc = slot.ownerDocument;
  slot.textContent = '';
  slot.classList.add('side-panel');
  const task = h(doc, 'div', { class: 'side-task' }, h(doc, 'p', { class: 'prompt-label', text: 'Zadání' }));
  if (problem.task) task.appendChild(renderText(h(doc, 'div', { class: 'prose' }), problem.task));
  if (problem.promptTex) {
    const f = h(doc, 'div', { class: 'formula' });
    renderTex(f, problem.promptTex, { display: true });
    task.appendChild(f);
  }
  if (problem.promptViz) {
    const v = h(doc, 'div', { class: 'prompt-viz' });
    if (drawViz(v, problem.promptViz)) task.appendChild(v);
  }
  const body = h(doc, 'div', {});
  let stepper = null;
  let open = true;
  function close() {
    if (!open) return;
    open = false;
    stepper?.destroy();
    disposeViz(slot);
    slot.textContent = '';
    onClose?.();
  }
  slot.append(
    h(doc, 'header', { class: 'side-head' }, [
      h(doc, 'h2', { text: 'Jak se to řeší' }),
      h(doc, 'button', { type: 'button', class: 'btn btn-quiet', 'data-role': 'how-close', text: 'Zavřít', onclick: close }),
    ]),
    task,
    body,
  );
  // Po přechodu na další krok se panel vrátí na jeho začátek.
  let started = false;
  const onChange = () => { if (started) slot.scrollTop = Math.max(0, body.offsetTop - 60); };
  stepper = mountStepper(body, problem.solution, { renderStepVisual: stepVisual, disposeStepVisual, onChange });
  started = true;
  return { close };
}
