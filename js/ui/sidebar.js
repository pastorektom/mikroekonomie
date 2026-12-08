// Zajíždění levého panelu s tématy (jen na širokém displeji, viz css/app.css). Volba se pamatuje v prohlížeči.
import { h } from '../render.js';

export const SIDEBAR_KEY = 'mikroekonomie.panel';

export function mountSidebarToggle(doc, storage) {
  const sidebar = doc.querySelector('.sidebar');
  if (!sidebar) return;
  const set = (hidden, save = true) => {
    if (hidden) doc.body.dataset.sidebar = 'hidden'; else delete doc.body.dataset.sidebar;
    if (!save) return;
    try { if (hidden) storage?.setItem(SIDEBAR_KEY, 'hidden'); else storage?.removeItem(SIDEBAR_KEY); } catch { /* soukromé okno */ }
  };
  const hide = h(doc, 'button', { type: 'button', class: 'sidebar-hide', 'data-role': 'sidebar-hide', text: '« Zajet panel', onclick: () => set(true) });
  const show = h(doc, 'button', { type: 'button', class: 'sidebar-show', 'data-role': 'sidebar-show', text: '» Nabídka', onclick: () => set(false) });
  sidebar.prepend(hide);
  doc.body.appendChild(show);
  let saved = null;
  try { saved = storage?.getItem(SIDEBAR_KEY); } catch { /* soukromé okno */ }
  set(saved === 'hidden', false);
}
