Saint Insurance Agency site (static, Vercel ready)

Deploy: push this folder to a GitHub repo, import it in Vercel, framework preset "Other". No build step.

To fill in before launch:
1. Georgia and Ohio license numbers in the footer, if you want them shown (NPN is already in).
2. Contact form email: in Vercel project settings add RESEND_API_KEY and CONTACT_TO. Until then the form tells visitors to call.
3. Carrier logos: Ethos and Foresters are real. Ameritas, North American, F&G, American National, LegalShield and UnitedHealthcare are text placeholders. Replace each <li> in the Carriers section of index.html with an <img> from the carrier's approved marketing assets.
4. Confirm each carrier allows logo use on your site before launch.

Vercel steps (short version)
1. Unzip, then either push the folder to a GitHub repo and import it at vercel.com/new (Framework Preset: Other, leave build settings empty), or run "npx vercel" in the folder and then "npx vercel --prod".
2. Project Settings, Environment Variables: add RESEND_API_KEY and CONTACT_TO (Zac.Pettee@saint-insurance.com), then redeploy.
3. Project Settings, Domains: add your domain and follow the DNS instructions.

Coverage calculator (calculator.html)
Math, consent wording and licensed states live in calc.js, used by both the page and api/calculator.js. Requests are emailed with the same RESEND_API_KEY and CONTACT_TO as the contact form.
