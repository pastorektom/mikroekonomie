// Dva příklady, o kterých vyučující na semináři řekl, že budou v zápočtovém testu: oligopol s dominantní firmou
// (14 bodů) a optimum výrobního faktoru u dokonale konkurenční firmy (6 bodů). Čísla se generují, postup je
// stejný jako na semináři. Typy s polem `exam` se do zápočtu nanečisto zařazují vždy s uvedeným počtem bodů.
import { int, pick, cz, czText, line, result } from './lib.js';

const STEP = (title, text, board, viz) => ({ title, text, ...(board ? { board } : {}), ...(viz ? { viz } : {}) });
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10].find((f) => f * p >= v - 1e-9) * p; };

// ---------- oligopol s dominantní firmou ----------
// Tržní poptávka P = A − B·Q, poptávka po dominantní firmě P = a − b·q, její náklady TC = F + c·q.
function solveDominant({ A, B, a, b, F, c }) {
  const q = (a - c) / (2 * b);
  const P = a - b * q;
  const AC = F / q + c;
  const profit = (P - AC) * q;
  const QT = (A - P) / B;
  const lem = QT - q;
  const CS = (QT * (A - P)) / 2;
  const E = (1 / B) * (P / QT);
  return { q, P, AC, profit, QT, lem, CS, E };
}

const tick = (v) => ({ v, label: czText(Math.round(v * 100) / 100) });
// Stejná hodnota na jedné ose se vypíše jen jednou.
const ticks = (...values) => [...new Set(values)].map(tick);

function graphDominant(d, s) {
  const { A, B, a, b, c } = d;
  const xMax = nice(A / B);
  return {
    kind: 'econ',
    data: {
      axes: { x: 'Q', y: 'P' }, domain: [0, xMax], range: [0, nice(A * 1.08)],
      curves: [
        { expr: `${A} - ${B}*x`, label: 'D trhu', color: 'blue', domain: [0, A / B], labelAt: (A * 0.15) / B },
        { expr: `${a} - ${b}*x`, label: 'd DF', color: 'green', domain: [0, a / b], labelAt: (a - s.P + 0.35 * (s.P - c)) / b },
        { expr: `${a} - ${2 * b}*x`, label: 'MR', color: 'accent', dashed: true, domain: [0, a / (2 * b)], labelAt: (a - 0.75 * c) / (2 * b) },
        { expr: `${c}`, label: 'MC', color: 'chalk' },
        { expr: `${s.P}`, label: '', color: 'accent', dashed: true, domain: [0, s.QT] },
      ],
      points: [{ x: s.q, y: s.P, guides: true }, { x: s.QT, y: s.P, guides: true }, { x: s.q, y: s.AC, label: 'AC', guides: true }],
      areas: [
        { between: [`${A} - ${B}*x`, `${s.P}`], from: 0, to: s.QT, label: 'CS', color: 'blue' },
        { between: [`${s.P}`, `${s.AC}`], from: 0, to: s.q, label: 'zisk', color: 'accent' },
      ],
      spans: [{ from: s.q, to: s.QT, label: 'lem' }],
      xTicks: ticks(s.q, a / (2 * b), s.QT, a / b, A / B),
      yTicks: ticks(A, a, s.P, s.AC, c),
      alt: 'Oligopol s dominantní firmou: tržní poptávka, poptávka po dominantní firmě, MR, MC, cena, množství a zisk',
    },
  };
}

