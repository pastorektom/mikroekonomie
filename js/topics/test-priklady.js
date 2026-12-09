// Dva příklady, o kterých vyučující na semináři řekl, že budou v zápočtovém testu: oligopol s dominantní firmou
// (14 bodů) a optimum výrobního faktoru u dokonale konkurenční firmy (5 až 6 bodů). Čísla se generují, postup je
// stejný jako na semináři. Zápočet nanečisto skládá úlohy podle pole `exam` (pořadí a body), ostatní úlohy jsou v test-zapocet.js.
import { int, pick, cz, czText, line, result } from './lib.js';

export const STEP = (title, text, board, viz, vars) => ({ title, text, ...(board ? { board } : {}), ...(viz ? { viz } : {}), ...(vars ? { vars } : {}) });
// Malý krok: nejdřív slovy co dělat, pak výpočet a u každého čísla odkud se vzalo (from = [[číslo v TeXu, původ]]).
export const KROK = (title, text, board, from, vars) => ({ title, text, board, from, textFirst: true, ...(vars ? { vars } : {}) });
export const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10].find((f) => f * p >= v - 1e-9) * p; };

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
export const ticks = (...values) => [...new Set(values)].map(tick);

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
      KROK('Co máš v zadání a co hledáme', `Na trhu je jedna velká firma, která určuje cenu, a pár malých. V zadání jsou jen tři vzorce, žádná jiná čísla nedostaneš. Hledáme: a) kolik kusů má velká firma vyrobit a za kolik je prodávat, b) kolik vydělá, c) kolik prodají malé firmy, d) kolik zákazníci ušetřili, e) jak reagují na zdražení.`,
        [line(`P=${cz(A)}-${cz(B)}Q`), line(`P=${cz(a)}-${cz(b)}q`), line(`TC=${cz(F)}+${cz(c)}q`)],
        [[cz(A), '1. vzorec (celý trh): cena, při které nekoupí nikdo'], [cz(B), '1. vzorec: o tolik klesne cena za každý další kus na trhu'],
          [cz(a), '2. vzorec (jen velká firma): její nejvyšší cena'], [cz(b), '2. vzorec: o tolik musí zlevnit za každý svůj další kus'],
          [cz(F), '3. vzorec (náklady): zaplatí vždy, i když nic nevyrobí'], [cz(c), '3. vzorec: tolik zaplatí za každý vyrobený kus']],
        [['P', 'cena jednoho kusu'], ['Q', 'kolik kusů se koupí na celém trhu'], ['q', 'kolik kusů vyrobí velká firma'], ['TC', 'všechny náklady velké firmy']]),
      KROK('Kolik ji stojí vyrobit jeden kus navíc', `Vezmi vzorec nákladů (3. vzorec). Pravidlo: číslo, které stojí samo, škrtni. U čísla s q smaž to q a číslo nech. Co zbude, je cena jednoho kusu navíc.`,
        [line(`TC=${cz(F)}+${cz(c)}q`), result(`MC=${cz(c)}`)],
        [[cz(F), 'ze zadání, stojí samo, proto se škrtá'], [cz(c), 'ze zadání, stojí u q, proto zůstává']]),
      KROK('Kolik peněz přinese jeden kus navíc', `Vezmi poptávku po velké firmě (2. vzorec, ne ten tržní). Pravidlo: první číslo opiš a číslo u q vynásob dvěma.`,
        [line(`P=${cz(a)}-${cz(b)}q`), line(`2\\cdot ${cz(b)}=${cz(2 * b)}`), result(`MR=${cz(a)}-${cz(2 * b)}q`)],
        [[cz(a), 'ze zadání (2. vzorec), jen se opíše'], [cz(b), 'ze zadání (2. vzorec), číslo u q'], ['2', 'pravidlo: číslo u q se vždy násobí dvěma']]),
      KROK('a) Kolik má vyrobit', `Firma přidává kusy, dokud jeden kus přinese víc, než stojí. Nejlepší je, když se to rovná: výsledek z kroku 3 polož rovný výsledku z kroku 2. Pak osamostatni q: číslo bez q přehoď na druhou stranu (odečti ho) a vyděl číslem u q.`,
        [line(`${cz(a)}-${cz(2 * b)}q=${cz(c)}`), line(`${cz(2 * b)}q=${cz(a)}-${cz(c)}`), line(`${cz(2 * b)}q=${cz(a - c)}`), result(`q=${cz(a - c)}:${cz(2 * b)}=${cz(s.q)}`)],
        [[cz(a), 'krok 3'], [cz(2 * b), 'krok 3'], [cz(c), 'krok 2: kolik stojí jeden kus navíc']]),
      KROK('a) Za kolik je bude prodávat', `Počet kusů, který právě vyšel, dosaď místo q do poptávky po velké firmě (2. vzorec).`,
        [line(`P=${cz(a)}-${cz(b)}\\cdot ${cz(s.q)}`), line(`${cz(b)}\\cdot ${cz(s.q)}=${cz(b * s.q)}`), result(`P=${cz(a)}-${cz(b * s.q)}=${cz(s.P)}`)],
        [[cz(a), 'ze zadání (2. vzorec)'], [cz(b), 'ze zadání (2. vzorec)'], [cz(s.q), 'krok 4: počet kusů']]),
      KROK('b) Kolik v průměru stojí jeden kus', `Spočítej všechny náklady pro tolik kusů, kolik vyšlo (dosaď do 3. vzorce), a vyděl je počtem kusů.`,
        [line(`TC=${cz(F)}+${cz(c)}\\cdot ${cz(s.q)}=${cz(F + c * s.q)}`), result(`AC=${cz(F + c * s.q)}:${cz(s.q)}=${cz(s.AC)}`)],
        [[cz(F), 'ze zadání (3. vzorec)'], [cz(c), 'ze zadání (3. vzorec)'], [cz(s.q), 'krok 4: počet kusů']]),
      KROK('b) Kolik vydělá', `Na jednom kusu vydělá cenu minus průměrný náklad. To vynásob počtem kusů.`,
        [line(`${cz(s.P)}-${cz(s.AC)}=${cz(s.P - s.AC)}`), result(`\\pi=${cz(s.P - s.AC)}\\cdot ${cz(s.q)}=${cz(s.profit)}`)],
        [[cz(s.P), 'krok 5: cena'], [cz(s.AC), 'krok 6: náklad na jeden kus'], [cz(s.q), 'krok 4: počet kusů']]),
      KROK('c) Kolik se koupí na celém trhu', `Malé firmy prodávají za stejnou cenu jako velká. Dosaď tu cenu do tržní poptávky (1. vzorec) místo P a osamostatni Q.`,
        [line(`${cz(s.P)}=${cz(A)}-${cz(B)}Q`), line(`${cz(B)}Q=${cz(A)}-${cz(s.P)}`), line(`${cz(B)}Q=${cz(A - s.P)}`), result(`Q=${cz(A - s.P)}:${cz(B)}=${cz(s.QT)}`)],
        [[cz(s.P), 'krok 5: cena'], [cz(A), 'ze zadání (1. vzorec)'], [cz(B), 'ze zadání (1. vzorec)']],
        [['Q_T', 'kolik se koupí na celém trhu']]),
      KROK('c) Kolik z toho prodají malé firmy', `Od všeho, co se na trhu koupí, odečti, co prodala velká firma. Zbytek patří malým (konkurenční lem).`,
        [result(`q_{KL}=${cz(s.QT)}-${cz(s.q)}=${cz(s.lem)}`)],
        [[cz(s.QT), 'krok 8: celý trh'], [cz(s.q), 'krok 4: velká firma']]),
      KROK('d) Kolik zákazníci ušetřili', `Spousta lidí by zaplatila i víc, než je cena. V grafu je to trojúhelník, takže: výška krát základna, děleno dvěma.`,
        [line(`${cz(A)}-${cz(s.P)}=${cz(A - s.P)}`), line(`${cz(A - s.P)}\\cdot ${cz(s.QT)}=${cz((A - s.P) * s.QT)}`), result(`CS=${cz((A - s.P) * s.QT)}:2=${cz(s.CS)}`)],
        [[cz(A), 'ze zadání (1. vzorec): cena, při které nekoupí nikdo'], [cz(s.P), 'krok 5: cena'], [cz(s.QT), 'krok 8: prodané kusy (základna)'], ['2', 'obsah trojúhelníku se dělí dvěma']]),
      KROK('e) Jak moc lidé reagují na zdražení', `Vzorec se naučit nazpaměť: jedna děleno číslem u Q, krát cena děleno množstvím. Mínus se nepíše. Vyšlo ${czText(Math.round(s.E * 100) / 100)}, to je ${s.E < 1 ? 'méně než 1: poptávka je nepružná, na zdražení lidé reagují málo' : s.E > 1 ? 'více než 1: poptávka je pružná, na zdražení lidé reagují silně' : 'přesně 1: poptávka je jednotkově pružná'}.`,
        [result(`E=\\frac{1}{${cz(B)}}\\cdot\\frac{${cz(s.P)}}{${cz(s.QT)}}\\doteq ${cz(Math.round(s.E * 100) / 100)}`)],
        [['1', 'patří do vzorce'], [cz(B), 'ze zadání (1. vzorec): číslo u Q'], [cz(s.P), 'krok 5: cena'], [cz(s.QT), 'krok 8: množství na trhu']]),
      STEP('f) Graf', `Postup kreslení: 1) tržní poptávka z ${czText(A)} do ${czText(A / B)} (${czText(A)} : ${czText(B)}, tedy první číslo děleno číslem u Q; tam je cena nula), 2) poptávka po dominantní firmě z ${czText(a)} do ${czText(a / b)} (${czText(a)} : ${czText(b)}, tedy první číslo děleno číslem u q), 3) MR ze stejného bodu ${czText(a)} do poloviny, tedy ${czText(a / (2 * b))}, 4) vodorovná MC na ${czText(c)}. Z průsečíku MR a MC jdeme nahoru na poptávku po firmě (q = ${czText(s.q)}, cena ${czText(s.P)}). Při stejné ceně leží na tržní poptávce QT = ${czText(s.QT)}. Nezapomeň vyznačit: AC = ${czText(Math.round(s.AC * 100) / 100)} a obdélník zisku, konkurenční lem mezi q a QT, trojúhelník CS pod tržní poptávkou nad cenou.`, null, graph),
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
  id: 'dominantni-test', title: 'Z testu 8: oligopol s dominantní firmou (14 b)', exam: { slot: 8, points: 14 },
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
    id: 'faktor-test', topic: 'faktory', type: 'faktor-test', seed: 0, part: 'zapocet', points: 5,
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
      KROK('Co máš v zadání a co hledáme', `Hledáme, kolik lidí najmout (L). V zadání jsou jen tyhle věci, všechno další se spočítá z nich.`,
        [line(`Q=${cz(m)}L-${cz(n)}L^2`), line(`P_Q=${cz(price)}`), line(`P_L=${cz(w)}`), line(`L=\\,?`)],
        [[cz(m), 'zadání: číslo u L'], [cz(n), 'zadání: číslo u L na druhou'], [cz(price), 'zadání: za tolik prodáš jeden výrobek'], [cz(w), 'zadání: tolik stojí jeden pracovník (mzda)']],
        [['Q', 'kolik výrobků udělá L lidí'], ['L', 'počet pracovníků'], ['P_Q', 'cena výrobku'], ['P_L', 'mzda']]),
      KROK('Kolik kusů navíc udělá další pracovník', `Uprav vzorec Q podle pravidla: u L to L smaž a číslo nech. U L na druhou číslo vynásob dvěma a malou dvojku smaž (L zůstane).`,
        [line(`Q=${cz(m)}L-${cz(n)}L^2`), line(`2\\cdot ${cz(n)}=${cz(2 * n)}`), result(`MP=${cz(m)}-${cz(2 * n)}L`)],
        [[cz(m), 'ze zadání, jen se opíše bez L'], [cz(n), 'ze zadání, číslo u L na druhou'], ['2', 'pravidlo: u L na druhou se násobí dvěma']]),
      KROK('Kolik peněz tím přinese', `Výrobky navíc prodáš. Obě čísla z minulého kroku vynásob cenou výrobku.`,
        [line(`${cz(m)}\\cdot ${cz(price)}=${cz(mrp0)}`), line(`${cz(2 * n)}\\cdot ${cz(price)}=${cz(slope)}`), result(`MRP=${cz(mrp0)}-${cz(slope)}L`)],
        [[cz(m), 'krok 2'], [cz(2 * n), 'krok 2'], [cz(price), 'zadání: cena výrobku']]),
      KROK('Porovnej se mzdou a máš výsledek', `Najímáš, dokud pracovník vydělá aspoň tolik, kolik stojí. Polož to rovné mzdě a osamostatni L: číslo bez L přehoď na druhou stranu a vyděl číslem u L.`,
        [line(`${cz(mrp0)}-${cz(slope)}L=${cz(w)}`), line(`${cz(slope)}L=${cz(mrp0)}-${cz(w)}`), line(`${cz(slope)}L=${cz(mrp0 - w)}`), result(`L=${cz(mrp0 - w)}:${cz(slope)}=${cz(L)}`)],
        [[cz(mrp0), 'krok 3'], [cz(slope), 'krok 3'], [cz(w), 'zadání: mzda']]),
      STEP('Graf', `Na svislou osu patří w (cena práce), na vodorovnou L. MRP = D je přímka. Začíná nahoře na ${czText(mrp0)} (to je číslo bez L ve vzorci MRP). Dole končí tam, kde je MRP nula: ${czText(mrp0)} − ${czText(slope)}L = 0, tedy L = ${czText(mrp0)} : ${czText(slope)} = ${czText(Math.round((mrp0 / slope) * 100) / 100)} (${czText(slope)} je číslo u L ve vzorci MRP). MFC je vodorovná na úrovni ${czText(w)}. Z jejich průsečíku vedeme kolmici na osu a popíšeme optimum L = ${czText(L)}.`, null, graph),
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
    if (!Number.isInteger(m) || k < 0.25 * m) continue; // optimum nesmí ležet těsně u konce čáry MRP, graf by byl nečitelný
    return buildFaktor({ m, n, price, w: price * k });
  }
  return buildFaktor({ m: 300, n: 0.5, price: 10, w: 500 });
}

export const faktorTest = {
  id: 'faktor-test', title: 'Z testu 3: optimum výrobního faktoru (5 b)', exam: { slot: 3, points: 5 },
  generate: (rng) => genFaktor(rng), solve: (d) => buildFaktor(d),
};
