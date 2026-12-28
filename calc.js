// Shared by the page (calculator.js) and the email function (api/calculator.js),
// so the number a visitor sees and the number in Zac's email always match.
export const DEFAULTS = { years: 10, college: 110000 };
// States where Zac is licensed. Add a state here once a license is active.
export const LICENSED = ['Georgia', 'Ohio'];
export const CONSENT = 'I agree that Saint Insurance Agency may contact me by call, text or email about my request, at the phone number and email I gave. Message and data rates may apply. Agreeing is not required to buy insurance.';
const MAX = 100000000;

export function amount(v, max = MAX) {
  const n = Math.round(Number(String(v ?? '').replace(/[$,\s]/g, '')));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
}
export function calculate(a) {
  const years = a.years === undefined ? DEFAULTS.years : amount(a.years, 50);
  const college = a.college === undefined ? DEFAULTS.college : amount(a.college, 1000000);
  const children = amount(a.children, 15);
  const debt = amount(a.debts), mortgage = amount(a.mortgage);
  const income = amount(a.income) * years, education = children * college;
  const need = debt + income + mortgage + education;
  const have = amount(a.coverage) + amount(a.savings);
  return { debt, income, mortgage, education, need, have, gap: Math.max(0, need - have), years, college, children };
}
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