function buildDominant(d) {
  const { A, B, a, b, F, c } = d;
  const s = solveDominant(d);
  const parts = [
    { id: 'q', label: 'a) Množství dominantní firmy q', value: s.q },
    { id: 'P', label: 'a) Cena P', value: s.P },
    { id: 'zisk', label: 'b) Zisk dominantní firmy', value: s.profit },
    { id: 'lem', label: 'c) Množství konkurenčního lemu', value: s.lem },
    { id: 'CS', label: 'd) Přebytek spotřebitele celého trhu', value: s.CS },
    { id: 'E', label: 'e) Cenová elasticita tržní poptávky (absolutní hodnota)', value: s.E, tol: 0.02, abs: true },
  ];
  const graph = graphDominant(d, s);
  return {
    id: 'dominantni-test', topic: 'nedokonala-konkurence', type: 'dominantni-test', seed: 0, part: 'zapocet', points: 14,
    data: { A, B, a, b, F, c },
    task: `Oligopol s dominantní firmou. Tržní poptávka je $P=${cz(A)}-${cz(B)}Q$, poptávka po výrobcích dominantní firmy $P=${cz(a)}-${cz(b)}q_{DF}$ a nákladová funkce dominantní firmy $TC_{DF}=${cz(F)}+${cz(c)}q_{DF}$. a) Najděte množství a cenu, při nichž dominantní firma maximalizuje zisk. b) Spočtěte její zisk. c) Kolik vyrobí konkurenční lem? d) Jaký je přebytek spotřebitele celého trhu? e) Jaká je cenová elasticita tržní poptávky? f) Úlohu řešte i graficky na tabuli.`,
    answerSpec: { kind: 'parts', value: parts, reference: graph },
    conclusion: `q = ${czText(s.q)}, P = ${czText(s.P)}, zisk ${czText(s.profit)}, lem ${czText(s.lem)}, CS ${czText(s.CS)}, elasticita ${czText(Math.round(s.E * 100) / 100)}.`,
    solution: [
      STEP('Mezní náklady dominantní firmy', 'Mezní náklady dostaneme derivací nákladové funkce podle množství.',
        [line(`TC_{DF}=${cz(F)}+${cz(c)}q`), result(`MC_{DF}=${cz(c)}`)]),
      STEP('Mezní příjem dominantní firmy', 'Celkový příjem je cena z poptávky po firmě krát množství. Derivací dostaneme mezní příjem, který klesá dvakrát rychleji než poptávka.',
        [line(`TR=(${cz(a)}-${cz(b)}q)\\,q=${cz(a)}q-${cz(b)}q^2`), result(`MR=${cz(a)}-${cz(2 * b)}q`)]),
      STEP('a) Optimum: MR = MC', 'Dominantní firma maximalizuje zisk jako monopol. Z podmínky MR = MC vyjde množství a cenu dosadíme do poptávky po firmě.',
        [line(`${cz(c)}=${cz(a)}-${cz(2 * b)}q`), line(`q_{DF}=\\frac{${cz(a - c)}}{${cz(2 * b)}}=${cz(s.q)}`), result(`P=${cz(a)}-${cz(b)}\\cdot ${cz(s.q)}=${cz(s.P)}`)]),
      STEP('b) Zisk dominantní firmy', 'Zisk je rozdíl ceny a průměrných nákladů krát množství. Průměrné náklady spočteme v optimálním množství.',
        [line(`AC=\\frac{TC}{q}=\\frac{${cz(F)}}{${cz(s.q)}}+${cz(c)}=${cz(s.AC)}`), result(`\\pi=(${cz(s.P)}-${cz(s.AC)})\\cdot ${cz(s.q)}=${cz(s.profit)}`)]),
      STEP('c) Konkurenční lem', 'Celkové množství na trhu najdeme z tržní poptávky při této ceně. Lem vyrobí to, co dominantní firma nepokryje.',
        [line(`${cz(s.P)}=${cz(A)}-${cz(B)}Q_T\\ \\Rightarrow\\ Q_T=${cz(s.QT)}`), result(`q_{KL}=${cz(s.QT)}-${cz(s.q)}=${cz(s.lem)}`)]),
      STEP('d) Přebytek spotřebitele celého trhu', 'Je to trojúhelník mezi tržní poptávkou a cenou. Základnou je celkové množství, výškou rozdíl ceny při nulovém množství a skutečné ceny.',
        [result(`CS_T=\\frac{${cz(s.QT)}\\cdot(${cz(A)}-${cz(s.P)})}{2}=${cz(s.CS)}`)]),
      STEP('e) Cenová elasticita tržní poptávky', 'Poptávka je P = A − BQ, takže změna množství na jednotku ceny je 1/B. Použijeme bod s cenou P a celkovým množstvím, počítáme absolutní hodnotu.',
        [result(`|E_{DP}|=\\left|\\frac{1}{-${cz(B)}}\\cdot\\frac{${cz(s.P)}}{${cz(s.QT)}}\\right|\\doteq ${cz(Math.round(s.E * 100) / 100)}`)]),
      STEP('f) Graf', `Postup kreslení: 1) tržní poptávka z ${czText(A)} do ${czText(A / B)}, 2) poptávka po dominantní firmě z ${czText(a)} do ${czText(a / b)}, 3) MR ze stejného bodu ${czText(a)} do poloviny, tedy ${czText(a / (2 * b))}, 4) vodorovná MC na ${czText(c)}. Z průsečíku MR a MC jdeme nahoru na poptávku po firmě (q = ${czText(s.q)}, cena ${czText(s.P)}). Při stejné ceně leží na tržní poptávce QT = ${czText(s.QT)}. Nezapomeň vyznačit: AC = ${czText(Math.round(s.AC * 100) / 100)} a obdélník zisku, konkurenční lem mezi q a QT, trojúhelník CS pod tržní poptávkou nad cenou.`, null, graph),
    ],
  };
}

function genDominant(rng) {
  for (let i = 0; i < 200; i++) {
    const b = pick(rng, [1, 2, 4, 5]);
    const q = 50 * int(rng, 4, 20);
    const c = pick(rng, [500, 1000, 1500, 2000]);
    const a = c + 2 * b * q;
    const P = c + b * q;
    const B = pick(rng, [2, 2.5, 4, 5]);
    const QT = q + 50 * int(rng, 4, 16);
    const A = P + B * QT;
    const k = 100 * int(rng, 1, Math.max(1, Math.floor((P - c) / 100) - 1));
    if (P - c - k <= 0 || A <= a || a / b >= A / B * 1.4 || B >= b + 4) continue;
    return buildDominant({ A, B, a, b, F: k * q, c });
  }
  return buildDominant({ A: 5000, B: 2, a: 3400, b: 2, F: 300000, c: 1000 });
}

