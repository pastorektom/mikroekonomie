// Ostatní úlohy zápočtového testu (stavba podle testu z minulého roku, který vyučující prošel na přípravné
// přednášce). Čísla se generují, zadání jsou vlastními slovy a postup odpovídá tomu na tabuli.
// exam.slot = pořadí úlohy v testu, exam.points = její body.
import { int, pick, cz, czText, line, result, inverseMarketViz, shuffle } from './lib.js';
import { STEP, KROK, nice, ticks } from './test-priklady.js';

const problem = (type, topic, points, data, over) => ({
  id: type, topic, type, seed: 0, part: 'zapocet', points, data, ...over,
});
const round2 = (v) => Math.round(v * 100) / 100;

// ---------- 1) posuny nabídky a poptávky ----------
const SHIFTS = [
  { id: 's-vlevo', text: 'Nabídka S doleva: cena roste, množství klesá' },
  { id: 's-vpravo', text: 'Nabídka S doprava: cena klesá, množství roste' },
  { id: 'd-vlevo', text: 'Poptávka D doleva: cena klesá, množství klesá' },
  { id: 'd-vpravo', text: 'Poptávka D doprava: cena roste, množství roste' },
];
const EVENTS = {
  dovoz: ['stát omezil dovoz statku X ze zahraničí', 's-vlevo', 'Dovoz je součást toho, co se na trhu prodává. Prodává se toho méně.'],
  dotace: ['stát začal dotovat výrobce statku X', 's-vpravo', 'Výrobcům se vyrábí levněji, takže nabídnou víc.'],
  'surovina-dolu': ['zlevnila surovina, ze které se statek X vyrábí', 's-vpravo', 'Vyrábět je levnější, takže výrobci nabídnou víc.'],
  'surovina-nahoru': ['zdražila surovina, ze které se statek X vyrábí', 's-vlevo', 'Vyrábět je dražší, takže výrobci nabídnou méně.'],
  technologie: ['výrobci statku X začali používat úspornější technologii', 's-vpravo', 'Vyrábět je levnější, takže výrobci nabídnou víc.'],
  'substitut-dolu': ['zlevnil statek Y, který lidé berou jako náhradu statku X (substitut)', 'd-vlevo', 'Lidé raději koupí levnější náhradu, statek X chtějí méně.'],
  'substitut-nahoru': ['zdražil statek Y, který lidé berou jako náhradu statku X (substitut)', 'd-vpravo', 'Náhrada je drahá, lidé se vrací ke statku X.'],
  'komplement-nahoru': ['zdražil statek Z, který se používá spolu se statkem X (komplement)', 'd-vlevo', 'Dvojice dohromady je dražší, lidé chtějí méně obojího.'],
  mzdy: ['výrazně vzrostly mzdy lidí, kteří statek X vyrábějí', 's-vlevo', 'Vyrábět je dražší, takže výrobci nabídnou méně.'],
  producenti: ['na trh vstoupili noví významní výrobci statku X', 's-vpravo', 'Prodávajících je víc, takže se nabízí víc.'],
  'komplement-dolu': ['zlevnil statek Z, který se používá spolu se statkem X (komplement)', 'd-vpravo', 'Dvojice dohromady je levnější, lidé chtějí víc obojího.'],
  duchod: ['lidem vzrostly příjmy a statek X je normální statek', 'd-vpravo', 'Lidé mají víc peněz, chtějí kupovat víc.'],
};

function shiftViz(answer) {
  const m = { A: 10, B: 1, C: 2, D: 1 };
  const supply = answer.startsWith('s');
  const move = answer.endsWith('vpravo') ? 2 : -2;
  const next = supply ? { ...m, C: m.C - move } : { ...m, A: m.A + move };
  const Q = (next.A - next.C) / (next.B + next.D);
  const Q0 = (m.A - m.C) / (m.B + m.D);
  return inverseMarketViz(m, {
    curves: [supply
      ? { expr: `${next.C} + x`, label: "S'", color: 'accent', dashed: true }
      : { expr: `${next.A} - x`, label: "D'", color: 'accent', dashed: true }],
    points: [{ x: Q0, y: m.A - Q0, label: 'E', guides: true }, { x: Q, y: next.A - Q, label: "E'", guides: true }],
    alt: SHIFTS.find((s) => s.id === answer).text,
  });
}

function buildPosun({ events }) {
  const list = events.map((id) => EVENTS[id]);
  const letters = ['a', 'b', 'c'];
  return problem('posun-test', 'trh', 6, { events }, {
    task: `Jak se změní rovnováha na trhu statku X? ${list.map(([text], i) => `${letters[i]}) ${text}.`).join(' ')} U každé situace vyber správný posun a na tabuli si nakresli graf.`,
    answerSpec: { kind: 'parts', reference: list.map(([, ans]) => shiftViz(ans)), value: list.map(([, ans], i) => ({ id: letters[i], label: `${letters[i]}) ${list[i][0]}`, value: ans, options: SHIFTS })) },
    conclusion: list.map(([, ans], i) => `${letters[i]}) ${SHIFTS.find((s) => s.id === ans).text}`).join('; '),
    solution: [
      { title: 'Co máš v zadání a co hledáme', textFirst: true, board: [line('S\ \text{= nabídka (prodejci)}'), line('D\ \text{= poptávka (kupující)}')], text: 'Žádná čísla tu nejsou. U každé situace hledáme dvě věci: která čára se pohne (S = prodejci, D = kupující) a kam. Doprava znamená „je toho víc“, doleva „je toho méně“.' },
      ...list.flatMap(([text, ans, why], i) => {
        const supply = ans.startsWith('s');
        const right = ans.endsWith('vpravo');
        return [{ title: `${letters[i]}) ${text}`, textFirst: true, viz: shiftViz(ans), text: `Koho se to týká? ${supply ? 'Prodejců, takže se hýbe nabídka S.' : 'Kupujících, takže se hýbe poptávka D.'} ${why} Proto ${supply ? 'S' : 'D'} posuneš ${right ? 'doprava' : 'doleva'}. Nový průsečík ukazuje, že ${SHIFTS.find((s) => s.id === ans).text.split(': ')[1]}.` }];
      }),
      { title: 'Shrnutí', textFirst: true, text: 'Šipka doprava znamená, že se křivka posune doprava, šipka doleva doleva. Do testu ke každé situaci nakresli graf: původní S a D, novou čáru s čárkou a oba průsečíky.', board: list.map(([, ans], i) => result(`\text{${letters[i]}) }${ans[0].toUpperCase()}\ ${ans.endsWith('vpravo') ? '\rightarrow' : '\leftarrow'}`)) },
    ],
  });
}

export const posunTest = {
  id: 'posun-test', title: 'Z testu 1: posun nabídky a poptávky (6 b)', exam: { slot: 1, points: 6 },
  generate: (rng) => {
    const keys = shuffle(rng, Object.keys(EVENTS));
    const chosen = [];
    for (const k of keys) {
      if (chosen.every((c) => EVENTS[c][1] !== EVENTS[k][1])) chosen.push(k);
      if (chosen.length === 3) break;
    }
    return buildPosun({ events: chosen });
  },
  solve: buildPosun,
};

