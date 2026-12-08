// Vysvětlivky zkratek v postupech: pod krokem se ukáže „Co je co“ jen pro to, co v kroku opravdu stojí.
const TERMS = [
  ['TC', 'celkové náklady: kolik stojí celá výroba'],
  ['FC', 'fixní náklady: platí se, i když se nic nevyrábí'],
  ['VC', 'variabilní náklady: rostou s počtem kusů'],
  ['AC', 'průměrné náklady: kolik v průměru stojí jeden kus'],
  ['AFC', 'průměrné fixní náklady na jeden kus'],
  ['AVC', 'průměrné variabilní náklady na jeden kus'],
  ['MC', 'mezní náklady: kolik stojí vyrobit jeden kus navíc'],
  ['TR', 'celkový příjem (tržby): cena krát prodané kusy'],
  ['AR', 'průměrný příjem na jeden kus'],
  ['MR', 'mezní příjem: o kolik vzrostou tržby za jeden kus navíc'],
  ['TP', 'celkový produkt: kolik se celkem vyrobí'],
  ['AP', 'průměrný produkt na jednoho pracovníka'],
  ['MP', 'mezní produkt: o kolik kusů víc vyrobí další pracovník'],
  ['MRP', 'příjem z mezního produktu: kolik peněz navíc přinese další pracovník'],
  ['VMP', 'hodnota mezního produktu: cena krát mezní produkt'],
  ['MFC', 'mezní náklad na faktor: kolik stojí další pracovník'],
  ['CS', 'přebytek spotřebitele: kolik zákazníci ušetřili'],
  ['PS', 'přebytek výrobce: kolik prodejci získali navíc'],
  ['DWL', 'ztráta mrtvé váhy: přebytek, který nezíská nikdo'],
  ['TU', 'celkový užitek ze všech spotřebovaných kusů'],
  ['MU', 'mezní užitek: užitek z jednoho kusu navíc'],
  ['MRS', 'mezní míra substituce: kolik jednoho statku vyměníš za druhý'],
  ['MRTS', 'mezní míra technické substituce: kolik kapitálu nahradí jeden pracovník'],
  ['MRT', 'mezní míra transformace: čeho se vzdáš, abys vyrobil víc druhého'],
  ['DF', 'dominantní firma: jedna velká firma, která určuje cenu'],
];

// Zkratka musí stát samostatně (ne uvnitř slova jako TRH ani v delší zkratce jako MRP).
const found = (source, key) => new RegExp(`(?<![\\p{L}])${key}(?![\\p{L}])`, 'u').test(source);

export function legendFor(step) {
  const source = [step?.title, step?.text, step?.tex, JSON.stringify(step?.board ?? '')].join(' ');
  const out = TERMS.filter(([key]) => found(source, key));
  if (/π|\\pi(?![a-z])/.test(source)) out.push(['π', 'zisk']);
  return out;
}
