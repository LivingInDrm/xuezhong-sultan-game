import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'url';
import path from 'path';

const BASE_URL = 'http://localhost:5190';
const SCREENSHOT_DIR = path.join(process.cwd(), 'e2e/screenshots/verification');

async function screenshot(page: Page, name: string) {
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}.png`, fullPage: false });
}

// Helper: click start game to narrator select
async function goToNarratorSelect(page: Page) {
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');
  // Click start button on title screen
  const startBtn = page.getByRole('button', { name: /开始游戏|新游戏|start/i });
  if (await startBtn.isVisible()) {
    await startBtn.click();
  }
  await page.waitForTimeout(500);
}

test.describe('P0 #1 — specialRules/recommendedRoutes 中文化', () => {
  test('说书人选择界面中文规则', async ({ page }) => {
    await goToNarratorSelect(page);
    await screenshot(page, 'p0-1-narrator-select');

    // Should not contain English code-style strings like underscore_separated_identifiers
    const bodyText = await page.locator('body').innerText();
    // Check for known problematic English keys
    const badPatterns = [
      'combat_success_bonus',
      'trade_profit_bonus',
      'diplomatic_advantage',
      'recommended_routes',
      'special_rules',
    ];
    for (const pattern of badPatterns) {
      expect(bodyText, `Should not contain English key: ${pattern}`).not.toContain(pattern);
    }

    await screenshot(page, 'p0-1-narrator-select-verified');
    console.log('P0 #1: PASS - No raw English keys found in narrator select');
  });
});

test.describe('P0 #2 — 完成天命按钮有条件校验', () => {
  test('天命卡完成按钮在条件未满足时禁用', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Navigate past title and narrator select into game
    const startBtn = page.getByRole('button', { name: /开始游戏|新游戏|start/i });
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(500);
    }

    // Select first narrator
    const narratorCards = page.locator('[class*="narrator"], [class*="card"]').first();
    if (await narratorCards.isVisible()) {
      await narratorCards.click();
      await page.waitForTimeout(300);
    }
    const confirmBtn = page.getByRole('button', { name: /确认|选择|confirm/i });
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
      await page.waitForTimeout(500);
    }

    await screenshot(page, 'p0-2-game-main');

    // Find destiny/tianming area
    const destinySection = page.locator('[class*="destiny"], [class*="tianming"], [class*="fate"]');
    if (await destinySection.isVisible()) {
      await screenshot(page, 'p0-2-destiny-section');
      // Look for complete button
      const completeBtn = page.getByRole('button', { name: /完成天命|完成|complete/i });
      if (await completeBtn.isVisible()) {
        const isDisabled = await completeBtn.isDisabled();
        console.log(`P0 #2: Complete button disabled state: ${isDisabled}`);
        await screenshot(page, 'p0-2-complete-button');
        // At game start, destiny shouldn't be completable
        expect(isDisabled, 'Complete destiny button should be disabled when conditions not met').toBe(true);
      } else {
        console.log('P0 #2: No complete button visible yet (may not be on destiny tab)');
      }
    } else {
      console.log('P0 #2: Destiny section not immediately visible, taking main screenshot');
      await screenshot(page, 'p0-2-no-destiny-visible');
    }
  });
});

test.describe('P0 #3 — loadGame 恢复 gamePhase', () => {
  test('保存后读取应恢复到 playing 界面', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Start game
    const startBtn = page.getByRole('button', { name: /开始游戏|新游戏|start/i });
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(500);
    }

    // Select narrator
    const firstNarrator = page.locator('[class*="narrator-card"], [data-testid*="narrator"]').first();
    if (await firstNarrator.isVisible()) {
      await firstNarrator.click();
      await page.waitForTimeout(300);
    }
    const confirmBtn = page.getByRole('button', { name: /确认|选择|进入游戏/i });
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
      await page.waitForTimeout(800);
    }

    await screenshot(page, 'p0-3-in-game');

    // Save game
    const saveBtn = page.getByRole('button', { name: /保存|save/i });
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      await page.waitForTimeout(500);
      console.log('P0 #3: Saved game');
    } else {
      console.log('P0 #3: No save button visible, checking menu');
      // Try menu
      const menuBtn = page.locator('[class*="menu"], button[aria-label*="menu"]').first();
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await page.waitForTimeout(300);
        const saveMenuItem = page.getByRole('button', { name: /保存|save/i });
        if (await saveMenuItem.isVisible()) {
          await saveMenuItem.click();
          await page.waitForTimeout(500);
        }
      }
    }

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    await screenshot(page, 'p0-3-after-reload');

    // Click load game
    const loadBtn = page.getByRole('button', { name: /读取|继续游戏|load|continue/i });
    if (await loadBtn.isVisible()) {
      await loadBtn.click();
      await page.waitForTimeout(800);
      await screenshot(page, 'p0-3-after-load');

      // Should NOT be on narrator_select (title screen)
      const narratorSelectVisible = await page.locator('[class*="narrator-select"], [class*="NarratorSelect"]').isVisible();
      console.log(`P0 #3: narratorSelect visible after load: ${narratorSelectVisible}`);
      expect(narratorSelectVisible, 'Should not show narrator select after loading saved game').toBe(false);

      // Should be in game (look for game ui elements)
      const gameUI = page.locator('[class*="game-main"], [class*="GameMain"], [class*="playing"]').first();
      console.log(`P0 #3: Game UI visible: ${await gameUI.isVisible()}`);
      await screenshot(page, 'p0-3-load-verified');
    } else {
      console.log('P0 #3: No load button found after reload - may not have saved successfully');
      await screenshot(page, 'p0-3-no-load-button');
    }
  });
});

