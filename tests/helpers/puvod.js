// Kontrola „žádné číslo odnikud“: každé číslo na tabuli má v kroku uvedený původ, nebo je výsledkem jeho řádku.
import assert from 'node:assert/strict';

const numbers = (tex) => (String(tex)
  .replace(/\\htmlClass\{[^}]*\}/g, '')
  .replace(/\\,/g, '').replace(/\{,\}/g, ',')
  .replace(/\^\{?2\}?/g, '')            // druhá mocnina
  .replace(/_\{[^}]*\}|_\w/g, '')       // dolní indexy
  .match(/\d+(,\d+)?/g) || []);
const result = (tex) => numbers(String(tex).split(/=|\\doteq/).pop()).slice(-1);

export function checkOrigins(problem, label) {
  problem.solution.forEach((step, i) => {
    const board = step.board || [];
    const known = new Set([...(step.from || []).flatMap(([k]) => numbers(k)), ...board.flatMap((l) => result(l.tex))]);
    for (const l of board) for (const n of numbers(l.tex)) assert.ok(known.has(n), `${label}, krok ${i + 1} „${step.title}“: číslo ${n} se objevilo odnikud (${l.tex})`);
    if (board.length && (step.from !== undefined || step.textFirst)) assert.ok(step.from?.length || !board.some((l) => numbers(l.tex).length), `${label}, krok ${i + 1}: chybí „Odkud jsou čísla“`);
  });
}
