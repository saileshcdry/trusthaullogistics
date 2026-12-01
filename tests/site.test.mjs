import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'parse5';

const root = new URL('../', import.meta.url);
const origin = 'https://site.test';
const pages = new Map();

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}
const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const readNodes = (file) => [...elements(parse(readFileSync(new URL(file, root), 'utf8')))];
const iconIds = new Set(readNodes('assets/icons.svg').filter((node) => node.tagName === 'symbol').map((node) => attr(node, 'id')));

for (const name of readdirSync(root).filter((path) => path.endsWith('.html'))) {
  const nodes = readNodes(name);
  pages.set(`/${name}`, { nodes, ids: nodes.map((node) => attr(node, 'id')).filter(Boolean) });
}

function localTarget(raw, from) {
  const url = new URL(raw, `${origin}${from}`);
  if (url.origin !== origin) return null;
  return { path: decodeURIComponent(url.pathname), fragment: decodeURIComponent(url.hash.slice(1)) };
}

for (const [path, { nodes, ids }] of pages) {
  test(`${path} has valid local links and landmarks`, () => {
    assert.equal(ids.length, new Set(ids).size, 'duplicate IDs');
    assert.equal(nodes.filter((node) => node.tagName === 'main' && attr(node, 'id') === 'main-content').length, 1);
    assert.equal(nodes.filter((node) => node.tagName === 'h1').length, 1);
    for (const node of nodes) {
      for (const attribute of ['href', 'src', 'action']) {
        const raw = attr(node, attribute);
        if (!raw) continue;
        const target = localTarget(raw, path);
        if (!target) continue;
        if (attribute !== 'action') assert.ok(!raw.startsWith('/'), `${path}: use a path relative to the site for ${raw}`);
        const filePath = target.path.endsWith('/') ? `${target.path}index.html` : target.path;
        const file = new URL(`.${filePath}`, root);
        const link = `${path}: ${attribute}="${raw}"`;
        assert.ok(file.href.startsWith(root.href) && existsSync(file) && statSync(file).isFile(), link);
        if (target.fragment) {
          const found = filePath === '/assets/icons.svg' ? iconIds.has(target.fragment) : pages.get(filePath)?.ids.includes(target.fragment);
          assert.ok(found, link);
        }
      }
    }
  });
}

test('quote markup keeps the Netlify contract and visible controls are labeled', () => {
  const { nodes } = pages.get('/contact.html');
  const form = nodes.find((node) => node.tagName === 'form' && attr(node, 'name') === 'quote');
  assert.ok(form);
  assert.equal(attr(form, 'method'), 'POST');
  assert.equal(attr(form, 'action'), '/thanks.html');
  assert.equal(attr(form, 'data-netlify'), 'true');
  const formNodes = [...elements(form)];
  const field = (name) => formNodes.find((node) => attr(node, 'name') === name && node !== form);
  assert.equal(attr(field('form-name'), 'value'), 'quote');
  assert.equal(attr(form, 'netlify-honeypot'), 'bot-field');
  assert.ok(field('bot-field'));
  for (const name of ['name', 'phone', 'vehicle', 'condition', 'quantity', 'pickup_date', 'origin', 'destination', 'notes']) {
    const id = attr(field(name), 'id');
    assert.ok(id && formNodes.some((node) => node.tagName === 'label' && attr(node, 'for') === id), `${name} requires a label`);
  }
  for (const name of ['phone', 'name', 'vehicle', 'origin', 'destination', 'driven_consent']) {
    assert.notEqual(attr(field(name), 'required'), undefined, `${name} should be required`);
  }
});

test('public contact links do not send requests to the placeholder phone', () => {
  const business = JSON.parse(readFileSync(new URL('site/business.json', root), 'utf8'));
  if (!business.phoneIsPlaceholder) return;
  for (const [path, { nodes }] of pages) {
    const links = nodes.filter((node) => node.tagName === 'a').map((node) => attr(node, 'href') ?? '');
    assert.ok(!links.some((href) => href === `tel:${business.phone}` || href.startsWith(`https://wa.me/${business.phone.slice(1)}`)), path);
  }
});


test('each decorative SVG has explicit compact fallback dimensions', () => {
  for (const [path, { nodes }] of pages) {
    const icons = nodes.filter((node) => node.tagName === 'svg' && attr(node, 'class') === 'icon');
    assert.ok(icons.length, path);
    for (const icon of icons) {
      assert.equal(attr(icon, 'width'), '16', path);
      assert.equal(attr(icon, 'height'), '16', path);
    }
  }
});

test('Netlify uses canonical HTML URLs for extensionless links', () => {
  const redirects = readFileSync(new URL('_redirects', root), 'utf8').split(/\r?\n/);
  for (const route of pages.keys()) {
    const alias = route.slice(0, -'.html'.length);
    assert.ok(redirects.includes(`${alias} ${route} 301`));
    assert.ok(redirects.includes(`${alias}/ ${route} 301`));
  }
  assert.match(readFileSync(new URL('netlify.toml', root), 'utf8'), /^\[build\.processing\.html\]\s+pretty_urls\s*=\s*false/m);
});