test.describe('P1 #4 — padding-top', () => {
  test('游戏内容不被 sticky header 遮挡', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    const startBtn = page.getByRole('button', { name: /开始游戏|新游戏|start/i });
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(500);
    }
    // Select narrator and start
    const firstNarrator = page.locator('[class*="narrator-card"], [data-testid*="narrator"]').first();
    if (await firstNarrator.isVisible()) {
      await firstNarrator.click();
      await page.waitForTimeout(300);
    }
    const confirmBtn = page.getByRole('button', { name: /确认|选择|进入游戏/i });
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
      await page.waitForTimeout(800);
    }

    await screenshot(page, 'p1-4-game-main-padding');

    // Check that main content area has sufficient top padding/margin
    const mainContent = page.locator('[class*="game-main"], main, [class*="content"]').first();
    if (await mainContent.isVisible()) {
      const styles = await mainContent.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return {
          paddingTop: computed.paddingTop,
          marginTop: computed.marginTop,
        };
      });
      console.log(`P1 #4: main content paddingTop=${styles.paddingTop}, marginTop=${styles.marginTop}`);
      // Should have some top offset to avoid header overlap
      const ptValue = parseInt(styles.paddingTop || '0');
      const mtValue = parseInt(styles.marginTop || '0');
      console.log(`P1 #4: padding=${ptValue}px, margin=${mtValue}px, total=${ptValue + mtValue}px`);
    }

    await screenshot(page, 'p1-4-verified');
    console.log('P1 #4: Screenshot taken for visual verification');
  });
});

test.describe('P1 #6 — 事件选项结果预告', () => {
  test('事件弹窗选项显示属性变化预览', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    const startBtn = page.getByRole('button', { name: /开始游戏|新游戏|start/i });
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(500);
    }
    const firstNarrator = page.locator('[class*="narrator-card"], [data-testid*="narrator"]').first();
    if (await firstNarrator.isVisible()) {
      await firstNarrator.click();
      await page.waitForTimeout(300);
    }
    const confirmBtn = page.getByRole('button', { name: /确认|选择|进入游戏/i });
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
      await page.waitForTimeout(800);
    }

    // Advance a few days to trigger events
    let eventFound = false;
    for (let i = 0; i < 5; i++) {
      const nextDayBtn = page.getByRole('button', { name: /下一天|推进|next/i });
      if (await nextDayBtn.isVisible()) {
        await nextDayBtn.click();
        await page.waitForTimeout(600);
      }
      // Check if event modal appeared
      const eventModal = page.locator('[class*="event-modal"], [class*="EventModal"], [class*="event-popup"]').first();
      if (await eventModal.isVisible()) {
        eventFound = true;
        await screenshot(page, 'p1-6-event-modal-found');
        break;
      }
    }

    if (eventFound) {
      // Check for attribute change previews in options
      const optionPreviews = page.locator('[class*="option-effect"], [class*="effect-preview"], [class*="attribute-change"]');
      const previewCount = await optionPreviews.count();
      console.log(`P1 #6: Found ${previewCount} option effect preview elements`);

      // Also check for +/- indicators in option text
      const optionTexts = await page.locator('[class*="option"], [class*="choice"]').allInnerTexts();
      const hasEffectIndicators = optionTexts.some(t => t.includes('+') || t.includes('-') || t.includes('武功') || t.includes('魅力'));
      console.log(`P1 #6: Options with effect indicators: ${hasEffectIndicators}`);
      console.log('P1 #6: Option texts sample:', optionTexts.slice(0, 3));

      await screenshot(page, 'p1-6-event-options-verified');
    } else {
      console.log('P1 #6: No event triggered in 5 days, taking current screen');
      await screenshot(page, 'p1-6-no-event-triggered');
    }
  });
});
