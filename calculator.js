import { calculate, amount, money, CONSENT, LICENSED, DEFAULTS } from './calc.js';

const STEPS = [
  { key: 'income', q: 'What is your yearly income?', help: 'Before taxes. This is what your family would need to replace.', eg: '78,000' },
  { key: 'mortgage', q: 'How much is left on your mortgage?', help: 'Enter 0 if you rent or own your home outright.', eg: '286,000' },
  { key: 'debts', q: 'What do you owe on everything else?', help: 'Add up cards, car loans and student loans. A rough total is fine.', eg: '24,000' },
  { key: 'children', q: 'How many children do you want to help through college?', help: 'Enter 0 if this does not apply.', count: true },
  { key: 'coverage', q: 'How much life insurance do you have now?', help: 'Include any policy through work. Enter 0 if you have none.', eg: '250,000' },
  { key: 'savings', q: 'How much do you have in savings and investments?', help: 'Count only money your family could use.', eg: '40,000' }
];
const RESULT = STEPS.length + 1;
const $ = s => document.querySelector(s);
const intro = $('[data-intro]'), quiz = $('[data-quiz]'), result = $('[data-result]'), review = $('#review');
const input = $('#answer'), error = $('[data-error]'), count = $('[data-count]');
const answers = {};
let step = 0;

const group = v => { const d = String(v).replace(/\D/g, '').slice(0, 9); return d ? Number(d).toLocaleString('en-US') : ''; };

function show(n) {
  step = n;
  intro.hidden = n !== 0; quiz.hidden = n < 1 || n >= RESULT; result.hidden = n !== RESULT;
  review.hidden = true;
  if (n === RESULT) return showResult();
  if (n === 0) return;
  const s = STEPS[n - 1];
  $('[data-step]').textContent = `Question ${n} of ${STEPS.length}`;
  $('[data-progress]').value = n;
  $('[data-question]').textContent = s.q;
  $('#help').textContent = s.help;
  $('[data-next]').textContent = n === STEPS.length ? 'See my number' : 'Next';
  $('[data-money]').hidden = !!s.count; count.hidden = !s.count;
  error.textContent = ''; input.removeAttribute('aria-invalid');
  if (s.count) { setCount(answers.children || 0); $('[data-question]').focus(); }
  else { input.value = answers[s.key] === undefined ? '' : group(answers[s.key]); input.placeholder = s.eg; input.focus(); }
  window.scrollTo(0, 0);
}
function go(n) { history.pushState({ step: n }, ''); show(n); }
function setCount(n) {
  const v = Math.max(0, Math.min(15, n));
  count.querySelector('output').textContent = v;
  count.querySelector('[data-less]').disabled = v === 0;
  return v;
}
const countValue = () => Number(count.querySelector('output').textContent);

function showResult() {
  const r = calculate(answers);
  const none = r.need === 0;
  $('[data-result-title]').textContent = none ? 'We need a few numbers first' : r.gap ? 'Your family could be short by' : 'Your coverage meets this estimate';
  $('[data-gap]').textContent = money(r.gap);
  $('[data-gap]').hidden = none || !r.gap;
  $('[data-summary]').textContent = none ? 'Add your income, mortgage or debts to see your number.'
    : `Your family would need about ${money(r.need)}. You have ${money(r.have)} in place.`;
  $('[data-breakdown]').hidden = none;
  $('[data-review]').hidden = none; $('[data-restart]').textContent = none ? 'Start again' : 'Change my answers';
  $('[data-restart]').classList.toggle('btn--quiet', !none);
  for (const k of ['income', 'mortgage', 'debt', 'education']) {
    $(`[data-amount="${k}"]`).textContent = money(r[k]);
    $(`[data-bar="${k}"]`).style.width = r.need ? `${(r[k] / r.need) * 100}%` : '0';
  }
  $('[data-assume]').textContent = `This uses ${r.years} years of income and ${money(r.college)} of college cost for each child.`;
  $('[data-result-title]').focus({ preventScroll: true });
}

