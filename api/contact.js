// Vercel serverless function. Needs two environment variables in the Vercel project:
//   RESEND_API_KEY  (from resend.com, free tier is fine)
//   CONTACT_TO      (the inbox that should receive requests, set this once your email exists)
// Until both are set, the form politely tells visitors to call instead.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  let b = {};
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return res.status(400).json({ message: 'Please try again.' }); }
  if (b.website) return res.status(200).json({ ok: true }); // honeypot
  const clean = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, n).trim();
  const name = clean(b.name, 100), phone = clean(b.phone, 40), email = clean(b.email, 120), interest = clean(Array.isArray(b.interest) ? b.interest.join(', ') : b.interest, 300);
  const source = clean(b.source, 60);
  const message = String(b.message || '').slice(0, 2000).trim();
  if (!name || (!phone && !email)) return res.status(400).json({ message: 'Please add your name and a phone number or email.' });
  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return res.status(503).json({ message: 'The form is not active yet. Please call 770.843.5000.' });
  const text = `Name: ${name}\nPhone: ${phone}\nEmail: ${email}\nInterested in: ${interest || 'Not specified'}\nHeard about us: ${source || 'Not specified'}\n\n${message}`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Saint Insurance Agency <onboarding@resend.dev>', to: [to], reply_to: email || undefined, subject: `New request from ${name}`, text })
  });
  if (!r.ok) { console.error('Resend error', r.status, await r.text().catch(() => '')); return res.status(502).json({ message: 'Could not send right now. Please call 770.843.5000.' }); }
  return res.status(200).json({ ok: true });
}
