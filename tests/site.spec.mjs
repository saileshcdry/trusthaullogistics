import { expect, test } from '@playwright/test';

async function expectClearOfHeader(page, locator) {
  await expect(locator).toBeInViewport();
  const [element, header] = await Promise.all([locator.boundingBox(), page.locator('header').boundingBox()]);
  expect(element.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test('quote and service fragment links reveal their content', async ({ page }) => {
  await page.goto('/index.html');
  await page.getByRole('link', { name: 'Get a Quote', exact: true }).first().click();
  await expect(page).toHaveURL(/contact\.html#quote$/);
  await expectClearOfHeader(page, page.getByRole('heading', { name: 'Quote request form' }));
  await page.goto('/index.html');
  await page.getByRole('link', { name: /Vans, Jeeps & Pickups/ }).click();
  await expect(page).toHaveURL(/services\.html#vans-jeeps$/);
  await expectClearOfHeader(page, page.getByRole('heading', { name: 'Passenger Vans, Jeeps & Pickups' }));
});

test('quote form blocks missing fields and posts the expected data (mocked)', async ({ page }) => {
  await page.route('**/thanks.html', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ response: await route.fetch({ method: 'GET' }) });
    } else {
      await route.continue();
    }
  });
  await page.goto('/contact.html#quote');
  const submit = page.getByRole('button', { name: /Submit Quote Request/ });
  const name = page.getByLabel('Your Name');
  const consent = page.getByRole('checkbox', { name: /odometer/ });
  await submit.click();
  await expect(name).toBeFocused();
  await expect(page).toHaveURL(/contact\.html#quote$/);
  await name.fill('QA Test');
  await page.getByLabel('Phone / WhatsApp').fill('+9779800000000');
  await page.getByRole('radio', { name: 'Single vehicle' }).check();
  await page.getByLabel('Vehicle make & model').fill('QA Vehicle');
  await page.getByLabel('Vehicle condition').selectOption('Used (registered)');
  await page.getByLabel('Number of vehicles').selectOption('1');
  await page.getByLabel('Pickup city').fill('Kathmandu');
  await page.getByLabel('Delivery city').fill('Pokhara');
  await submit.click();
  await expect(consent).toBeFocused();
  await consent.check();
  const [request] = await Promise.all([
    page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === '/thanks.html'),
    submit.click(),
  ]);
  const submitted = new URLSearchParams(request.postData());
  expect(submitted.get('form-name')).toBe('quote');
  expect(submitted.get('origin')).toBe('Kathmandu');
  expect(submitted.get('driven_consent')).toBe('Yes');
  expect(submitted.get('bot-field')).toBe('');
  await expect(page.getByRole('heading', { name: /Thank you/ })).toBeVisible();
});

test('keyboard users can skip navigation and open an FAQ', async ({ page }) => {
  await page.goto('/faq.html');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const question = page.locator('summary').filter({ hasText: 'Will my vehicle be driven?' });
  const answer = page.getByText('Yes. We run a driven-delivery service', { exact: false });
  await expect(answer).toBeHidden();
  await question.focus();
  await page.keyboard.press('Enter');
  await expect(answer).toBeVisible();
});

test('mobile navigation can be opened and dismissed with Escape', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'mobile navigation only');
  await page.goto('/index.html');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const menu = page.getByRole('button', { name: 'Open navigation' });
  await expect(navigation).toBeHidden();
  await menu.click();
  const close = page.getByRole('button', { name: 'Close navigation' });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  const services = navigation.getByRole('link', { name: 'Services', exact: true });
  await services.focus();
  await expect(services).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(navigation).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await services.click();
  await expect(page).toHaveURL(/services\.html$/);
});

test('reduced motion leaves the hero and scrolled content visible without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('animation-name', 'none');
  const handover = page.getByRole('heading', { name: 'Know how your vehicle gets there.' });
  await handover.scrollIntoViewIfNeeded();
  await expect(handover).toBeInViewport();
  expect(await page.locator('main').evaluate((main) => main.getAnimations({ subtree: true }).length)).toBe(0);
});

test('primary navigation and quote link still work without JavaScript', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'tests collapsed navigation fallback');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 700 } });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/index.html', testInfo.project.use.baseURL).href);
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await page.getByRole('link', { name: 'Request a Quote', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Quote request form' })).toBeInViewport();
  } finally {
    await context.close();
  }
});

test('GitHub Pages project URL keeps styles, icons, images, and links inside the site', async ({ page }) => {
  const prefix = '/trusthaullogistics/';
  const outsideSite = [];
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith(prefix)) {
      outsideSite.push(url.pathname);
      await route.abort();
      return;
    }
    const file = url.pathname.slice(prefix.length) || 'index.html';
    await route.fulfill({ response: await page.request.get(`/${file}${url.search}`) });
  });
  const iconResponse = page.waitForResponse((response) => response.url().endsWith(`${prefix}assets/icons.svg`));
  await page.goto(prefix);
  expect((await iconResponse).ok()).toBeTruthy();
  await expect(page.locator('.home-hero')).toHaveCSS('position', 'relative');
  await expect.poll(() => page.locator('.hero-photo').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.service-card .icon').first()).toHaveCSS('width', '18px');
  await page.getByRole('link', { name: 'Get a Quote', exact: true }).first().click();
  await expect(page).toHaveURL(/\/trusthaullogistics\/contact\.html#quote$/);
  await expectClearOfHeader(page, page.getByRole('heading', { name: 'Quote request form' }));
  expect(outsideSite).toEqual([]);
});

test('icons stay compact even if the main stylesheet is unavailable', async ({ page }) => {
  await page.route('**/styles.css', (route) => route.abort());
  await page.goto('/index.html');
  const largestIcon = await page.locator('svg.icon').evaluateAll((icons) => Math.max(...icons.map((icon) => {
    const { width, height } = icon.getBoundingClientRect();
    return Math.max(width, height);
  })));
  expect(largestIcon).toBe(16);
});

test('motion reveals the delivery steps and advances the progress bar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/index.html');
  const step = page.locator('.home-process .step').first();
  await step.scrollIntoViewIfNeeded();
  await expect(step).toHaveAttribute('data-revealed', '');
  await expect.poll(() => page.locator('.reading-progress').evaluate((progress) => {
    return new DOMMatrixReadOnly(getComputedStyle(progress).transform).a;
  })).toBeGreaterThan(0.25);
});

test('every page fits compact and intermediate layouts', async ({ page }, testInfo) => {
  const widths = testInfo.project.name === 'mobile' ? [320, 390, 510] : [650, 768, 821, 901, 1024, 1440];
  const files = ['index', 'contact', 'services', 'for-dealers', 'for-owners', 'pricing', 'faq', 'privacy', 'thanks'];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 850 });
    for (const file of files) {
      await page.goto(`/${file}.html`);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${file}.html at ${width}px`).toBeLessThanOrEqual(width);
      const banner = page.locator('.cta-band');
      if (!(await banner.count())) continue;
      const copy = await banner.locator('.cta-copy').boundingBox();
      const action = await banner.getByRole('link').boundingBox();
      const separate = copy.x + copy.width <= action.x + 1 || copy.y + copy.height <= action.y + 1;
      expect(separate, `${file}.html CTA at ${width}px`).toBeTruthy();
    }
  }
});
