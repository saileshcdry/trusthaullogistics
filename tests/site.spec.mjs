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