input.addEventListener('input', () => {
  const right = input.value.length - input.selectionEnd;
  input.value = group(input.value);
  const at = Math.max(0, input.value.length - right);
  input.setSelectionRange(at, at);
  error.textContent = ''; input.removeAttribute('aria-invalid');
});
quiz.addEventListener('submit', e => {
  e.preventDefault();
  const s = STEPS[step - 1];
  if (s.count) answers.children = countValue();
  else {
    if (!input.value) { error.textContent = 'Enter an amount, or choose Skip.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    answers[s.key] = amount(input.value);
  }
  go(step + 1);
});
$('[data-skip]').addEventListener('click', () => { delete answers[STEPS[step - 1].key]; go(step + 1); });
$('[data-back]').addEventListener('click', () => history.back());
count.querySelector('[data-less]').addEventListener('click', () => setCount(countValue() - 1));
count.querySelector('[data-more]').addEventListener('click', () => setCount(countValue() + 1));
$('[data-start]').addEventListener('click', () => go(1));
$('[data-restart]').addEventListener('click', () => go(1));
window.addEventListener('popstate', e => show(e.state && e.state.step || 0));
history.replaceState({ step: 0 }, '');

$('#years').value = DEFAULTS.years; $('#college').value = group(DEFAULTS.college);
$('#years').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 2); });
$('#college').addEventListener('input', e => { e.target.value = group(e.target.value); });
$('[data-assumptions]').addEventListener('change', () => {
  answers.years = amount($('#years').value, 50); answers.college = amount($('#college').value, 1000000);
  $('#years').value = answers.years; $('#college').value = group(answers.college) || '0';
  const active = document.activeElement; showResult(); active.focus({ preventScroll: true });
});

// request form
const form = $('[data-calc-form]'), status = form.querySelector('.form__status'), send = form.querySelector('[type="submit"]'), done = $('[data-calc-done]');
$('[data-consent]').textContent = CONSENT;
const state = $('#state');
LICENSED.forEach(s => state.add(new Option(s, s)));
state.add(new Option('Another state', 'other'));
const say = (m, err) => { status.textContent = m; if (err) status.dataset.state = 'error'; else status.removeAttribute('data-state'); };
$('[data-review]').addEventListener('click', () => {
  const r = calculate(answers);
  $('[data-review-gap]').textContent = r.gap ? `We will go over your ${money(r.gap)} estimate with you.` : 'We will go over your estimate with you.';
  review.hidden = false; $('[data-review-title]').focus({ preventScroll: true });
  review.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
state.addEventListener('change', () => {
  const out = state.value === 'other';
  send.disabled = out;
  say(out ? `We are licensed in ${LICENSED.join(' and ')}, so we cannot help with coverage in your state yet.` : '', out);
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(form), get = k => String(f.get(k) || '').trim();
  const checks = [
    ['name', get('name'), 'Please add your name.'],
    ['phone', get('phone').replace(/\D/g, '').length >= 10, 'Please add a phone number with area code.'],
    ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get('email')), 'Please add a valid email.'],
    ['state', LICENSED.includes(get('state')), 'Please choose your state.'],
    ['consent', f.get('consent') === 'yes', 'Please check the box so we can contact you.']
  ];
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  const miss = checks.find(c => !c[1]);
  if (miss) { const el = form.elements[miss[0]]; el.setAttribute('aria-invalid', 'true'); say(miss[2], true); el.focus(); return; }
  say('Sending…'); send.disabled = true;
  fetch('/api/calculator', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: get('name'), phone: get('phone'), email: get('email'), state: get('state'), note: get('note'), website: get('website'), consent: true, answers })
  }).then(async r => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return say(j.message || 'Something went wrong. Please call 770.843.5000.', true);
    say(''); form.reset(); form.hidden = true; done.hidden = false; done.focus();
  }).catch(() => say('Could not send. Please call 770.843.5000.', true)).then(() => { send.disabled = false; });
});
