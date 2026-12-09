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
    answerSpec: { kind: 'parts', value: list.map(([, ans], i) => ({ id: letters[i], label: `${letters[i]}) ${list[i][0]}`, value: ans, options: SHIFTS })) },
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
function buildNaklady({ q1, afc, avc, mc }) {
  const FC = afc * q1;
  const VC = avc * 3;
  const TC3 = FC + VC;
  const X = TC3 + mc;
  const rows = [1, 2, 3, 4].map((q) => `${q} & & & ${q === 4 ? 'X' : ''} & ${q === 4 ? cz(mc) : ''} & ${q === q1 ? cz(afc) : ''} & ${q === 3 ? cz(avc) : ''}`);
  return problem('naklady-test', 'nabidka', 4, { q1, afc, avc, mc }, {
    task: 'Doplňte chybějící údaj X v tabulce nákladů (celkové náklady při Q = 4). Vyplňte i mezivýsledky.',
    promptTex: `\\begin{array}{c|c|c|c|c|c|c} Q & FC & VC & TC & MC & AFC & AVC \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`,
    answerSpec: { kind: 'parts', value: [
      { id: 'FC', label: 'Fixní náklady FC', value: FC },
      { id: 'VC', label: 'Variabilní náklady VC při Q = 3', value: VC },
      { id: 'TC3', label: 'Celkové náklady TC při Q = 3', value: TC3 },
      { id: 'X', label: 'X (celkové náklady TC při Q = 4)', value: X },
    ] },
    conclusion: `FC = ${czText(FC)}, VC = ${czText(VC)}, TC(3) = ${czText(TC3)}, X = ${czText(X)}.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Hledáme X, tedy všechny náklady na 4 kusy. V tabulce jsou jen tři čísla, z každého něco dopočítáš.',
        [line(`AFC=${cz(afc)}`), line(`AVC=${cz(avc)}`), line(`MC=${cz(mc)}`), line('X=\\,?')],
        [[cz(afc), `tabulka: sloupec AFC, řádek Q = ${q1}`], [cz(avc), 'tabulka: sloupec AVC, řádek Q = 3'], [cz(mc), 'tabulka: sloupec MC, řádek Q = 4']],
        [['AFC', 'stálý náklad na jeden kus'], ['AVC', 'proměnlivý náklad na jeden kus'], ['MC', 'o kolik zdraží výroba dalším kusem']]),
      KROK('Stálé náklady', `„Na jeden kus“ krát počet kusů dá celek. Stálé náklady jsou ve všech řádcích stejné.`,
        [result(`FC=${cz(afc)}\\cdot ${cz(q1)}=${cz(FC)}`)],
        [[cz(afc), 'tabulka: AFC'], [cz(q1), 'počet kusů v tom řádku (sloupec Q)']]),
      KROK('Proměnlivé náklady na 3 kusy', 'Zase náklad na jeden kus krát počet kusů.',
        [result(`VC=${cz(avc)}\\cdot 3=${cz(VC)}`)],
        [[cz(avc), 'tabulka: AVC'], ['3', 'počet kusů v tom řádku']]),
      KROK('Všechny náklady na 3 kusy', 'Sečti stálé a proměnlivé.',
        [result(`TC=${cz(FC)}+${cz(VC)}=${cz(TC3)}`)],
        [[cz(FC), 'krok 2'], [cz(VC), 'krok 3']]),
      KROK('X: náklady na 4 kusy', 'Čtvrtý kus zdražil výrobu přesně o MC. Přičti ho k nákladům na 3 kusy.',
        [result(`X=${cz(TC3)}+${cz(mc)}=${cz(X)}`)],
        [[cz(TC3), 'krok 4'], [cz(mc), 'tabulka: MC v řádku Q = 4']]),
    ],
  });
}

export const nakladyTest = {
  id: 'naklady-test', title: 'Z testu 4: údaj X v tabulce nákladů (4 b)', exam: { slot: 4, points: 4 },
  generate: (rng) => buildNaklady({ q1: pick(rng, [1, 2, 4]), afc: 5 * int(rng, 2, 12), avc: 5 * int(rng, 2, 12), mc: 5 * int(rng, 2, 12) }),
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
    const lac = avc + afc - 5 * int(rng, 1, 3);
    const hi = avc + afc + 5 * int(rng, 1, 4);
    const mid = Math.max(avc, avc + afc - 5);
    const lo = avc - 5 * int(rng, 1, 4);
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

// ---------- 7) cenový strop ----------
function buildStrop({ A, B, C, D, strop }) {
  const Q = (A - C) / (B + D);
  const P = A - B * Q;
  const QD = (A - strop) / B;
  const QS = (strop - C) / D;
  const rozdil = QD - QS;
  const base = inverseMarketViz({ A, B, C, D }, {
    curves: [{ expr: `${strop}`, label: 'strop', color: 'accent' }],
    points: [{ x: Q, y: P, label: 'E', guides: true }, { x: QS, y: strop, guides: true }, { x: QD, y: strop, guides: true }],
    alt: 'Cenový strop pod rovnovážnou cenou a vzniklý nedostatek',
  });
  const graph = { ...base, data: { ...base.data, spans: [{ from: QS, to: QD, label: 'nedostatek' }], xTicks: ticks(QS, Q, QD, A / B), yTicks: ticks(A, P, strop, C) } };
  return problem('strop-test', 'trh', 6, { A, B, C, D, strop }, {
    task: `Poptávka po statku X je $P=${cz(A)}-${cz(B)}Q$ a nabídka $P=${cz(C)}+${cz(D)}Q$. Vláda stanovila maximální cenu ${czText(strop)} Kč. a) Spočtěte rovnovážné množství a cenu. b) K čemu opatření povede? c) Řešte i graficky na tabuli.`,
    answerSpec: { kind: 'parts', reference: graph, value: [
      { id: 'Q', label: 'a) Rovnovážné množství', value: Q },
      { id: 'P', label: 'a) Rovnovážná cena', value: P },
      { id: 'QD', label: 'b) Poptávané množství při stropu', value: QD },
      { id: 'QS', label: 'b) Nabízené množství při stropu', value: QS },
      { id: 'rozdil', label: 'b) Velikost nedostatku (kusů)', value: rozdil },
    ] },
    conclusion: `Rovnováha Q = ${czText(Q)}, P = ${czText(P)}. Se stropem chtějí koupit ${czText(QD)}, vyrobí se ${czText(QS)}, chybí ${czText(rozdil)} kusů.`,
    solution: [
      KROK('Co máš v zadání a co hledáme', 'Máš poptávku, nabídku a nejvyšší povolenou cenu. Hledáme, kde by se trh ustálil sám a co udělá zákaz prodávat dráž.',
        [line(`P=${cz(A)}-${cz(B)}Q`), line(`P=${cz(C)}+${cz(D)}Q`), line(`P_{max}=${cz(strop)}`)],
        [[cz(A), 'zadání: poptávka'], [cz(B), 'zadání: poptávka'], [cz(C), 'zadání: nabídka'], [cz(D), 'zadání: nabídka'], [cz(strop), 'zadání: nejvyšší povolená cena']],
        [['Q', 'počet kusů'], ['P', 'cena']]),
      KROK('a) Rovnovážné množství', 'Rovnováha je tam, kde obě rovnice dávají stejnou cenu, takže pravé strany polož rovné. Pak: od čísla u poptávky odečti číslo u nabídky, sečti obě čísla u Q a první výsledek vyděl druhým.',
        [line(`${cz(A)}-${cz(B)}Q=${cz(C)}+${cz(D)}Q`), line(`${cz(A)}-${cz(C)}=${cz(A - C)}`), line(`${cz(B)}+${cz(D)}=${cz(B + D)}`), result(`Q=${cz(A - C)}:${cz(B + D)}=${cz(Q)}`)],
        [[cz(A), 'zadání'], [cz(C), 'zadání'], [cz(B), 'zadání'], [cz(D), 'zadání']]),
      KROK('a) Rovnovážná cena', 'Množství dosaď do poptávky.',
        [result(`P=${cz(A)}-${cz(B)}\\cdot ${cz(Q)}=${cz(P)}`)],
        [[cz(A), 'zadání'], [cz(B), 'zadání'], [cz(Q), 'krok 2']]),
      KROK('b) Kolik chtějí lidé koupit za cenu se stropem', `Strop ${czText(strop)} je pod rovnovážnou cenou ${czText(P)}, takže platí. Dosaď ho do poptávky místo P.`,
        [line(`${cz(strop)}=${cz(A)}-${cz(B)}Q`), line(`${cz(B)}Q=${cz(A)}-${cz(strop)}`), result(`Q_D=${cz(A - strop)}:${cz(B)}=${cz(QD)}`)],
        [[cz(strop), 'zadání: strop'], [cz(A), 'zadání'], [cz(B), 'zadání'], [cz(A - strop), `${czText(A)} minus ${czText(strop)}`]]),
      KROK('b) Kolik jim výrobci nabídnou', 'Strop dosaď i do nabídky.',
        [line(`${cz(strop)}=${cz(C)}+${cz(D)}Q`), line(`${cz(D)}Q=${cz(strop)}-${cz(C)}`), result(`Q_S=${cz(strop - C)}:${cz(D)}=${cz(QS)}`)],
        [[cz(strop), 'zadání: strop'], [cz(C), 'zadání'], [cz(D), 'zadání'], [cz(strop - C), `${czText(strop)} minus ${czText(C)}`]]),
      KROK('b) Co z toho vznikne', 'Lidé chtějí víc, než se vyrobí: vznikne nedostatek. Odečti obě množství.',
        [result(`${cz(QD)}-${cz(QS)}=${cz(rozdil)}`)],
        [[cz(QD), 'krok 4'], [cz(QS), 'krok 5']]),
      STEP('c) Graf', `Poptávka vede z ${czText(A)} na svislé ose (to je cena při nulovém množství) do ${czText(round2(A / B))} na vodorovné (cena nula: ${czText(A)} : ${czText(B)}, tedy první číslo děleno číslem u Q). Nabídka začíná v ${czText(C)} na svislé ose a stoupá. Rovnováha E je (${czText(Q)}; ${czText(P)}). Strop je vodorovná čára na ${czText(strop)}, nedostatek je úsek mezi ${czText(QS)} a ${czText(QD)}.`, null, graph),
    ],
  });
}

export const stropTest = {
  id: 'strop-test', title: 'Z testu 7: cenový strop (6 b)', exam: { slot: 7, points: 6 },
  generate: (rng) => {
    const [B, D] = pick(rng, [[6, 4], [4, 2], [5, 5], [2, 3], [3, 2], [4, 4]]);
    let lcm = B; // nejmenší společný násobek, ať obě množství při stropu vyjdou celá
    while (lcm % D) lcm += B;
    const Q = 10 * int(rng, 3, 8);
    const C = 50 * int(rng, 1, 4);
    const P = C + D * Q;
    const k = int(rng, 1, Math.max(1, Math.min(5, Math.floor((D * Q - 1) / lcm))));
    return buildStrop({ A: P + B * Q, B, C, D, strop: P - lcm * k });
  },
  solve: buildStrop,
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