// ---------- 2) výdaje a elasticita ----------
function buildElasticita({ a, b, Q }) {
  const P = (a - Q) / b;
  const TR = P * Q;
  const E = round2(b * (P / Q));
  return problem('elasticita-test', 'spotrebitel', 4, { a, b, Q }, {
    promptTex: `Q=${cz(a)}-${cz(b)}P`,
    task: `Poptávka po statku je dána vzorcem níže. a) Jak velké jsou celkové výdaje spotřebitelů, když koupí ${czText(Q)} kusů? b) Jaká je cenová elasticita poptávky při ${czText(Q)} prodaných kusech?`,
    answerSpec: { kind: 'parts', value: [
      { id: 'P', label: 'a) Cena P', value: P },
      { id: 'TR', label: 'a) Celkové výdaje TR', value: TR },
      { id: 'E', label: 'b) Elasticita (bez mínusu)', value: E, tol: 0.02, abs: true },
    ] },
    conclusion: `P = ${czText(P)}, TR = ${czText(TR)}, elasticita ${czText(E)}.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Máš jeden vzorec poptávky a počet prodaných kusů. Hledáme, kolik peněz lidé celkem utratí a jak moc reagují na zdražení.',
        [line(`Q=${cz(a)}-${cz(b)}P`), line(`Q=${cz(Q)}`)],
        [[cz(a), 'ze zadání (vzorec)'], [cz(b), 'ze zadání: číslo u P (směrnice)'], [cz(Q), 'ze zadání: počet prodaných kusů']],
        [['Q', 'počet kusů'], ['P', 'cena jednoho kusu']]),
      KROK('a) Za jakou cenu se to prodá', 'Počet kusů dosaď do vzorce místo Q. Pak osamostatni P: čísla bez P dej na jednu stranu a vyděl číslem u P.',
        [line(`${cz(Q)}=${cz(a)}-${cz(b)}P`), line(`${cz(b)}P=${cz(a)}-${cz(Q)}`), line(`${cz(b)}P=${cz(a - Q)}`), result(`P=${cz(a - Q)}:${cz(b)}=${cz(P)}`)],
        [[cz(Q), 'ze zadání'], [cz(a), 'ze zadání'], [cz(b), 'ze zadání']]),
      KROK('a) Kolik lidé celkem utratí', 'Cena krát počet kusů.',
        [result(`TR=${cz(P)}\\cdot ${cz(Q)}=${cz(TR)}`)],
        [[cz(P), 'krok 2: cena'], [cz(Q), 'ze zadání: počet kusů']]),
      KROK('b) Jak moc reagují na zdražení', `Vzorec: číslo u P ze zadání krát cena děleno množstvím, mínus se nepíše. Pozor: tohle platí, když zadání začíná „Q =“. Kdyby začínalo „P =“, napíšeš jedna děleno tím číslem. Vyšlo ${czText(E)}, tedy poptávka je ${E > 1 ? 'pružná (víc než 1)' : E < 1 ? 'nepružná (méně než 1)' : 'jednotkově pružná'}.`,
        [result(`E=${cz(b)}\\cdot\\frac{${cz(P)}}{${cz(Q)}}=${cz(E)}`)],
        [[cz(b), 'ze zadání: číslo u P'], [cz(P), 'krok 2: cena'], [cz(Q), 'ze zadání: počet kusů']]),
    ],
  });
}

export const elasticitaTest = {
  id: 'elasticita-test', title: 'Z testu 2: výdaje a elasticita (4 b)', exam: { slot: 2, points: 4 },
  generate: (rng) => {
    const b = pick(rng, [2, 4, 5]);
    const E = pick(rng, [0.5, 1.5, 2, 3, 4]);
    const Q = 100 * int(rng, 1, 6) * 2;
    const P = (E * Q) / b;
    return buildElasticita({ a: Q + b * P, b, Q });
  },
  solve: buildElasticita,
};

// ---------- 4) chybějící údaj v tabulce nákladů ----------
// Tabulka má sloupce Q, FC, VC, TC, MC, AC, AFC, AVC a řádky Q = 1 až 4. Zadané jsou tři čísla a X je v kterékoli
// jiné buňce. Aplikace vylosuje celou správnou tabulku, vybere X a tři zadaná čísla, ze kterých jde X dopočítat,
// a postup se složí z kroků, které k X skutečně vedou.
const COLS = ['FC', 'VC', 'TC', 'MC', 'AC', 'AFC', 'AVC'];
const ROWS = [1, 2, 3, 4];
const ck = ([c, q]) => (c === 'FC' ? 'FC' : `${c}${q}`); // FC je v celé tabulce jedno číslo
const texLabel = ([c, q]) => (c === 'FC' ? 'FC' : `${c}_{${q}}`);
const textLabel = ([c, q]) => (c === 'FC' ? 'FC (stálé náklady)' : `${c} při Q = ${q}`);

// Vztahy mezi buňkami: out vznikne z ins operací k (times, over, plus, minus, same); n je počet kusů.
const RULES = [];
for (const q of ROWS) {
  const R = (out, ins, k, why, n) => RULES.push({ out, ins, k, why, n });
  R(['AFC', q], [['FC', 1]], 'over', 'Stálé náklady na jeden kus: celkové stálé náklady vyděl počtem kusů.', q);
  R(['FC', 1], [['AFC', q]], 'times', '„Na jeden kus“ krát počet kusů dá celek. Stálé náklady jsou ve všech řádcích stejné.', q);
  R(['AVC', q], [['VC', q]], 'over', 'Proměnlivé náklady na jeden kus: celkové proměnlivé náklady vyděl počtem kusů.', q);
  R(['VC', q], [['AVC', q]], 'times', '„Na jeden kus“ krát počet kusů dá celek.', q);
  R(['AC', q], [['TC', q]], 'over', 'Celkový náklad na jeden kus: všechny náklady vyděl počtem kusů.', q);
  R(['TC', q], [['AC', q]], 'times', '„Na jeden kus“ krát počet kusů dá celek.', q);
  R(['TC', q], [['FC', 1], ['VC', q]], 'plus', 'Celkové náklady jsou stálé plus proměnlivé.');
  R(['VC', q], [['TC', q], ['FC', 1]], 'minus', 'Od celkových nákladů odečti stálé, zbyde proměnlivá část.');
  R(['FC', 1], [['TC', q], ['VC', q]], 'minus', 'Od celkových nákladů odečti proměnlivé, zbydou stálé (ve všech řádcích stejné).');
  if (q > 1) {
    R(['MC', q], [['VC', q], ['VC', q - 1]], 'minus', 'Stálé náklady se nemění, takže o kolik vzrostly proměnlivé náklady, o tolik vzrostly i celkové. To je mezní náklad.');
    R(['VC', q], [['VC', q - 1], ['MC', q]], 'plus', 'Další kus zdražil výrobu přesně o MC, takže ho přičti k proměnlivým nákladům o řádek výš.');
  }
  if (q === 1) {
    R(['MC', 1], [['VC', 1]], 'same', 'U prvního kusu je mezní náklad celý proměnlivý náklad, protože stálé se platí i bez výroby.');
    R(['VC', 1], [['MC', 1]], 'same', 'U prvního kusu se mezní náklad rovná proměnlivým nákladům, protože stálé se platí i bez výroby.');
  } else {
    R(['MC', q], [['TC', q], ['TC', q - 1]], 'minus', 'Mezní náklad je o kolik vzrostly celkové náklady oproti předchozímu řádku.');
    R(['TC', q], [['TC', q - 1], ['MC', q]], 'plus', 'Další kus zdražil výrobu přesně o MC, takže ho přičti k nákladům o řádek výš.');
    R(['TC', q - 1], [['TC', q], ['MC', q]], 'minus', 'Mezní náklad je rozdíl mezi dvěma řádky, takže od celkových nákladů odečti MC a máš řádek výš.');
  }
}
const apply = (r, v) => {
  const [a, b] = v;
  return { times: a * r.n, over: a / r.n, plus: a + b, minus: a - b, same: a }[r.k];
};

// Z daných buněk dopočítává, dokud nezná X. Vrací pořadí odvozených hodnot a jen ty, které k X vedou.
function derive(given, x) {
  const known = new Map(given.map(([c, q, v]) => [ck([c, q]), { value: v, given: true, cell: [c, q] }]));
  const order = [];
  for (let moved = true; moved && !known.has(ck(x));) {
    moved = false;
    for (const r of RULES) {
      if (known.has(ck(r.out)) || !r.ins.every((i) => known.has(ck(i)))) continue;
      const value = Math.round(apply(r, r.ins.map((i) => known.get(ck(i)).value)) * 1e6) / 1e6;
      known.set(ck(r.out), { value, rule: r, cell: r.out });
      order.push(ck(r.out));
      moved = true;
    }
  }
  if (!known.has(ck(x))) return null;
  const need = new Set();
  const mark = (key) => { if (need.has(key)) return; need.add(key); const e = known.get(key); e.rule?.ins.forEach((i) => mark(ck(i))); };
  mark(ck(x));
  return { known, chain: order.filter((k) => need.has(k)), used: [...need] };
}

function buildNaklady({ given, x }) {
  const d = derive(given, x);
  const X = d.known.get(ck(x)).value;
  const givenAt = new Map(given.map(([c, q, v]) => [`${c}${q}`, v]));
  const cell = (c, q) => (c === x[0] && q === x[1] ? 'X' : givenAt.has(`${c}${q}`) ? cz(givenAt.get(`${c}${q}`)) : '');
  const rows = ROWS.map((q) => [String(q), ...COLS.map((c) => cell(c, q))].join(' & '));
  const step = new Map(d.chain.map((k, i) => [k, i + 2])); // číslo kroku, ve kterém se hodnota počítá
  const origin = (c) => {
    const e = d.known.get(ck(c));
    return e.given ? `tabulka: ${e.cell[0]}, řádek Q = ${e.cell[1]}` : `krok ${step.get(ck(c))}: ${textLabel(c)}`;
  };
  const names = [...new Set([...given.map(([c]) => c), x[0], ...d.chain.map((k) => d.known.get(k).cell[0])])];
  const DESC = { FC: 'stálé náklady (platí se vždy)', VC: 'proměnlivé náklady (rostou s počtem kusů)', TC: 'celkové náklady', MC: 'o kolik zdraží výroba dalším kusem', AC: 'celkový náklad na jeden kus', AFC: 'stálý náklad na jeden kus', AVC: 'proměnlivý náklad na jeden kus' };
  const steps = [
    KROK('Co máš v zadání a co hledáme', `Hledáme X, tedy ${DESC[x[0]]}${x[0] === 'FC' ? '' : ` při Q = ${x[1]}`}. V tabulce jsou jen tři čísla a z každého něco dopočítáš. Postupuj od toho, co znáš, k tomu, co hledáš.`,
      [...given.map(([c, q, v]) => line(`${texLabel([c, q])}=${cz(v)}`)), line('X=\\,?')],
      given.map(([c, q, v]) => [cz(v), `tabulka: ${c}, řádek Q = ${q}`]),
      names.map((c) => [c, DESC[c]])),
    ...d.chain.map((k) => {
      const e = d.known.get(k);
      const r = e.rule;
      const vals = r.ins.map((i) => d.known.get(ck(i)).value);
      const [a, b] = vals;
      const body = { times: `${texLabel(r.out)}=${cz(a)}\\cdot ${cz(r.n)}`, over: `${texLabel(r.out)}=${cz(a)}:${cz(r.n)}`, plus: `${texLabel(r.out)}=${cz(a)}+${cz(b)}`, minus: `${texLabel(r.out)}=${cz(a)}-${cz(b)}`, same: `${texLabel(r.out)}=${cz(a)}` }[r.k];
      const from = r.ins.map((i, j) => [cz(vals[j]), origin(i)]);
      if (r.n) from.push([cz(r.n), 'počet kusů v tom řádku (sloupec Q)']);
      const isX = k === ck(x);
      return KROK(isX ? `X: ${textLabel(r.out)}` : `Dopočítej ${textLabel(r.out)}`, r.why, [result(`${body}${r.k === 'same' ? '' : `=${cz(e.value)}`}`)], from);
    }),
  ];
  return problem('naklady-test', 'nabidka', 4, { given, x }, {
    task: `Doplňte chybějící údaj X v tabulce nákladů (sloupec ${x[0]}, řádek Q = ${x[1]}). Ostatní buňky jsou zadané jen částečně, zbytek dopočítejte.`,
    promptTex: `\\begin{array}{c|c|c|c|c|c|c|c} Q & FC & VC & TC & MC & AC & AFC & AVC \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`,
    answerSpec: { kind: 'parts', value: [{ id: 'X', label: `X (${x[0] === 'FC' ? 'FC' : `${x[0]} při Q = ${x[1]}`})`, value: X }] },
    conclusion: `X = ${czText(X)}.`,
    solution: steps,
  });
}

function randomTable(rng) {
  const mc = [5 * int(rng, 8, 16), 5 * int(rng, 4, 7), 5 * int(rng, 2, 3), 5 * int(rng, 3, 9)];
  const FC = 12 * int(rng, 3, 10);
  let vc = 0;
  const T = { FC };
  ROWS.forEach((q, i) => { vc += mc[i]; T[`VC${q}`] = vc; T[`TC${q}`] = FC + vc; T[`MC${q}`] = mc[i]; T[`AC${q}`] = (FC + vc) / q; T[`AFC${q}`] = FC / q; T[`AVC${q}`] = vc / q; });
  return T;
}

export const nakladyTest = {
  id: 'naklady-test', title: 'Z testu 4: údaj X v tabulce nákladů (4 b)', exam: { slot: 4, points: 4 },
  generate: (rng) => {
    const cells = COLS.flatMap((c) => (c === 'FC' ? [['FC', 1]] : ROWS.map((q) => [c, q])));
    for (let attempt = 0; attempt < 3000; attempt++) {
      const T = randomTable(rng);
      const x = pick(rng, cells);
      const others = shuffle(rng, cells.filter((c) => ck(c) !== ck(x)));
      const given = others.slice(0, 3).map(([c, q]) => [c, q, T[ck([c, q])]]);
      // zadaná čísla i všechno, co se z nich dopočítává, mají vyjít celá, jinak by úloha nešla spočítat zpaměti
      const d = derive(given, x);
      if (!d || d.used.length > 6 || d.chain.length < 2 || d.chain.length > 5) continue;
      if (!given.every(([c, q]) => d.used.includes(ck([c, q])))) continue;
      if (![...d.used, ...given.map(([c, q]) => ck([c, q]))].every((k) => Number.isInteger(d.known.get(k).value))) continue;
      const shownX = given.map(([c, q]) => ck([c, q]));
      if (shownX.includes(ck(x))) continue;
      return buildNaklady({ given, x });
    }
    return buildNaklady({ given: [['AFC', 2, 20], ['AVC', 3, 30], ['MC', 4, 20]], x: ['TC', 4] });
  },
  solve: buildNaklady,
};

// ---------- 5) vyrábět, nebo skončit ----------
const DECISIONS = [
  { id: 'zisk', text: 'Výroba se ziskem' },
  { id: 'ztrata', text: 'Výroba se ztrátou' },
  { id: 'konec', text: 'Ukončení výroby' },
];

function buildRozhodnuti({ lac, afc, avc, prices }) {
  const ac = afc + avc;
  const short = (p) => (p >= ac ? 'zisk' : p >= avc ? 'ztrata' : 'konec');
  const long = (p) => (p >= lac ? 'zisk' : 'konec');
  const parts = prices.flatMap((p, i) => [
    { id: `k${i}`, label: `Cena ${czText(p)} Kč, krátké období`, value: short(p), options: DECISIONS },
    { id: `d${i}`, label: `Cena ${czText(p)} Kč, dlouhé období`, value: long(p), options: DECISIONS },
  ]);
  const word = (id) => DECISIONS.find((x) => x.id === id).text.toLowerCase();
  return problem('rozhodnuti-test', 'dokonala-konkurence', 5, { lac, afc, avc, prices }, {
    task: `Dokonale konkurenční firma má v dlouhém období průměrné náklady ${czText(lac)} Kč/ks. V krátkém období má průměrné fixní náklady ${czText(afc)} Kč/ks a průměrné variabilní náklady ${czText(avc)} Kč/ks. Rozhodněte, co má firma dělat při cenách ${prices.map(czText).join(', ')} Kč.`,
    answerSpec: { kind: 'parts', value: parts },
    conclusion: prices.map((p) => `cena ${czText(p)}: krátce ${word(short(p))}, dlouhodobě ${word(long(p))}`).join('; '),
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Pro každou cenu hledáme, jestli firma vyrábí se ziskem, se ztrátou, nebo skončí. A to zvlášť krátkodobě a zvlášť dlouhodobě.',
        [line(`AFC=${cz(afc)}`), line(`AVC=${cz(avc)}`), line(`LAC=${cz(lac)}`)],
        [[cz(afc), 'zadání: fixní náklady na kus'], [cz(avc), 'zadání: variabilní náklady na kus'], [cz(lac), 'zadání: náklady na kus v dlouhém období']],
        [['AFC', 'stálý náklad na jeden kus (nájem apod.)'], ['AVC', 'proměnlivý náklad na kus (materiál apod.)'], ['LAC', 'náklad na kus v dlouhém období']]),
      KROK('Spočítej celý náklad na kus (krátké období)', 'Sečti oba náklady na kus. Tohle číslo v zadání není, musíš ho spočítat.',
        [result(`AC=${cz(afc)}+${cz(avc)}=${cz(ac)}`)],
        [[cz(afc), 'zadání'], [cz(avc), 'zadání']]),
      KROK('Pravidlo pro krátké období', `Porovnej cenu se dvěma čísly. Cena aspoň ${czText(ac)}: zisk. Cena mezi ${czText(avc)} a ${czText(ac)}: ztráta, ale vyrábí dál (zaplatí materiál a kousek nájmu). Cena pod ${czText(avc)}: skončí.`,
        prices.map((p) => line(`${cz(p)}${p >= ac ? '\\ge' : p >= avc ? `<${cz(ac)},\\ ${cz(p)}\\ge` : '<'}${p >= ac ? cz(ac) : cz(avc)}\\ \\Rightarrow\\ \\text{${word(short(p))}}`)),
        [...prices.map((p) => [cz(p), 'zadání: cena']), [cz(ac), 'krok 2: AC'], [cz(avc), 'zadání: AVC']]),
      KROK('Pravidlo pro dlouhé období', `Tady je jen jedno číslo, ${czText(lac)}. Cena aspoň tolik: vyrábí se ziskem. Cena pod ním: skončí. Sloupec „se ztrátou“ se v dlouhém období nikdy nezaškrtává.`,
        prices.map((p) => line(`${cz(p)}${p >= lac ? '\\ge' : '<'}${cz(lac)}\\ \\Rightarrow\\ \\text{${word(long(p))}}`)),
        [...prices.map((p) => [cz(p), 'zadání: cena']), [cz(lac), 'zadání: LAC']]),
    ],
  });
}

export const rozhodnutiTest = {
  id: 'rozhodnuti-test', title: 'Z testu 5: vyrábět, nebo skončit (5 b)', exam: { slot: 5, points: 5 },
  generate: (rng) => {
    const avc = 5 * int(rng, 6, 16);
    const afc = 5 * int(rng, 4, 10);
    const ac = avc + afc;
    // dlouhodobý náklad bývá v testu pod i nad krátkodobým; žádná cena se nesmí rovnat nákladu,
    // protože při rovnosti je zisk nulový a „výroba se ziskem“ by byla sporná odpověď
    const above = rng() < 0.5;
    const lac = above ? ac + 5 * int(rng, 2, 4) : ac - 5 * int(rng, 2, 3);
    const hi = Math.max(lac, ac) + 5 * int(rng, 1, 4);
    const mid = above ? ac + 5 : ac - 5;
    // nad krátkodobým nákladem bývá nejnižší cena i jen ztrátová (jako ve druhém testu)
    const lo = above && rng() < 0.5 ? ac - 5 * int(rng, 1, 3) : avc - 5 * int(rng, 1, 4);
    return buildRozhodnuti({ lac, afc, avc, prices: [hi, mid, lo] });
  },
  solve: buildRozhodnuti,
};

// ---------- 6) užitek ----------
function buildUzitek({ m, n, P, k }) {
  const s = 2 * n;
  const Qmax = m / s;
  const MU = P * k;
  const Q = (m - MU) / s;
  return problem('uzitek-test', 'spotrebitel', 6, { m, n, P, k }, {
    promptTex: `TU=${cz(m)}Q-${cz(n)}Q^2`,
    task: `Celkový užitek ze spotřeby statku je dán vzorcem níže. a) Napište rovnici mezního užitku. b) Od jaké spotřeby začne celkový užitek klesat? c) Statek stojí ${czText(P)} Kč a u ostatního zboží je poměr MU/P roven ${czText(k)}. Při jaké spotřebě spotřebitel maximalizuje užitek?`,
    answerSpec: { kind: 'parts', value: [
      { id: 'm', label: 'a) MU: číslo bez Q', value: m },
      { id: 's', label: 'a) MU: číslo u Q (bez mínusu)', value: s, abs: true },
      { id: 'Qmax', label: 'b) Od jakého Q užitek klesá', value: Qmax },
      { id: 'Q', label: 'c) Spotřeba, která maximalizuje užitek', value: Q },
    ] },
    conclusion: `MU = ${czText(m)} − ${czText(s)}Q, užitek klesá od Q = ${czText(Qmax)}, při ceně ${czText(P)} spotřebuje ${czText(Q)}.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Hledáme tři věci: vzorec pro užitek z dalšího kusu, od kolika kusů už radost klesá a kolik si koupit.',
        [line(`TU=${cz(m)}Q-${cz(n)}Q^2`), line(`P=${cz(P)}`), line(`\\frac{MU}{P}=${cz(k)}`)],
        [[cz(m), 'zadání: číslo u Q'], [cz(n), 'zadání: číslo u Q na druhou'], [cz(P), 'zadání: cena statku'], [cz(k), 'zadání: MU/P u ostatního zboží']],
        [['TU', 'celkový užitek (radost ze všech kusů)'], ['MU', 'mezní užitek (radost z dalšího kusu)'], ['Q', 'počet kusů']]),
      KROK('a) Rovnice mezního užitku', 'Pravidlo jako vždy: u Q to Q smaž a číslo nech. U Q na druhou číslo vynásob dvěma a malou dvojku smaž.',
        [line(`2\\cdot ${cz(n)}=${cz(s)}`), result(`MU=${cz(m)}-${cz(s)}Q`)],
        [[cz(n), 'zadání: číslo u Q na druhou'], ['2', 'pravidlo: násobí se dvěma'], [cz(m), 'zadání, jen se opíše bez Q']]),
      KROK('b) Od kdy užitek klesá', 'Užitek přestane růst, když další kus nepřinese nic, tedy MU je nula. Výsledek z kroku 2 polož rovný nule a osamostatni Q.',
        [line(`${cz(m)}-${cz(s)}Q=0`), line(`${cz(s)}Q=${cz(m)}`), result(`Q=${cz(m)}:${cz(s)}=${cz(Qmax)}`)],
        [[cz(m), 'krok 2'], [cz(s), 'krok 2'], ['0', 'pravidlo: u největšího užitku je MU nula']]),
      KROK('c) Jaký mezní užitek chci', 'Nejlíp nakupuješ, když koruna přinese u tohoto statku stejně jako u ostatních. MU děleno cenou se musí rovnat číslu ze zadání, takže MU = to číslo krát cena.',
        [result(`MU=${cz(k)}\\cdot ${cz(P)}=${cz(MU)}`)],
        [[cz(k), 'zadání: MU/P ostatních'], [cz(P), 'zadání: cena']]),
      KROK('c) Kolik kusů to je', 'Tento mezní užitek dosaď do rovnice z kroku 2 a osamostatni Q.',
        [line(`${cz(MU)}=${cz(m)}-${cz(s)}Q`), line(`${cz(s)}Q=${cz(m)}-${cz(MU)}`), line(`${cz(s)}Q=${cz(m - MU)}`), result(`Q=${cz(m - MU)}:${cz(s)}=${cz(Q)}`)],
        [[cz(MU), 'krok 4'], [cz(m), 'krok 2'], [cz(s), 'krok 2']]),
    ],
  });
}

