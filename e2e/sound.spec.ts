import { expect, test } from '@playwright/test';

test('sound stays off until the player turns it on, and the choice is kept', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  // Count every audio context the page makes and every note it starts.
  await page.addInitScript(() => {
    const w = window as unknown as { __audio: { contexts: number; notes: number }; AudioContext: typeof AudioContext };
    w.__audio = { contexts: 0, notes: 0 };
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        w.__audio.contexts++;
      }
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when?: number) {
      w.__audio.notes++;
      return start.call(this, when);
    };
  });
  const audio = (): Promise<{ contexts: number; notes: number }> => page.evaluate(() => (window as unknown as { __audio: { contexts: number; notes: number } }).__audio);

  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  expect(await audio()).toEqual({ contexts: 0, notes: 0 });

  // Off by default. Other toggles make no sound and no audio context.
  const toggle = page.getByRole('button', { name: /^Sound:/ });
  await expect(toggle).toHaveText('Sound: Off');
  await page.getByRole('button', { name: /^Reduced motion:/ }).click();
  expect(await audio()).toEqual({ contexts: 0, notes: 0 });

  // Turning it on answers with a sound.
  await toggle.click();
  await expect(toggle).toHaveText('Sound: On');
  const on = await audio();
  expect(on.contexts).toBe(1);
  expect(on.notes).toBeGreaterThan(0);

  // Buttons now tick.
  await page.getByRole('button', { name: /^Reduced motion:/ }).click();
  expect((await audio()).notes).toBeGreaterThan(on.notes);

  // The choice survives a reload, and a sealed turn is heard.
  await page.reload();
  await page.getByRole('button', { name: /Quick start/ }).click();
  await page.getByRole('button', { name: 'Take command' }).click();
  const before = (await audio()).notes;
  await page.locator('button[data-action="seal"]').click();
  await expect(page.getByRole('dialog', { name: 'Turn report' })).toBeVisible();
  expect((await audio()).notes).toBeGreaterThan(before);

  // Turning it off silences everything.
  await page.goto('/?e2e');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /^Sound:/ }).click();
  await expect(page.getByRole('button', { name: /^Sound:/ })).toHaveText('Sound: Off');
  const quiet = (await audio()).notes;
  await page.getByRole('button', { name: /^Reduced motion:/ }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  expect((await audio()).notes).toBe(quiet);
  expect(errors).toEqual([]);
});
