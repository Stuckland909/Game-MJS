import { expect, test } from '@playwright/test';

type Hook = { __mg: { become: (c: string, l: number, s?: string) => void; skirmish: (seed: number) => void; sealWithBot: () => void } };

test('a Naturalist keeps a kennel, meets a wild beast on a skirmish field and takes it home', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();
  await page.evaluate(() => (window as unknown as Hook).__mg.become('ranger', 14, 'naturalist'));
  await page.locator('button[data-action="difficulty"][data-value="easy"]').click();

  // The kennel: the wolf at first, the beast of the race ready, the wild ones still to be tamed.
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  const kennel = page.locator('.companions');
  await expect(kennel.getByRole('heading', { name: 'The kennel' })).toBeVisible();
  await expect(kennel.locator('li', { hasText: 'Grey Wolf' })).toContainText('At your side.');
  await expect(kennel.locator('li', { hasText: 'Sabre Cat' })).toContainText('Not yet tamed.');
  await expect(kennel.locator('li', { hasText: 'Young Drake' })).toContainText('Needs level 20. Needs the Dragon-Speaker talent.');
  await expect(kennel.locator('button[data-action="bond"]')).toHaveCount(1);
  await kennel.locator('li', { hasText: 'Warhound' }).getByRole('button', { name: 'Keep at your side' }).click();
  await expect(kennel.locator('li', { hasText: 'Warhound' })).toContainText('At your side.');
  await page.locator('button[data-action="title"]').last().click();

  // A known field with a sabre cat between the lines.
  await page.evaluate(() => (window as unknown as Hook).__mg.skirmish(12));
  await page.getByRole('button', { name: 'Take command' }).click();
  await expect(page.locator('svg.board .wild-mark')).toHaveCount(1);
  await expect(page.locator('.wild-note')).toContainText('Wild Sabre Cat at');
  await expect(page.locator('.wild-note')).toContainText('It answers a Naturalist of level 14.');
  await expect(page.locator('svg.board [aria-label*="wild Sabre Cat"]')).toHaveCount(1);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  let tamedLine = false;
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => (window as unknown as Hook).__mg.sealWithBot());
    if (await page.getByText('tames the wild Sabre Cat').count()) tamedLine = true;
    await page.locator('button[data-action="close-report"]').click();
    if (await page.getByRole('heading', { name: /^(Victory|Defeat)$/ }).count()) break;
  }
  expect(tamedLine).toBe(true);
  await expect(page.getByRole('heading', { name: 'Victory', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tamed: Sabre Cat' })).toBeVisible();

  // It waits in the kennel and can be kept, and the choice survives a reload.
  await page.locator('button[data-action="title"]').last().click();
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  await kennel.locator('li', { hasText: 'Sabre Cat' }).getByRole('button', { name: 'Keep at your side' }).click();
  await expect(kennel.locator('li', { hasText: 'Sabre Cat' })).toContainText('At your side.');
  await page.reload();
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  await expect(kennel.locator('li', { hasText: 'Sabre Cat' })).toContainText('At your side.');
  expect(errors).toEqual([]);
});

test('a warlock binds a stronger demon at level 14', async ({ page }) => {
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.locator('button[data-action="title"]').last().click();
  await page.evaluate(() => (window as unknown as Hook).__mg.become('warlock', 14));
  await page.getByRole('button', { name: "Commander's sheet" }).click();
  const circle = page.locator('.companions');
  await expect(circle.getByRole('heading', { name: 'Bound demons' })).toBeVisible();
  await expect(circle.locator('li')).toHaveCount(3);
  await expect(circle.locator('li', { hasText: 'Pit Warden' })).toContainText('Needs level 18.');
  await circle.getByRole('button', { name: 'Keep at your side' }).click();
  await expect(circle.getByText('At your side.')).toHaveCount(1);
  await expect(circle.locator('li').nth(1)).toContainText('At your side.');
});