export const uzitekTest = {
  id: 'uzitek-test', title: 'Z testu 6: mezní užitek (6 b)', exam: { slot: 6, points: 6 },
  generate: (rng) => {
    const n = pick(rng, [1, 2, 3, 4, 5]);
    const Qmax = 2 * int(rng, 5, 15);
    const m = 2 * n * Qmax;
    const P = pick(rng, [2, 4, 5]);
    // k·P = 2n·(Qmax − Q); Q volíme tak, aby k vyšlo celé
    const fits = Array.from({ length: Qmax - 1 }, (_, i) => i + 1).filter((Q) => (2 * n * (Qmax - Q)) % P === 0);
    const Q = pick(rng, fits);
    return buildUzitek({ m, n, P, k: (2 * n * (Qmax - Q)) / P });
  },
  solve: buildUzitek,
};

// ---------- 7) cenový strop a minimální cena ----------
// Vzorce bývají v testu „Q = …“ (poptávka Q = A − B·P, nabídka Q = C + D·P), ve cvičebnici i „P = …“
// (P = A − B·Q, P = C + D·Q). Strop je pod rovnovážnou cenou (převis poptávky), minimální cena nad ní
// (převis nabídky, který stát vykoupí).
function buildStrop({ form, A, B, C, D, strop, minimum }) {
  const isQ = form === 'Q';
  const floor = minimum !== undefined;
  const cena = floor ? minimum : strop;
  const k = (v) => (v === 1 ? '' : cz(v)); // číslo před písmenem: jedničku nepíšeme
  const kt = (v) => (v === 1 ? '' : czText(v));
  // rovnováha: Q-tvar dává nejdřív cenu, P-tvar nejdřív množství
  const first = round2((A - C) / (B + D));
  const second = round2(A - B * first);
  const Q = isQ ? second : first;
  const P = isQ ? first : second;
  const QD = round2(isQ ? A - B * cena : (A - cena) / B);
  const QS = round2(isQ ? C + D * cena : (cena - C) / D);
  const rozdil = Math.abs(QD - QS);
  const naklady = rozdil * cena;

  const v = isQ ? 'P' : 'Q'; // písmeno na pravé straně vzorců
  const left = isQ ? 'Q' : 'P';
  const demandTex = `${left}=${cz(A)}-${k(B)}${v}`;
  const supplyTex = `${left}=${cz(C)}+${k(D)}${v}`;
  const priceTex = floor ? 'P_{min}' : 'P_{max}';
  const zasah = floor ? 'minimální cena' : 'strop';
  const previs = floor ? 'převis nabídky (přebytek)' : 'převis poptávky (nedostatek)';

  // graf má cenu na svislé ose, proto se Q-tvar pro kreslení otočí
  const m = isQ ? { A: A / B, B: 1 / B, C: -C / D, D: 1 / D } : { A, B, C, D };
  const base = inverseMarketViz(m, {
    curves: [{ expr: `${cena}`, // popisek čáry stojí na jejím konci; když tam sahá bod, vynechá se
    label: Math.max(QD, QS) > 0.75 * (m.A / m.B) ? '' : floor ? 'min. P' : 'strop', color: 'accent' }],
    points: [{ x: Q, y: P, label: 'E', guides: true }, { x: QS, y: cena, guides: true }, { x: QD, y: cena, guides: true }],
    alt: `${floor ? 'Minimální cena nad rovnovážnou cenou' : 'Cenový strop pod rovnovážnou cenou'} a ${previs}`,
  });
  const maxQ = round2(m.A / m.B);
  // jako na tabuli: vyšrafovaný trojúhelník mezi cenovou čárou a bodem E, převis popsaný přímo na čáře
  const lines = { D: `${m.A} - ${m.B}*x`, S: `${m.C} + ${m.D}*x` };
  const [left_, right_] = floor ? [lines.D, lines.S] : [lines.S, lines.D];
  const od = Math.min(QD, QS); const po = Math.max(QD, QS);
  const graph = { ...base, data: { ...base.data,
    areas: [{ between: [`${cena}`, left_], from: od, to: Q, color: 'warn' }, { between: [`${cena}`, right_], from: Q, to: po, color: 'warn' }],
    spans: [{ from: od, to: po, y: cena, below: !floor, label: floor ? 'převis nabídky' : 'převis poptávky' }, { from: od, to: po }],
    xTicks: ticks(...[QD, Q, QS, maxQ].filter(Number.isInteger)), yTicks: ticks(...[round2(m.A), P, cena].filter(Number.isInteger)) } };

  const value = [
    { id: 'Q', label: 'a) Rovnovážné množství', value: Q },
    { id: 'P', label: 'a) Rovnovážná cena', value: P },
    { id: 'QD', label: `b) Poptávané množství při ceně ${czText(cena)}`, value: QD },
    { id: 'QS', label: `b) Nabízené množství při ceně ${czText(cena)}`, value: QS },
    { id: 'rozdil', label: `b) Velikost převisu ${floor ? 'nabídky' : 'poptávky'} (kusů)`, value: rozdil },
    ...(floor ? [{ id: 'naklady', label: 'b) Náklady vlády na výkup přebytku (Kč)', value: naklady }] : []),
  ];

  const fromTasks = [[cz(A), 'zadání: poptávka'], ...(B === 1 ? [] : [[cz(B), 'zadání: poptávka']]), [cz(C), 'zadání: nabídka'], ...(D === 1 ? [] : [[cz(D), 'zadání: nabídka']])];
  const oneNote = B === 1 || D === 1 ? ` Před samotným ${v} se jednička nepíše, ale počítá se s ní.` : '';
  const sumLine = `${cz(B)}+${cz(D)}=${cz(B + D)}`;
  const sumFrom = [[cz(B), B === 1 ? `zadání: u ${v} v poptávce nic není, to je 1` : 'zadání'], [cz(D), D === 1 ? `zadání: u ${v} v nabídce nic není, to je 1` : 'zadání']];
  const equal = KROK(isQ ? 'a) Rovnovážná cena' : 'a) Rovnovážné množství',
    `Rovnováha je tam, kde obě rovnice dávají stejné ${left}, takže pravé strany polož rovné. Pak: od čísla u poptávky odečti číslo u nabídky, sečti obě čísla u ${v} a první výsledek vyděl druhým.${oneNote}`,
    [line(`${cz(A)}-${k(B)}${v}=${cz(C)}+${k(D)}${v}`), line(`${cz(A)}-${cz(C)}=${cz(A - C)}`), line(sumLine), result(`${v}=${cz(A - C)}:${cz(B + D)}=${cz(first)}`)],
    [[cz(A), 'zadání'], [cz(C), 'zadání'], ...sumFrom]);
  const other = KROK(isQ ? 'a) Rovnovážné množství' : 'a) Rovnovážná cena', `${isQ ? 'Cenu' : 'Množství'} dosaď do poptávky.`,
    [result(`${left}=${cz(A)}-${B === 1 ? '' : `${cz(B)}\\cdot `}${cz(first)}=${cz(second)}`)],
    [[cz(A), 'zadání'], ...(B === 1 ? [] : [[cz(B), 'zadání']]), [cz(first), 'krok 2']]);

  // dosazení vládní ceny do jedné z rovnic
  const insert = (supply) => {
    const a = supply ? C : A;
    const b = supply ? D : B;
    const out = supply ? QS : QD;
    const name = supply ? 'Q_S' : 'Q_D';
    const sign = supply ? '+' : '-';
    const bFrom = b === 1 ? [] : [[cz(b), 'zadání']];
    if (isQ) {
      return [[result(`${name}=${cz(a)}${sign}${b === 1 ? '' : `${cz(b)}\\cdot `}${cz(cena)}=${cz(out)}`)],
        [[cz(cena), `zadání: ${zasah}`], [cz(a), 'zadání'], ...bFrom]];
    }
    const diff = supply ? cena - a : a - cena;
    const diffTex = supply ? `${cz(cena)}-${cz(a)}` : `${cz(a)}-${cz(cena)}`;
    return [[line(`${cz(cena)}=${cz(a)}${sign}${k(b)}Q`), line(`${k(b)}Q=${diffTex}`), result(`${name}=${cz(diff)}:${cz(b)}=${cz(out)}`)],
      [[cz(cena), `zadání: ${zasah}`], [cz(a), 'zadání'], [cz(b), b === 1 ? 'u Q nic není, to je 1' : 'zadání'], [cz(diff), supply ? `${czText(cena)} minus ${czText(a)}` : `${czText(a)} minus ${czText(cena)}`]]];
  };
  const intro = `${floor ? 'Minimální cena' : 'Strop'} ${czText(cena)} je ${floor ? 'nad rovnovážnou cenou' : 'pod rovnovážnou cenou'} ${czText(P)}, takže platí.`;

  const demandNote = isQ
    ? `Poptávka vede z ${czText(round2(m.A))} na svislé ose (cena, při které nikdo nekoupí: ${czText(A)} : ${czText(B)}) do ${czText(A)} na vodorovné (to je množství při nulové ceně). Nabídka začíná na vodorovné ose v ${czText(C)} (množství při nulové ceně) a stoupá.`
    : `Poptávka vede z ${czText(A)} na svislé ose (to je cena při nulovém množství) do ${czText(maxQ)} na vodorovné (cena nula: ${czText(A)} : ${czText(B)}, tedy první číslo děleno číslem u Q). Nabídka začíná v ${czText(C)} na svislé ose a stoupá.`;

  const steps = [
    KROK('Co máš v zadání a co hledáme', `Máš poptávku, nabídku a ${floor ? 'nejnižší' : 'nejvyšší'} povolenou cenu. Hledáme, kde by se trh ustálil sám a co udělá zákaz prodávat ${floor ? 'levněji' : 'dráž'}. Tady vzorce začínají „${left} =“.`,
      [line(demandTex), line(supplyTex), line(`${priceTex}=${cz(cena)}`)],
      [...fromTasks, [cz(cena), `zadání: ${floor ? 'nejnižší' : 'nejvyšší'} povolená cena`]],
      [['Q', 'počet kusů'], ['P', 'cena']]),
    equal,
    other,
    KROK('b) Kolik chtějí lidé koupit za vládní cenu', `${intro} Dosaď ji do poptávky místo P.`, ...insert(false)),
    KROK('b) Kolik jim výrobci nabídnou', 'Stejnou cenu dosaď i do nabídky.', ...insert(true)),
    KROK(floor ? 'b) Převis nabídky' : 'b) Převis poptávky',
      floor ? 'Vyrobí se víc, než lidé koupí: vznikne převis nabídky, tedy přebytek. Odečti menší množství od většího.' : 'Lidé chtějí víc, než se vyrobí: vznikne převis poptávky, tedy nedostatek. Odečti menší množství od většího.',
      [result(`${cz(Math.max(QD, QS))}-${cz(Math.min(QD, QS))}=${cz(rozdil)}`)],
      [[cz(QD), 'krok 4: poptávka'], [cz(QS), 'krok 5: nabídka']]),
    ...(floor ? [KROK('b) Kolik to bude stát vládu', 'Vláda vykoupí celý přebytek a za každý kus zaplatí minimální cenu.',
      [result(`${cz(rozdil)}\\cdot ${cz(cena)}=${cz(naklady)}`)],
      [[cz(rozdil), 'krok 6: přebytek'], [cz(cena), 'zadání: minimální cena']])] : []),
    STEP('c) Graf', `${demandNote} Rovnováha E je v množství ${czText(Q)} a ceně ${czText(P)}. ${floor ? 'Minimální cena' : 'Strop'} je vodorovná čára na ${czText(cena)}, ${floor ? 'nad' : 'pod'} bodem E. Kde čára protne D, je ${czText(QD)}, kde protne S, je ${czText(QS)}. Úsek mezi nimi je ${previs} ${czText(rozdil)} kusů, ten v testu vyznač a popiš.`, null, graph),
  ];

  const task = `Poptávka po statku X je $${demandTex}$ a nabídka $${supplyTex}$. Vláda stanovila ${floor ? 'minimální' : 'maximální'} cenu ${czText(cena)} Kč${floor ? ' a vykupuje celý vzniklý přebytek' : ''}. a) Spočtěte rovnovážné množství a cenu. b) K čemu opatření povede${floor ? ' a kolik bude vládu stát' : ''}? c) Znázorněte graficky na tabuli včetně ${floor ? 'převisu nabídky' : 'převisu poptávky'}.`;
  return problem('strop-test', 'trh', 6, { form: isQ ? 'Q' : 'P', A, B, C, D, ...(floor ? { minimum } : { strop }) }, {
    task,
    answerSpec: { kind: 'parts', reference: graph, value },
    conclusion: `Rovnováha Q = ${czText(Q)}, P = ${czText(P)}. Při ceně ${czText(cena)} chtějí koupit ${czText(QD)}, nabízí se ${czText(QS)}, ${previs} ${czText(rozdil)} kusů${floor ? `, vládu to stojí ${czText(naklady)} Kč` : ''}.`,
    solution: steps,
  });
}

