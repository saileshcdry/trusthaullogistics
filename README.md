# Trust Haul Logistics website

Static website for Trust Haul Logistics Pvt. Ltd., a Kathmandu-based drive-away service for cars, SUVs, jeeps and passenger vans within Nepal. The site serves dealerships and individual owners. It does not advertise general cargo or cross-border transport.

**Repository:** [saileshcdry/trusthaullogistics](https://github.com/saileshcdry/trusthaullogistics)

**GitHub Pages:** [Public site](https://saileshcdry.github.io/trusthaullogistics/). This host serves the static site but does not process Netlify Forms.

## Local preview and tests

The site is static HTML and CSS. `site-motion.js` adds optional mobile navigation, scroll reveals, and reading progress; everything remains available without JavaScript, and animations respect reduced-motion preferences. To preview it, run `python3 -m http.server 8000 --bind 0.0.0.0` from the repository root and open <http://localhost:8000>. Use a local server instead of opening HTML directly. Asset and navigation URLs are relative to the page, so they work both at a domain root and under the GitHub Pages project path (`/trusthaullogistics/`). This server does **not** process quote submissions; a real local POST normally returns HTTP 501. Use a Netlify deployment for a real submission test.

For development checks, install Node.js 22.16+ (or 24+) and Python 3, then run:

```sh
npm ci
npm run check                   # shared markup, HTML, links, and form contract
npx playwright install chromium # add --with-deps on a fresh Linux machine if needed
npm test                        # static checks and desktop/mobile browser tests
```

Browser tests start their own local server on port 4173 and **mock** the POST response. They test browser validation, submitted fields, the thank-you page, fragment navigation, keyboard controls, the mobile menu, reduced motion, and layouts across phone, tablet, and desktop widths. They do not exercise Netlify storage or deliver email. To use a preinstalled Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path. GitHub Actions runs the same checks on pull requests and pushes to `main`.

## Where to make changes

| File | Purpose |
| --- | --- |
| `index.html`, `services.html`, `for-dealers.html`, `for-owners.html` | Home, services, and audience-specific content |
| `pricing.html`, `faq.html` | Quote inclusions, exclusions, and customer questions |
| `contact.html`, `thanks.html`, `privacy.html` | Quote form, confirmation page, and privacy notice |
| `styles.css`, `site-motion.js`, `assets/` | Responsive design, optional motion, and locally served imagery, icons, and type |
| `site/business.json`, `scripts/sync-site.mjs` | Business details and shared header, footer, and contact markup |

Edit business details in `site/business.json`, or edit `scripts/sync-site.mjs` for navigation and other shared markup. Run `npm run sync` and include the resulting HTML in the change. Edits inside `<!-- shared:… -->` blocks will be overwritten. Netlify serves the checked-in HTML; there is no templating or JavaScript required at runtime.

Set `phoneIsPlaceholder` and `panVatIsPlaceholder` to `false` only after replacing the dummy values. A placeholder phone is not clickable. Set `whatsapp` to the verified international digits (for example, a Nepal number begins with `977`, without `+`) to show the WhatsApp links. Leave it `null` otherwise. Do not put credentials or customer data in this repository.

## Netlify setup and submission test

1. Link the GitHub repository to Netlify. The checked-in `netlify.toml` disables Pretty URLs and `_redirects` forwards extensionless links to their `.html` paths. Set `main` as the production branch, leave the build command blank, and publish the repository root (`.`). Use a Deploy Preview, or a separate staging Netlify site if previews do not process forms.
2. Enable **form detection** in Netlify and redeploy. Confirm that the form named `quote` is listed in the Netlify dashboard. Its static definition is in `contact.html`; the form name and hidden `form-name` value must match. Keep the `bot-field` honeypot and the `/thanks.html` action.
3. In the Netlify dashboard, configure a submission notification for `quote` to a monitored inbox and verify that the inbox is operational. Updating the `mailto:` links on the site does **not** change Netlify’s notification recipient.
4. On the deployment, submit a clearly marked test from `/contact.html#quote` with approved test contact details, not real customer data. Confirm that the thank-you page opens, the submission appears under `quote` in Netlify, and the notification reaches the team’s inbox. Remove the test submission and email afterwards. Repeat on the production domain after deployment.
5. If the test fails: for a missing form, confirm detection is enabled and `contact.html` is in the published directory, then redeploy. If the form is listed but the submission is missing, check the POST result, the `form-name` field, and the spam view. If the submission is stored but no email arrives, check notification settings, the recipient, and spam filters. The thank-you page alone is not proof of delivery.

## Before launch

- Replace or keep hidden any unverified contact details; confirm `quotes@trusthaullogistics.com.np` receives mail, and record the Netlify URL here if deployed.
- Have the business owner approve tax treatment, parking exclusions, dealer pricing, and service commitments before publishing fixed figures or discounts. Verify any transit insurance terms and claims process against the actual policy.
- Have the owner confirm the privacy notice reflects current practices, including staff access, how long records are kept, and how deletion requests are handled in both Netlify and the notification inbox.
- Complete the deployed submission test and check the quote path on a real phone.
