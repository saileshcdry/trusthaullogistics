import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const business = JSON.parse(readFileSync(new URL('site/business.json', root), 'utf8'));
const check = process.argv.includes('--check');
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const navigation = [
  ['index.html', 'Home'], ['services.html', 'Services'], ['for-dealers.html', 'For Dealers'],
  ['for-owners.html', 'For Owners'], ['pricing.html', 'Pricing'], ['faq.html', 'FAQ'],
];
const email = `<a href="mailto:${escape(business.quoteEmail)}">${escape(business.quoteEmail)}</a>`;
const phoneText = escape(business.phone.replace(/^\+977(?=\d)/, '+977 '));
const phone = business.phoneIsPlaceholder ? `${phoneText} (placeholder)` : `<a href="tel:${escape(business.phone)}">${phoneText}</a>`;
const whatsapp = business.whatsapp ? `https://wa.me/${encodeURIComponent(business.whatsapp)}` : null;

function header(page) {
  const current = (target) => page === target ? ' aria-current="page"' : '';
  const links = navigation.map(([href, label]) => `      <a href="${href}"${current(href)}>${label}</a>`).join('\n');
  return `<a class="skip-link" href="#main-content">Skip to content</a>
<header>
  <div class="container">
    <a href="index.html" class="logo">Trust<span>Haul</span> Logistics</a>
    <a href="contact.html#quote" class="header-cta"${current('contact.html')}>Get a Quote</a>
    <nav aria-label="Main navigation">
${links}
    </nav>
  </div>
</header>`;
}

function footer() {
  return `<footer>
  <div class="container">
    <div class="foot-col">
      <strong>${escape(business.name)}</strong><br>
      ${escape(business.location)}<br>
      📞 ${phone}<br>
      ✉️ ${email}<br>
      🕘 ${escape(business.hours)}
    </div>
    <div class="foot-right">
      © 2026 ${escape(business.name)} · All rights reserved.<br>
      PAN/VAT No.${business.panVatIsPlaceholder ? ' (placeholder)' : ''}: ${escape(business.panVat)}<br>
      <a href="privacy.html">Quote request privacy notice</a>
    </div>
  </div>
</footer>${whatsapp ? `\n<a href="${whatsapp}" class="whatsapp-float" aria-label="Chat on WhatsApp">💬</a>` : ''}`;
}

function sidebar() {
  return `<aside class="contact-sidebar" aria-labelledby="contact-sidebar-heading">
        <h2 id="contact-sidebar-heading">Contact details</h2>
        <div class="contact-item"><span class="ci-ico" aria-hidden="true">📞</span><div>${phone}</div></div>${whatsapp ? `\n        <div class="contact-item"><span class="ci-ico" aria-hidden="true">💬</span><div><a href="${whatsapp}">WhatsApp us</a></div></div>` : ''}
        <div class="contact-item"><span class="ci-ico" aria-hidden="true">✉️</span><div>${email}</div></div>
        <div class="contact-item"><span class="ci-ico" aria-hidden="true">📍</span><div>${escape(business.location)}</div></div>
        <div class="contact-item"><span class="ci-ico" aria-hidden="true">🕘</span><div>${escape(business.hours)}</div></div>
      </aside>`;
}

for (const page of readdirSync(root).filter((name) => name.endsWith('.html')).sort()) {
  const path = new URL(page, root);
  const original = readFileSync(path, 'utf8');
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  let html = original.replaceAll('\r\n', '\n');
  const blocks = { header: header(page), footer: footer() };
  if (page === 'contact.html') blocks['contact-details'] = sidebar();
  if (page === 'privacy.html') blocks['privacy-contact'] = email;
  for (const [name, content] of Object.entries(blocks)) {
    const start = `<!-- shared:${name}:start -->`;
    const end = `<!-- shared:${name}:end -->`;
    const before = html.indexOf(start);
    const after = html.indexOf(end);
    if (before === -1 || after < before || html.lastIndexOf(start) !== before || html.lastIndexOf(end) !== after) {
      throw new Error(`${page}: expected one shared ${name} block`);
    }
    const inline = name === 'privacy-contact';
    html = `${html.slice(0, before)}${start}${inline ? '' : '\n'}${content}${inline ? '' : '\n'}${html.slice(after)}`;
  }
  const updated = html.replaceAll('\n', eol);
  if (original !== updated) {
    if (check) {
      console.error(`${page}: shared content is out of date; run npm run sync`);
      process.exitCode = 1;
    } else {
      writeFileSync(path, updated);
    }
  }
}