// Vládní cena nesmí ležet těsně u rovnováhy, jinak se v grafu body a čísla slijí.
// (rozsahy os se zaokrouhlují nahoru, proto je v mezích rezerva)
const readable = (priceShare, qtyShare, lineShare) => priceShare >= 0.13 && qtyShare >= 0.22 && lineShare >= 0.27; // čára nesmí ležet ani u vodorovné osy

export const stropTest = {
  id: 'strop-test', title: 'Z testu 7: strop a minimální cena (6 b)', exam: { slot: 7, points: 6 },
  generate: (rng) => {
    const floor = rng() < 0.3;
    if (rng() < 0.75) { // tvar „Q =“ jako v testu
      const [B, D] = pick(rng, [[3, 1], [6, 4], [4, 2], [5, 5], [2, 3], [3, 2]]);
      for (let i = 0; i < 100; i++) {
        const P = 5 * int(rng, 6, 18);
        const C = 10 * int(rng, 1, 12);
        const Q = C + D * P;
        const A = Q + B * P;
        const gap = 5 * int(rng, 2, 12);
        const cena = floor ? P + gap : P - gap;
        const nabidka = C + D * cena;
        const poptavka = A - B * cena;
        if (cena <= 0 || poptavka <= 0 || nabidka <= 0 || !readable(gap / (A / B), (B + D) * gap / A, cena / (A / B))) continue;
        return buildStrop({ form: 'Q', A, B, C, D, ...(floor ? { minimum: cena } : { strop: cena }) });
      }
      return buildStrop({ form: 'Q', A: 150, B: 3, C: 10, D: 1, strop: 25 });
    }
    const [B, D] = pick(rng, [[6, 4], [4, 2], [5, 5], [2, 3], [3, 2], [4, 4]]);
    let lcm = B; // nejmenší společný násobek, ať obě množství při vládní ceně vyjdou celá
    while (lcm % D) lcm += B;
    for (let i = 0; i < 100; i++) {
      const Q = 10 * int(rng, 3, 8);
      const C = 50 * int(rng, 1, 4);
      const P = C + D * Q;
      const A = P + B * Q;
      const gap = lcm * int(rng, 1, 30);
      const cena = floor ? P + gap : P - gap;
      // obě množství při vládní ceně musí zůstat kladná
      if (cena <= C || cena >= A || !readable(gap / A, (gap / B + gap / D) / (A / B), cena / A)) continue;
      return buildStrop({ A, B, C, D, ...(floor ? { minimum: cena } : { strop: cena }) });
    }
    return buildStrop({ A: 600, B: 6, C: 100, D: 4, strop: 220 });
  },
  solve: buildStrop,
};