export const dominantniTest = {
  id: 'dominantni-test', title: 'Z testu: oligopol s dominantní firmou (14 b)', exam: { points: 14 },
  generate: (rng) => genDominant(rng), solve: (d) => buildDominant(d),
};

// ---------- optimum výrobního faktoru ----------
// Krátkodobá produkční funkce Q = m·L − n·L², cena produktu `price` (dokonalá konkurence: MR = P), mzda w.
function buildFaktor({ m, n, price, w }) {
  const mrp0 = price * m;
  const slope = price * 2 * n;
  const L = (mrp0 - w) / slope;
  const graph = {
    kind: 'econ',
    data: {
      axes: { x: 'L', y: 'w' }, domain: [0, nice(mrp0 / slope)], range: [0, nice(mrp0)],
      curves: [
        { expr: `${mrp0} - ${slope}*x`, label: 'MRP = D', color: 'blue' },
        { expr: `${w}`, label: 'MFC', color: 'chalk' },
      ],
      points: [{ x: L, y: w, label: 'E', guides: true }],
      xTicks: ticks(L, mrp0 / slope),
      yTicks: ticks(mrp0, w),
      alt: 'Optimum firmy na trhu práce: průsečík MRP a MFC',
    },
  };
  return {
    id: 'faktor-test', topic: 'faktory', type: 'faktor-test', seed: 0, part: 'zapocet', points: 6,
    data: { m, n, price, w },
    task: `Určete optimum spotřeby výrobního faktoru L u dokonale konkurenční firmy. Krátkodobá produkční funkce je $Q=${cz(m)}L-${cz(n)}L^2$, cena produkce $P_Q=${cz(price)}$ a cena výrobního faktoru $P_L=${cz(w)}$ Kč. Napište funkci $MRP_L$ (průsečík se svislou osou a pokles na jednotku L), optimální množství L a výsledek znázorněte i graficky na tabuli.`,
    answerSpec: {
      kind: 'parts',
      value: [
        { id: 'a', label: 'MRP při L = 0 (průsečík se svislou osou)', value: mrp0 },
        { id: 's', label: 'O kolik MRP klesne na jednu jednotku L', value: slope, abs: true },
        { id: 'L', label: 'Optimální množství práce L', value: L },
      ],
      reference: graph,
    },
    conclusion: `MRP = ${czText(mrp0)} − ${czText(slope)}L, optimum L = ${czText(L)}.`,
    solution: [
      STEP('Podmínka optima', 'Firma najímá faktor, dokud se mezní příjem z produktu faktoru (MRP) nerovná meznímu nákladu na faktor (MFC). Při dokonalé konkurenci je MFC rovno ceně faktoru a MR ceně produktu.',
        [line(`MFC_L=MRP_L,\\qquad MFC_L=P_L=${cz(w)},\\qquad MR=P_Q=${cz(price)}`)]),
      STEP('Mezní produkt', 'Mezní produkt dostaneme derivací produkční funkce podle L: derivace mL je m a derivace −nL² je −2nL.',
        [line(`Q=${cz(m)}L-${cz(n)}L^2`), result(`MP_L=${cz(m)}-${cz(2 * n)}L`)]),
      STEP('Příjem z mezního produktu', 'MRP je mezní produkt krát mezní příjem z produktu. Tato křivka je poptávkou firmy po práci.',
        [line(`MRP_L=MP_L\\cdot MR=(${cz(m)}-${cz(2 * n)}L)\\cdot ${cz(price)}`), result(`MRP_L=${cz(mrp0)}-${cz(slope)}L`)]),
      STEP('Optimum', 'Položíme MFC rovno MRP a vyřešíme pro L.',
        [line(`${cz(w)}=${cz(mrp0)}-${cz(slope)}L`), line(`${cz(slope)}L=${cz(mrp0 - w)}`), result(`L=${cz(L)}`)]),
      STEP('Graf', `Na svislou osu patří w (cena práce), na vodorovnou L. MRP = D je přímka z ${czText(mrp0)} do bodu ${czText(Math.round((mrp0 / slope) * 100) / 100)} na vodorovné ose (${czText(mrp0)} : ${czText(slope)}). MFC je vodorovná na úrovni ${czText(w)}. Z jejich průsečíku vedeme kolmici na osu a popíšeme optimum L = ${czText(L)}.`, null, graph),
    ],
  };
}

function genFaktor(rng) {
  for (let i = 0; i < 100; i++) {
    const n = pick(rng, [0.5, 0.75, 1, 1.5, 2, 2.5]);
    const price = pick(rng, [2, 4, 5, 8, 10]);
    const L = 20 * int(rng, 3, 20);
    const k = pick(rng, [50, 100, 150, 200]);
    const m = k + 2 * n * L;
    if (!Number.isInteger(m)) continue;
    return buildFaktor({ m, n, price, w: price * k });
  }
  return buildFaktor({ m: 300, n: 0.5, price: 10, w: 500 });
}

export const faktorTest = {
  id: 'faktor-test', title: 'Z testu: optimum výrobního faktoru (6 b)', exam: { points: 6 },
  generate: (rng) => genFaktor(rng), solve: (d) => buildFaktor(d),
};
