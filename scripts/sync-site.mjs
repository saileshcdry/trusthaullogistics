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

const icon = (name) => `<svg class="icon" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false"><use href="assets/icons.svg#${name}"></use></svg>`;
const brand = () => `<a href="index.html" class="logo" aria-label="Trust Haul Logistics home"><span class="brand-mark">${icon('brand')}</span><span class="brand-type">Trust<span>Haul</span><small>Logistics</small></span></a>`;

function header(page) {
  const current = (target) => page === target ? ' aria-current="page"' : '';
  const links = navigation.map(([href, label]) => `      <a href="${href}"${current(href)}>${label}</a>`).join('\n');
  return `<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header">
  <div class="reading-progress" aria-hidden="true"></div>
  <div class="utility-bar">
    <div class="container utility-inner">
      <span>${icon('pin')} Nepal-wide vehicle delivery</span>
      <span class="utility-hours">${icon('clock')} ${escape(business.hours)}</span>
    </div>
  </div>
  <div class="container header-inner">
    ${brand()}
    <nav id="site-navigation" aria-label="Main navigation">
${links}
    </nav>
    <a href="contact.html#quote" class="header-cta"${current('contact.html')}>Get a Quote ${icon('arrow-up')}</a>
    <button type="button" class="menu-toggle" aria-controls="site-navigation" aria-expanded="false" aria-label="Open navigation" hidden>${icon('menu')}</button>
  </div>
</header>
<script src="site-motion.js" defer></script>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <div class="foot-col footer-brand">
      ${brand()}
      <p>Specialist drive-away delivery for dealerships and vehicle owners across Nepal.</p>
    </div>
    <div class="foot-col footer-links">
      <h2>Explore</h2>
      <a href="services.html">Our services</a>
      <a href="for-dealers.html">For dealers</a>
      <a href="for-owners.html">For owners</a>
      <a href="pricing.html">Pricing</a>
    </div>
    <div class="foot-col footer-contact">
      <h2>Contact</h2>
      <span>${icon('pin')} ${escape(business.location)}</span>
      <span>${icon('mail')} ${email}</span>
      <span>${icon('phone')} ${phone}</span>
      <span>${icon('clock')} ${escape(business.hours)}</span>
    </div>
  </div>
  <div class="container footer-bottom">
    <p>© 2026 ${escape(business.name)}<span>PAN/VAT No.${business.panVatIsPlaceholder ? ' (placeholder)' : ''}: ${escape(business.panVat)}</span></p>
    <a href="privacy.html">Quote request privacy notice</a>
  </div>
</footer>${whatsapp ? `\n<a href="${whatsapp}" class="whatsapp-float" aria-label="Chat on WhatsApp">${icon('chat')}</a>` : ''}`;
}

function sidebar() {
  return `<aside class="contact-sidebar" aria-labelledby="contact-sidebar-heading">
        <span class="kicker">HERE TO HELP</span>
        <h2 id="contact-sidebar-heading">Contact details</h2>
        <div class="contact-item">${icon('phone')}<div>${phone}</div></div>${whatsapp ? `\n        <div class="contact-item">${icon('chat')}<div><a href="${whatsapp}">WhatsApp us</a></div></div>` : ''}
        <div class="contact-item">${icon('mail')}<div>${email}</div></div>
        <div class="contact-item">${icon('pin')}<div>${escape(business.location)}</div></div>
        <div class="contact-item">${icon('clock')}<div>${escape(business.hours)}</div></div>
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