// ---------- navíc: dva vstupy a minimalizace nákladů (z přednášky před zápočtem) ----------
const ANO_NE = [{ id: 'ano', text: 'Ano, je splněno' }, { id: 'ne', text: 'Ne, není splněno' }];
const POSTUPY = [
  { id: 'vic-l', text: 'Používat víc práce a méně kapitálu' },
  { id: 'vic-k', text: 'Používat víc kapitálu a méně práce' },
  { id: 'nic', text: 'Nic neměnit, kombinace je nejlevnější' },
];

function buildVstupy({ Q, l, k }) {
  const TC = l.qty * l.price + k.qty * k.price;
  const rl = round2(l.mpp / l.price);
  const rk = round2(k.mpp / k.price);
  const rule = rl === rk ? 'ano' : 'ne';
  const postup = rl === rk ? 'nic' : rl > rk ? 'vic-l' : 'vic-k';
  const rec = POSTUPY.find((x) => x.id === postup).text.toLowerCase();
  const why = postup === 'nic'
    ? 'Obě koruny přinesou stejně, takže přesouváním peněz se nic neušetří.'
    : `Jedna koruna dá u ${postup === 'vic-l' ? 'práce' : 'kapitálu'} ${czText(Math.max(rl, rk))} výrobku, u ${postup === 'vic-l' ? 'kapitálu' : 'práce'} jen ${czText(Math.min(rl, rk))}. Peníze proto přesouvej k tomu, co dává víc, dokud se oba podíly nevyrovnají.`;
  return problem('vstupy-test', 'nabidka', 5, { Q, l, k }, {
    task: `Firma vyrábí ${czText(Q)} kusů pomocí práce (L) a kapitálu (K), údaje jsou v tabulce. a) Určete celkové výdaje na faktory (TC). b) Je splněno pravidlo minimalizace nákladů? c) O kolik se zvýší celkový fyzický produkt, když přidáme 1 jednotku kapitálu? d) Co firmě doporučíte, aby náklady minimalizovala?`,
    promptTex: `\\begin{array}{l|c|c} \\text{Vstup} & \\text{Práce (L)} & \\text{Kapitál (K)} \\\\ \\hline \\text{Použité množství} & ${cz(l.qty)} & ${cz(k.qty)} \\\\ \\text{Cena 1 jednotky (Kč)} & ${cz(l.price)} & ${cz(k.price)} \\\\ \\text{MPP vstupu} & ${cz(l.mpp)} & ${cz(k.mpp)} \\end{array}`,
    answerSpec: { kind: 'parts', value: [
      { id: 'TC', label: 'a) Celkové výdaje TC (Kč)', value: TC },
      { id: 'pravidlo', label: 'b) Pravidlo minimalizace nákladů', value: rule, options: ANO_NE },
      { id: 'TPP', label: 'c) O kolik kusů vzroste produkt', value: k.mpp },
      { id: 'postup', label: 'd) Doporučení', value: postup, options: POSTUPY },
    ] },
    conclusion: `TC = ${czText(TC)} Kč, pravidlo ${rule === 'ano' ? 'splněno je' : 'splněno není'}, produkt vzroste o ${czText(k.mpp)}, doporučení: ${rec}.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'V tabulce je pro práci i kapitál, kolik jich firma používá, kolik jeden stojí a kolik kusů přidá poslední z nich. Hledáme výdaje a jestli by to šlo levněji.',
        [line(`L=${cz(l.qty)},\\ P_L=${cz(l.price)},\\ MPP_L=${cz(l.mpp)}`), line(`K=${cz(k.qty)},\\ P_K=${cz(k.price)},\\ MPP_K=${cz(k.mpp)}`)],
        [[cz(l.qty), 'tabulka: množství práce'], [cz(l.price), 'tabulka: cena práce'], [cz(l.mpp), 'tabulka: MPP práce'], [cz(k.qty), 'tabulka: množství kapitálu'], [cz(k.price), 'tabulka: cena kapitálu'], [cz(k.mpp), 'tabulka: MPP kapitálu']],
        [['P', 'cena jedné jednotky vstupu'], ['MPP', 'o kolik kusů se vyrobí víc, když přidáš jednu jednotku vstupu']]),
      KROK('a) Celkové výdaje', 'U každého vstupu množství krát cena, pak sečti.',
        [line(`${cz(l.qty)}\\cdot ${cz(l.price)}=${cz(l.qty * l.price)}`), line(`${cz(k.qty)}\\cdot ${cz(k.price)}=${cz(k.qty * k.price)}`), result(`TC=${cz(l.qty * l.price)}+${cz(k.qty * k.price)}=${cz(TC)}`)],
        [[cz(l.qty), 'tabulka'], [cz(l.price), 'tabulka'], [cz(k.qty), 'tabulka'], [cz(k.price), 'tabulka']]),
      KROK('b) Pravidlo minimalizace nákladů', `Spočítej, kolik kusů přinese jedna koruna: MPP děleno cenou, zvlášť pro práci a zvlášť pro kapitál. Pravidlo platí, jen když vyjdou stejně. Tady ${rule === 'ano' ? 'vyšly stejně, takže splněno je' : 'vyšly různě, takže splněno není'}.`,
        [result(`MPP_L:P_L=${cz(l.mpp)}:${cz(l.price)}=${cz(rl)}`), result(`MPP_K:P_K=${cz(k.mpp)}:${cz(k.price)}=${cz(rk)}`)],
        [[cz(l.mpp), 'tabulka'], [cz(l.price), 'tabulka'], [cz(k.mpp), 'tabulka'], [cz(k.price), 'tabulka']]),
      KROK('c) Jedna jednotka kapitálu navíc', 'Nic se nepočítá: MPP kapitálu přesně říká, o kolik se vyrobí víc s jednou jednotkou navíc.',
        [result(`\\Delta TPP=MPP_K=${cz(k.mpp)}`)],
        [[cz(k.mpp), 'tabulka: MPP kapitálu']]),
      KROK('d) Doporučení', `${why} Do testu napiš: ${rec}.`,
        [result(`${cz(rl)}${rl > rk ? '>' : rl < rk ? '<' : '='}${cz(rk)}`)],
        [[cz(rl), 'krok 3: práce'], [cz(rk), 'krok 3: kapitál']]),
    ],
  });
}

export const vstupyTest = {
  id: 'vstupy-test', title: 'Z přednášky: dva vstupy a minimalizace nákladů',
  generate: (rng) => {
    const kind = pick(rng, ['vic-l', 'vic-k', 'nic']);
    for (let i = 0; i < 200; i++) {
      const pl = pick(rng, [5, 10, 20, 25, 50]);
      const pk = pick(rng, [5, 10, 20, 25, 50]);
      const mk = int(rng, 2, 20);
      const ml = kind === 'nic' ? (mk * pl) / pk : int(rng, 2, 20);
      if (!Number.isInteger(ml) || ml < 1 || pl === pk && kind === 'nic') continue;
      if (kind === 'vic-l' && !(ml * pk > mk * pl)) continue;
      if (kind === 'vic-k' && !(ml * pk < mk * pl)) continue;
      if (![ml / pl, mk / pk].every((x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9)) continue;
      return buildVstupy({ Q: 50 * int(rng, 1, 10), l: { qty: 5 * int(rng, 1, 8), price: pl, mpp: ml }, k: { qty: 5 * int(rng, 1, 8), price: pk, mpp: mk } });
    }
    return buildVstupy({ Q: 100, l: { qty: 20, price: 10, mpp: 8 }, k: { qty: 15, price: 20, mpp: 5 } });
  },
  solve: buildVstupy,
};

// ---------- 8) monopol ----------
function buildMonopol({ A, B, c, F }) {
  const Q = (A - c) / (2 * B);
  const P = A - B * Q;
  const TC = c * Q + F;
  const AC = TC / Q;
  const zisk = (P - AC) * Q;
  const CS = ((A - P) * Q) / 2;
  const E = round2((1 / B) * (P / Q));
  const graph = {
    kind: 'econ',
    data: {
      axes: { x: 'Q', y: 'P' }, domain: [0, nice(A / B)], range: [0, nice(A * 1.08)],
      curves: [
        { expr: `${A} - ${B}*x`, label: 'D = AR', color: 'blue', domain: [0, A / B], labelAt: (A * 0.2) / B },
        { expr: `${A} - ${2 * B}*x`, label: 'MR', color: 'accent', dashed: true, domain: [0, A / (2 * B)], labelAt: (A - 0.6 * c) / (2 * B) },
        { expr: `${c}`, label: 'MC', color: 'chalk' },
      ],
      points: [{ x: Q, y: P, guides: true }, { x: Q, y: AC, label: 'AC', guides: true }],
      areas: [
        { between: [`${A} - ${B}*x`, `${P}`], from: 0, to: Q, label: 'CS', color: 'blue' },
        { between: [`${P}`, `${AC}`], from: 0, to: Q, label: 'zisk', color: 'accent' },
      ],
      xTicks: ticks(Q, A / (2 * B), A / B),
      yTicks: ticks(A, P, round2(AC), c),
      alt: 'Monopol: poptávka, MR, MC, cena, množství, zisk a přebytek spotřebitele',
    },
  };
  return problem('monopol-test', 'nedokonala-konkurence', 14, { A, B, c, F }, {
    task: `Monopolní výrobce má náklady $TC=${cz(c)}Q+${cz(F)}$ a tržní poptávka je $P=${cz(A)}-${cz(B)}Q$. a) Určete množství a cenu, které maximalizují zisk. b) Spočtěte zisk. c) Spočtěte přebytek spotřebitele. d) Spočtěte cenovou elasticitu poptávky v tomto bodě. e) Řešte i graficky na tabuli.`,
    answerSpec: { kind: 'parts', reference: graph, value: [
      { id: 'Q', label: 'a) Množství Q', value: Q },
      { id: 'P', label: 'a) Cena P', value: P },
      { id: 'zisk', label: 'b) Zisk', value: zisk },
      { id: 'CS', label: 'c) Přebytek spotřebitele', value: CS },
      { id: 'E', label: 'd) Elasticita (bez mínusu)', value: E, tol: 0.02, abs: true },
    ] },
    conclusion: `Q = ${czText(Q)}, P = ${czText(P)}, zisk ${czText(zisk)}, CS ${czText(CS)}, elasticita ${czText(E)}.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Na trhu je jediný prodejce. Máš jeho náklady a poptávku. Hledáme, kolik vyrobit, za kolik prodávat, kolik vydělá, kolik ušetří zákazníci a jak reagují na zdražení.',
        [line(`TC=${cz(c)}Q+${cz(F)}`), line(`P=${cz(A)}-${cz(B)}Q`)],
        [[cz(c), 'zadání: náklad u Q'], [cz(F), 'zadání: stálý náklad'], [cz(A), 'zadání: poptávka'], [cz(B), 'zadání: poptávka, číslo u Q']],
        [['TC', 'všechny náklady'], ['P', 'cena'], ['Q', 'počet kusů']]),
      KROK('Kolik stojí další kus', 'Vezmi náklady: číslo, které stojí samo, škrtni, a u čísla s Q smaž Q.',
        [result(`MC=${cz(c)}`)],
        [[cz(c), 'zadání: číslo u Q']]),
      KROK('Kolik peněz přinese další kus', 'Vezmi poptávku: první číslo opiš a číslo u Q vynásob dvěma.',
        [line(`2\\cdot ${cz(B)}=${cz(2 * B)}`), result(`MR=${cz(A)}-${cz(2 * B)}Q`)],
        [[cz(B), 'zadání: číslo u Q'], ['2', 'pravidlo: násobí se dvěma'], [cz(A), 'zadání, jen se opíše']]),
      KROK('a) Kolik vyrobit', 'Nejlepší je, když další kus přinese přesně tolik, kolik stojí: MR polož rovné MC a osamostatni Q.',
        [line(`${cz(A)}-${cz(2 * B)}Q=${cz(c)}`), line(`${cz(2 * B)}Q=${cz(A)}-${cz(c)}`), line(`${cz(2 * B)}Q=${cz(A - c)}`), result(`Q=${cz(A - c)}:${cz(2 * B)}=${cz(Q)}`)],
        [[cz(A), 'krok 3'], [cz(2 * B), 'krok 3'], [cz(c), 'krok 2']]),
      KROK('a) Za kolik prodávat', 'Množství dosaď do poptávky (ne do MR).',
        [result(`P=${cz(A)}-${cz(B)}\\cdot ${cz(Q)}=${cz(P)}`)],
        [[cz(A), 'zadání'], [cz(B), 'zadání'], [cz(Q), 'krok 4']]),
      KROK('b) Náklad na jeden kus', 'Spočítej všechny náklady pro toto množství a vyděl počtem kusů.',
        [line(`TC=${cz(c)}\\cdot ${cz(Q)}+${cz(F)}=${cz(TC)}`), result(`AC=${cz(TC)}:${cz(Q)}=${cz(round2(AC))}`)],
        [[cz(c), 'zadání'], [cz(F), 'zadání'], [cz(Q), 'krok 4']]),
      KROK('b) Zisk', 'Na jednom kusu zbude cena minus náklad na kus. Vynásob počtem kusů.',
        [line(`${cz(P)}-${cz(round2(AC))}=${cz(round2(P - AC))}`), result(`\\pi=${cz(round2(P - AC))}\\cdot ${cz(Q)}=${cz(zisk)}`)],
        [[cz(P), 'krok 5'], [cz(round2(AC)), 'krok 6'], [cz(Q), 'krok 4']]),
      KROK('c) Přebytek spotřebitele', 'Trojúhelník nad cenou a pod poptávkou: výška krát základna, děleno dvěma.',
        [line(`${cz(A)}-${cz(P)}=${cz(A - P)}`), result(`CS=\\frac{${cz(A - P)}\\cdot ${cz(Q)}}{2}=${cz(CS)}`)],
        [[cz(A), 'zadání: nejvyšší cena na poptávce'], [cz(P), 'krok 5'], [cz(Q), 'krok 4: základna'], ['2', 'obsah trojúhelníku se dělí dvěma']]),
      KROK('d) Elasticita', `Zadání začíná „P =“, proto: jedna děleno číslem u Q, krát cena děleno množstvím. Mínus se nepíše. (Kdyby začínalo „Q =“, násobíš přímo tím číslem.)`,
        [result(`E=\\frac{1}{${cz(B)}}\\cdot\\frac{${cz(P)}}{${cz(Q)}}=${cz(E)}`)],
        [['1', 'patří do vzorce'], [cz(B), 'zadání: číslo u Q'], [cz(P), 'krok 5'], [cz(Q), 'krok 4']]),
      STEP('e) Graf', `Poptávka D vede z ${czText(A)} (to je cena při nulovém množství) do ${czText(round2(A / B))} (${czText(A)} : ${czText(B)}). MR začíná ve stejném bodě a končí v polovině, v ${czText(round2(A / (2 * B)))} (${czText(A)} : ${czText(2 * B)}, tedy dvojnásobné číslo u Q). MC je vodorovná na ${czText(c)}. Z průsečíku MR a MC jdi nahoru na poptávku: Q = ${czText(Q)}, P = ${czText(P)}. Vyznač AC = ${czText(round2(AC))}, obdélník zisku a trojúhelník CS.`, null, graph),
    ],
  });
}

export const monopolTest = {
  id: 'monopol-test', title: 'Z testu 8: monopol (14 b)', exam: { slot: 8, points: 14 },
  generate: (rng) => {
    const B = pick(rng, [1, 2, 4, 5]);
    const Q = 10 * int(rng, 2, 10);
    const c = 50 * int(rng, 1, 6);
    // stálý náklad volíme jako násobek Q, aby AC i zisk vyšly celé, a menší než zisk před ním
    const k = 5 * int(rng, 1, Math.max(1, Math.floor((B * Q - 1) / 5)));
    return buildMonopol({ A: c + 2 * B * Q, B, c, F: k * Q });
  },
  solve: buildMonopol,
};
