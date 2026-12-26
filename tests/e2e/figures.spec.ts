import { expect, test } from '@playwright/test';
import { renderScene } from '../../shared/render-svg';

const striped = renderScene({ width: 100, height: 100, elements: [{ shape: 'square', x: 50, y: 50, size: 70, rotation: 0, fill: 'hatched', line: 'solid' }] });

test('stripes still draw when a closed panel higher up also has them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Today's practice" }).waitFor();
  const target = page.locator('#striped');
  const picture = async (before: string) => {
    await page.evaluate(
      ([panel, svg]) => {
        document.getElementById('root')!.innerHTML = `${panel}<div id="striped" style="width:100px;height:100px">${svg}</div>`;
      },
      [before, striped],
    );
    return target.screenshot();
  };
  const alone = await picture('');
  const below = await picture(`<details><summary>Question 1</summary>${striped}</details>`);
  // A blank square compresses far smaller than a striped one.
  expect(below.length).toBeGreaterThan(alone.length * 0.8);
});
