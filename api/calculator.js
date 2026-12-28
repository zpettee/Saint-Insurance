// Emails a coverage calculator request to Zac. Uses the same two Vercel
// environment variables as api/contact.js: RESEND_API_KEY and CONTACT_TO.
import { calculate, amount, money, CONSENT, LICENSED } from '../calc.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  let b = {};
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return res.status(400).json({ message: 'Please try again.' }); }
  if (b.website) return res.status(200).json({ ok: true }); // honeypot
  const clean = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, n).trim();
  const name = clean(b.name, 100), phone = clean(b.phone, 40), email = clean(b.email, 120), state = clean(b.state, 40);
  const note = String(b.note || '').slice(0, 1000).trim();
  const bad = m => res.status(400).json({ message: m });
  if (!name) return bad('Please add your name.');
  if (phone.replace(/\D/g, '').length < 10) return bad('Please add a phone number with area code.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('Please add a valid email.');
  if (!LICENSED.includes(state)) return bad('We can only help residents of ' + LICENSED.join(' and ') + ' right now.');
  if (b.consent !== true) return bad('Please check the box so we can contact you.');
  const a = b.answers && typeof b.answers === 'object' ? b.answers : {};
  const r = calculate(a); // worked out again here, never taken from the browser
  if (!r.need) return bad('Please answer the questions first.');

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return res.status(503).json({ message: 'The form is not active yet. Please call 770.843.5000.' });
  const now = new Date();
  const text = [
    `COVERAGE GAP: ${money(r.gap)}`, '',
    `Name: ${name}`, `Phone: ${phone}`, `Email: ${email}`, `State: ${state}`, `Note: ${note || 'None'}`, '',
    'WHAT THE FAMILY WOULD NEED',
    `Income: ${money(r.income)} (${money(amount(a.income))} a year for ${r.years} years)`,
    `Mortgage: ${money(r.mortgage)}`, `Other debts: ${money(r.debt)}`,
    `College: ${money(r.education)} (${r.children} children at ${money(r.college)} each)`,
    `Total need: ${money(r.need)}`, '',
    'WHAT THEY HAVE NOW',
    `Life insurance: ${money(amount(a.coverage))}`, `Savings and investments: ${money(amount(a.savings))}`, '',
    'CONSENT', `Agreed: Yes`, `Wording shown: ${CONSENT}`,
    `Submitted: ${now.toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'long' })}`,
    `UTC: ${now.toISOString()}`
  ].join('\n');
  try {
    const s = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Saint Insurance Agency <onboarding@resend.dev>', to: [to], reply_to: email, subject: `New quote request: ${name}, gap ${money(r.gap)}`, text })
    });
    if (s.ok) return res.status(200).json({ ok: true });
    console.error('Resend error', s.status, await s.text().catch(() => ''));
  } catch (e) { console.error('Resend request failed', e.message); }
  return res.status(502).json({ message: 'Could not send right now. Please call 770.843.5000.' });
}
