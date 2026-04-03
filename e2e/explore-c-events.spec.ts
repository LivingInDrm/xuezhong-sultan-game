import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = 'e2e/screenshots/explore-c';

// Helper: wait for app to load
async function waitForAppLoad(page: Page) {
  await page.waitForTimeout(2000);
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 10000 });
}

// Helper: get current day from the UI
async function getCurrentDay(page: Page): Promise<number> {
  const dayText = await page.locator('text=/第.*天/').first().textContent();
  return parseInt(dayText?.match(/\d+/)?.[0] || '1');
}

// Helper: get current gold from the UI
async function getCurrentGold(page: Page): Promise<number> {
  // Gold is shown as "银两：XXX"
  const goldEl = page.locator('text=/银两/').first();
  const parent = goldEl.locator('..');
  const text = await parent.textContent();
  const match = text?.match(/银两[：:]\s*(\d+)/);
  return parseInt(match?.[1] || '0');
}

// Helper: click "下一天" button
async function nextDay(page: Page) {
  await page.locator('button', { hasText: '下一天' }).click();
  await page.waitForTimeout(300);
}

// Helper: save game to a slot
async function saveGame(page: Page, slot: number) {
  // The UI only has a single save/load button (slot 1 by default)
  // We'll use evaluate to save to specific slots
  await page.evaluate((s) => {
    const state = JSON.parse(JSON.stringify(
      // Access Zustand store from window
      (window as any).__zustand_store || {}
    ));
    // Direct localStorage save
    const gameState = {
      version: '1.0.0',
      saveDate: new Date().toISOString(),
      saveSlot: s,
      gameState: state,
    };
    localStorage.setItem(`save_slot_${s}`, JSON.stringify(gameState));
  }, slot);
}

// Helper: save game via UI button
async function saveGameUI(page: Page) {
  await page.locator('button', { hasText: '保存' }).click();
  await page.waitForTimeout(500);
}

// Helper: load game via UI button
async function loadGameUI(page: Page) {
  await page.locator('button', { hasText: '读取' }).click();
  await page.waitForTimeout(500);
}

// Helper: navigate to events tab
async function goToEventsTab(page: Page) {
  await page.locator('button').filter({ hasText: '事件' }).click();
  await page.waitForTimeout(800);
}

// Helper: navigate to main tab
async function goToMainTab(page: Page) {
  await page.locator('button').filter({ hasText: '主界面' }).click();
  await page.waitForTimeout(800);
}

// Helper: navigate to characters tab
async function goToCharactersTab(page: Page) {
  await page.locator('button').filter({ hasText: '角色' }).click();
  await page.waitForTimeout(800);
}

// Helper: get game state from store via page.evaluate
async function getGameState(page: Page): Promise<any> {
  return page.evaluate(() => {
    // Try to access Zustand store state
    const storeData = localStorage.getItem('save_slot_1');
    if (storeData) {
      return JSON.parse(storeData);
    }
    return null;
  });
}

// Helper: collect visible text from page for debugging
async function getPageDebugInfo(page: Page): Promise<string> {
  return page.evaluate(() => document.body.innerText.substring(0, 2000));
}

// ============================================================================
// TEST SUITE: Event System Exploration
// ============================================================================
test.describe('探索路径C：事件系统 + 骰子判定 + 存档', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage to start fresh
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitForAppLoad(page);
  });

  // ==========================================================================
  // SECTION 1: Event System Basics
  // ==========================================================================
  test.describe('1. 事件系统基础', () => {
    test('1.1 初始可用事件列表检查', async ({ page }) => {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/1.1-initial-main.png`, fullPage: true });

      // Check main page shows available events
      const mainContent = await page.content();

      // Go to events tab to see all events
      await goToEventsTab(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/1.1-events-tab.png`, fullPage: true });

      // Count visible event cards
      const eventCards = page.locator('.paper-card').filter({ hasText: /天命|主线|支线|随机/ });
      const eventCount = await eventCards.count();
      console.log(`[事件系统] 事件列表中可见事件数量: ${eventCount}`);

      // Check specific initial events are shown
      const allEventsText = await page.locator('main').textContent();
      const expectedEvents = ['天命压迫', '听潮湖畔', '王府盛宴', '结拜兄弟', '市集奇遇'];
      const foundEvents: string[] = [];
      const missingEvents: string[] = [];

      for (const eventName of expectedEvents) {
        if (allEventsText?.includes(eventName)) {
          foundEvents.push(eventName);
        } else {
          missingEvents.push(eventName);
        }
      }

      console.log(`[事件系统] 初始可用事件: ${foundEvents.join(', ')}`);
      console.log(`[事件系统] 缺失的初始事件: ${missingEvents.join(', ') || '无'}`);

      // All initial events should be visible in events tab
      expect(foundEvents.length).toBeGreaterThan(0);
    });

    test('1.2 触发主线事件 - 天命压迫(event_1)', async ({ page }) => {
      // This is the core first event - accept or refuse destiny
      await goToMainTab(page);
      await page.waitForTimeout(500);

      // Find and click 天命压迫 event
      const event1 = page.locator('text=天命压迫').first();
      if (await event1.isVisible()) {
        await event1.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/1.2-event1-modal.png`, fullPage: true });

        // Check event modal appears
        const modalContent = await page.content();
        const hasChoices = modalContent.includes('选择你的行动') || modalContent.includes('接受天命');
        console.log(`[事件系统] 天命压迫模态框是否显示选项: ${hasChoices}`);

        // Check both choices are visible
        const acceptChoice = page.locator('text=接受天命卡').first();
        const refuseChoice = page.locator('text=拒绝天命').first();

        const acceptVisible = await acceptChoice.isVisible().catch(() => false);
        const refuseVisible = await refuseChoice.isVisible().catch(() => false);

        console.log(`[事件系统] 接受天命选项可见: ${acceptVisible}`);
        console.log(`[事件系统] 拒绝天命选项可见: ${refuseVisible}`);

        // Choose accept
        if (acceptVisible) {
          await acceptChoice.click();
          await page.waitForTimeout(1500);
          await page.screenshot({ path: `${SCREENSHOT_DIR}/1.2-event1-accepted.png`, fullPage: true });

          // Check result display
          const resultContent = await page.content();
          const hasResult = resultContent.includes('成功') || resultContent.includes('庙堂权势');
          console.log(`[事件系统] 接受天命后是否显示结果: ${hasResult}`);
        }
      } else {
        console.log('[BUG] 天命压迫事件在主界面不可见');
      }
    });

    test('1.3 触发主线事件 - 拒绝天命 (Game Over路径)', async ({ page }) => {
      const event1 = page.locator('text=天命压迫').first();
      if (await event1.isVisible()) {
        await event1.click();
        await page.waitForTimeout(800);

        // Choose refuse
        const refuseChoice = page.locator('text=拒绝天命').first();
        if (await refuseChoice.isVisible()) {
          await refuseChoice.click();
          await page.waitForTimeout(2000);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/1.3-event1-refused-gameover.png`, fullPage: true });

          // Check if game over screen or ending is shown
          const content = await page.content();
          const hasGameOver = content.includes('Game Over') || content.includes('勇气可嘉');
          console.log(`[事件系统] 拒绝天命是否触发Game Over: ${hasGameOver}`);
          // BUG: If no game over screen appears, the ending consequence type is not handled in UI
        }
      }
    });

    test('1.4 触发支线事件 - 听潮湖畔(event_2)', async ({ page }) => {
      // event_2 requires character jiangni - she's recruited at init
      const event2 = page.locator('text=听潮湖畔').first();
      if (await event2.isVisible()) {
        await event2.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/1.4-event2-modal.png`, fullPage: true });

        // Check choices - these have attribute requirements
        const content = await page.content();
        const hasVirtueChoice = content.includes('仁德选项');
        const hasMartialChoice = content.includes('武功选项');
        const hasStrategyChoice = content.includes('谋略选项');

        console.log(`[事件系统] 听潮湖畔选项: 仁德=${hasVirtueChoice}, 武功=${hasMartialChoice}, 谋略=${hasStrategyChoice}`);

        // Initial attrs: martial=3, strategy=4, virtue=3
        // Virtue choice requires virtue>=5 -> should be LOCKED
        // Martial choice requires martial>=6 -> should be LOCKED
        // Strategy choice requires strategy>=6 -> should be LOCKED
        // All choices should be disabled!

        const disabledCount = await page.locator('button[disabled]').count();
        const enabledChoiceButtons = page.locator('button:not([disabled])').filter({ hasText: /选项/ });
        const enabledCount = await enabledChoiceButtons.count();

        console.log(`[事件系统] 听潮湖畔 - 禁用按钮数: ${disabledCount}, 可用选项数: ${enabledCount}`);
        console.log(`[BUG-CHECK] 所有选项应被禁用（属性不足），实际可用: ${enabledCount}`);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/1.4-event2-choices-disabled.png`, fullPage: true });

        // Close modal
        await page.locator('button').filter({ hasText: '×' }).first().click();
        await page.waitForTimeout(500);
      }
    });

    test('1.5 触发随机事件 - 市集奇遇(event_10)', async ({ page }) => {
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/1.5-event10-modal.png`, fullPage: true });

        // Check all 4 choices
        const content = await page.content();
        const hasAntique = content.includes('古董商人');
        const hasBeggar = content.includes('江湖乞丐');
        const hasBook = content.includes('书摊');
        const hasLeave = content.includes('离开市集');

        console.log(`[事件系统] 市集奇遇选项: 古董=${hasAntique}, 乞丐=${hasBeggar}, 书摊=${hasBook}, 离开=${hasLeave}`);

        // Try buying the book (cost 100, we have 500) - no dice check
        const bookOption = page.locator('button').filter({ hasText: '书摊' }).first();
        if (await bookOption.isVisible()) {
          await bookOption.click();
          await page.waitForTimeout(2000);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/1.5-event10-book-result.png`, fullPage: true });

          // Check if martial increased
          const newContent = await page.content();
          const hasResult = newContent.includes('武功+1') || newContent.includes('成功');
          console.log(`[事件系统] 购买书摊结果: ${hasResult}`);
        }
      }
    });

    test('1.6 事件列表 - 所有55个事件展示', async ({ page }) => {
      await goToEventsTab(page);
      await page.waitForTimeout(1000);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/1.6-all-events.png`, fullPage: true });

      // Count event cards in the events tab
      // The events tab shows ALL events from the events data
      const allEventNames = await page.locator('h3').allTextContents();
      console.log(`[事件系统] 事件页面中显示的事件数: ${allEventNames.length}`);
      console.log(`[事件系统] 事件名称: ${allEventNames.join(', ')}`);

      // Check for event type labels
      const mainCount = await page.locator('text=主线').count();
      const sideCount = await page.locator('text=支线').count();
      const destinyCount = await page.locator('text=天命').count();
      const randomCount = await page.locator('text=随机').count();

      console.log(`[事件系统] 类型分布: 主线=${mainCount}, 支线=${sideCount}, 天命=${destinyCount}, 随机=${randomCount}`);
    });
  });

  // ==========================================================================
  // SECTION 2: Dice Roll System
  // ==========================================================================
  test.describe('2. 骰子判定系统', () => {
    test('2.1 骰子系统基本测试 - 天命卡事件骰子', async ({ page }) => {
      // Start event_6 (富贵令：王府盛宴) which requires dice check
      // But event_6 requires 5 gold characters - likely not available to start properly
      // Use event_7 instead (结拜兄弟 - easier)
      const event7 = page.locator('text=结拜兄弟').first();
      if (await event7.isVisible()) {
        await event7.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/2.1-event7-modal.png`, fullPage: true });

        // Check if dice choice is available
        const content = await page.content();
        const hasDiceCheck = content.includes('骰子判定') || content.includes('需要骰子');
        console.log(`[骰子] 结拜兄弟是否显示骰子需求: ${hasDiceCheck}`);

        // Try selecting the choice with dice check
        const choiceBtn = page.locator('button').filter({ hasText: '选择江湖游侠温华' }).first();
        if (await choiceBtn.isVisible()) {
          await choiceBtn.click();
          await page.waitForTimeout(1000);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/2.1-event7-dice-setup.png`, fullPage: true });

          // Check if dice roll UI appears
          const diceContent = await page.content();
          const hasDiceUI = diceContent.includes('投掷骰子') || diceContent.includes('投掷');
          console.log(`[骰子] 骰子投掷UI是否显示: ${hasDiceUI}`);

          // Critical check: dice count = sum(virtue + martial) - difficulty
          // virtue=3, martial=3, difficulty=3 => count = 6 - 3 = 3
          // But what if count <= 0? The UI should handle this edge case!
          const diceCountText = await page.locator('text=/投掷.*个骰子/').first().textContent().catch(() => '');
          console.log(`[骰子] 骰子数量文本: ${diceCountText}`);

          // Click roll dice button
          const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
          if (await rollBtn.isVisible()) {
            await rollBtn.click();
            await page.waitForTimeout(2500); // Wait for animation (1500ms roll + 500ms delay)

            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.1-event7-dice-result.png`, fullPage: true });

            // Check dice result
            const resultContent = await page.content();
            const hasSuccessMsg = resultContent.includes('成功');
            const hasFailMsg = resultContent.includes('失败');
            console.log(`[骰子] 骰子结果: 成功=${hasSuccessMsg}, 失败=${hasFailMsg}`);
          }

          // Wait for auto-close
          await page.waitForTimeout(4000);
        }
      }
    });

    test('2.2 骰子计数负数/零值边界测试', async ({ page }) => {
      // event_6 (王府盛宴) dice check: attributes=['strategy','virtue'], difficulty=7
      // strategy=4, virtue=3 => sum=7, count=7-7=0
      // This is a critical edge case!

      const event6 = page.locator('text=王府盛宴').first();
      if (await event6.isVisible()) {
        await event6.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/2.2-event6-modal.png`, fullPage: true });

        const choiceBtn = page.locator('button').filter({ hasText: '举办盛大宴席' }).first();
        if (await choiceBtn.isVisible()) {
          await choiceBtn.click();
          await page.waitForTimeout(1000);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/2.2-event6-dice-zero.png`, fullPage: true });

          // Check: count = strategy(4) + virtue(3) - difficulty(7) = 0
          // With 0 dice, there should be 0 successes, guaranteed fail
          // But the UI/logic might crash with count=0 or negative!
          const diceText = await page.locator('text=/投掷.*个骰子/').first().textContent().catch(() => 'NOT_FOUND');
          console.log(`[骰子BUG] 王府盛宴骰子数: ${diceText}`);
          console.log(`[骰子BUG] 期望骰子数=0(strategy 4 + virtue 3 - difficulty 7), 实际显示: ${diceText}`);

          // Check if dice roll button is still visible/clickable
          const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
          const rollVisible = await rollBtn.isVisible().catch(() => false);
          console.log(`[骰子BUG] 骰子数为0时投掷按钮可见: ${rollVisible}`);

          if (rollVisible) {
            await rollBtn.click();
            await page.waitForTimeout(2500);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.2-event6-zero-dice-result.png`, fullPage: true });
          }

          await page.waitForTimeout(4000);
        }
      }
    });

    test('2.3 骰子负数测试 - 高难度事件', async ({ page }) => {
      // Go to events tab, find high-difficulty events
      await goToEventsTab(page);
      await page.waitForTimeout(500);

      // event_28 挑战天下第一: difficulty=10, attributes=['martial'], martial=3
      // count = 3 - 10 = -7 => NEGATIVE dice count!
      const event28 = page.locator('text=挑战天下第一').first();
      if (await event28.isVisible()) {
        await event28.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/2.3-event28-modal.png`, fullPage: true });

        // The choice requires martial>=10, which we don't have (3)
        // Check if the button is disabled
        const challengeBtn = page.locator('button').filter({ hasText: '发起挑战' }).first();
        const isDisabled = await challengeBtn.getAttribute('disabled').catch(() => null);
        console.log(`[骰子] 挑战天下第一按钮禁用状态: ${isDisabled !== null}`);

        // Close
        await page.locator('button').filter({ hasText: '×' }).first().click();
      }
    });

    test('2.4 骰子动画流畅度测试', async ({ page }) => {
      // Use event_10 market choices that have no dice check
      // Then trigger an event with dice
      const event7 = page.locator('text=结拜兄弟').first();
      if (await event7.isVisible()) {
        await event7.click();
        await page.waitForTimeout(800);

        const choiceBtn = page.locator('button').filter({ hasText: '选择江湖游侠温华' }).first();
        if (await choiceBtn.isVisible()) {
          await choiceBtn.click();
          await page.waitForTimeout(500);

          // Screenshot during rolling animation
          const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
          if (await rollBtn.isVisible()) {
            await rollBtn.click();

            // Take screenshots during animation
            await page.waitForTimeout(200);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.4-dice-anim-1.png` });
            await page.waitForTimeout(400);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.4-dice-anim-2.png` });
            await page.waitForTimeout(400);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.4-dice-anim-3.png` });
            await page.waitForTimeout(500);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/2.4-dice-anim-final.png` });

            // Wait for animation to complete
            await page.waitForTimeout(1500);

            // Check rolling state text
            const content = await page.content();
            const hadRollingText = content.includes('投掷中');
            console.log(`[骰子动画] 投掷中文本是否出现过（此时可能已结束）: 检查截图`);
          }
          await page.waitForTimeout(4000);
        }
      }
    });

    test('2.5 多次骰子测试 - 随机性验证', async ({ page }) => {
      // We test dice randomness by triggering the same event multiple times
      // using save/load mechanism
      const results: Array<{ successes: number; rolls: number[] }> = [];

      for (let trial = 0; trial < 5; trial++) {
        // Clear and reload for fresh state
        if (trial > 0) {
          await page.evaluate(() => localStorage.clear());
          await page.reload();
          await waitForAppLoad(page);
        }

        const event7 = page.locator('text=结拜兄弟').first();
        if (await event7.isVisible()) {
          await event7.click();
          await page.waitForTimeout(600);

          const choiceBtn = page.locator('button').filter({ hasText: '选择江湖游侠温华' }).first();
          if (await choiceBtn.isVisible()) {
            await choiceBtn.click();
            await page.waitForTimeout(500);

            const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
            if (await rollBtn.isVisible()) {
              await rollBtn.click();
              await page.waitForTimeout(2500);

              // Capture result
              const resultText = await page.locator('text=/次成功/').first().textContent().catch(() => '');
              const successMatch = resultText?.match(/(\d+)\s*次成功/);
              const successes = parseInt(successMatch?.[1] || '0');
              results.push({ successes, rolls: [] });
              console.log(`[骰子随机性] 试验 ${trial + 1}: ${successes} 次成功`);
            }

            await page.waitForTimeout(4000);
          }
        }
      }

      // Check randomness - not all results should be the same
      const uniqueResults = new Set(results.map(r => r.successes));
      console.log(`[骰子随机性] 5次试验中不同结果数: ${uniqueResults.size}`);
      console.log(`[骰子随机性] 结果分布: ${results.map(r => r.successes).join(', ')}`);

      if (results.length >= 3) {
        await page.screenshot({ path: `${SCREENSHOT_DIR}/2.5-dice-randomness.png` });
      }
    });

    test('2.6 骰子成功阈值验证 (successThreshold=4)', async ({ page }) => {
      // The game uses successThreshold=4 (roll >= 4 is success on d6)
      // That means probability of individual die success = 3/6 = 50%
      // For an event with count=3 dice and threshold=4 successes,
      // it should be impossible to get 4 successes with 3 dice!

      // event_2 choices have successThreshold: 4 but we need to boost attrs first
      // Let's check the display text

      await goToEventsTab(page);
      await page.waitForTimeout(500);

      // Click on event to see dice requirement text
      const event7 = page.locator('text=结拜兄弟').first();
      if (await event7.isVisible()) {
        await event7.click();
        await page.waitForTimeout(800);

        // Screenshot showing dice requirement display
        await page.screenshot({ path: `${SCREENSHOT_DIR}/2.6-dice-threshold-display.png`, fullPage: true });

        // Check: event_7 has successThreshold=4, difficulty=3
        // The UI shows "需要骰子判定：4 个成功"
        // With virtue=3 + martial=3 = 6, count=6-3=3 dice
        // Getting 4 successes with 3 dice is IMPOSSIBLE!
        const diceReqText = await page.locator('text=/需要骰子判定/').first().textContent().catch(() => '');
        console.log(`[骰子BUG] 骰子需求文本: ${diceReqText}`);
        console.log(`[骰子BUG] event_7需要4个成功但只能投3个骰子 - 这是否意味着必败？`);

        await page.locator('button').filter({ hasText: '×' }).first().click();
      }
    });
  });

  // ==========================================================================
  // SECTION 3: Save/Load System
  // ==========================================================================
  test.describe('3. 存档系统', () => {
    test('3.1 基本存档读档 - 日期恢复', async ({ page }) => {
      // Advance days
      const initialDay = await getCurrentDay(page);
      console.log(`[存档] 初始天数: ${initialDay}`);

      for (let i = 0; i < 5; i++) {
        await nextDay(page);
      }

      const dayAfterAdvance = await getCurrentDay(page);
      console.log(`[存档] 推进后天数: ${dayAfterAdvance}`);

      // Save
      await saveGameUI(page);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.1-save-after-advance.png` });

      // Advance more days
      for (let i = 0; i < 3; i++) {
        await nextDay(page);
      }

      const dayBeforeLoad = await getCurrentDay(page);
      console.log(`[存档] 再次推进后天数: ${dayBeforeLoad}`);

      // Load
      await loadGameUI(page);
      await page.waitForTimeout(800);

      const dayAfterLoad = await getCurrentDay(page);
      console.log(`[存档] 读档后天数: ${dayAfterLoad}`);
      console.log(`[存档] 天数恢复正确: ${dayAfterLoad === dayAfterAdvance}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.1-load-restored.png` });

      expect(dayAfterLoad).toBe(dayAfterAdvance);
    });

    test('3.2 存档读档 - 金币恢复', async ({ page }) => {
      const initialGold = await getCurrentGold(page);
      console.log(`[存档] 初始金币: ${initialGold}`);

      // Save first
      await saveGameUI(page);

      // Spend gold by triggering market event
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        // Buy book (100 gold)
        const bookBtn = page.locator('button').filter({ hasText: '书摊' }).first();
        if (await bookBtn.isVisible()) {
          await bookBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      await page.waitForTimeout(500);
      const goldAfterSpend = await getCurrentGold(page);
      console.log(`[存档] 消费后金币: ${goldAfterSpend}`);

      // Load saved game
      await loadGameUI(page);
      await page.waitForTimeout(800);

      const goldAfterLoad = await getCurrentGold(page);
      console.log(`[存档] 读档后金币: ${goldAfterLoad}`);
      console.log(`[存档] 金币恢复正确: ${goldAfterLoad === initialGold}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.2-gold-restored.png` });

      expect(goldAfterLoad).toBe(initialGold);
    });

    test('3.3 快速反复存档读档压力测试', async ({ page }) => {
      // Rapid save/load cycles
      const errors: string[] = [];

      for (let i = 0; i < 10; i++) {
        try {
          await nextDay(page);
          await saveGameUI(page);
          await page.waitForTimeout(100);
        } catch (e: any) {
          errors.push(`存档循环 ${i}: ${e.message}`);
        }
      }

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.3-rapid-save.png` });

      // Now rapid load
      for (let i = 0; i < 10; i++) {
        try {
          await loadGameUI(page);
          await page.waitForTimeout(100);
        } catch (e: any) {
          errors.push(`读档循环 ${i}: ${e.message}`);
        }
      }

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.3-rapid-load.png` });

      // Page should still be functional
      await expect(page.locator('h1').first()).toBeVisible();
      console.log(`[存档压力] 错误数: ${errors.length}`);
      if (errors.length > 0) {
        console.log(`[存档压力] 错误详情: ${errors.join('; ')}`);
      }
    });

    test('3.4 多槽位存档测试', async ({ page }) => {
      // UI only has one save/load button (default slot 1)
      // Test using JS evaluate for slots 1, 2, 3

      // Slot 1: Day 1 state
      await saveGameUI(page);
      const day1 = await getCurrentDay(page);

      // Advance to day 5
      for (let i = 0; i < 4; i++) await nextDay(page);
      const day5 = await getCurrentDay(page);

      // Save slot 2 via JS
      await page.evaluate(() => {
        // Try to access zustand store from button click handler
        const saveBtn = document.querySelector('button');
        // Save to slot 2 by manually setting localStorage
        const slot1Data = localStorage.getItem('save_slot_1');
        if (slot1Data) {
          const data = JSON.parse(slot1Data);
          data.saveSlot = 2;
          localStorage.setItem('save_slot_2', JSON.stringify(data));
        }
      });

      // Actually, the save button saves slot 1 state. Let's save current state first:
      await saveGameUI(page); // This saves day 5 to slot 1
      // Copy slot 1 to slot 2
      await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        if (data) localStorage.setItem('save_slot_2', data);
      });

      // Advance to day 10
      for (let i = 0; i < 5; i++) await nextDay(page);
      const day10 = await getCurrentDay(page);

      // Save slot 3
      await saveGameUI(page);
      await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        if (data) localStorage.setItem('save_slot_3', data);
      });

      // Check all 3 slots exist
      const slot1Exists = await page.evaluate(() => !!localStorage.getItem('save_slot_1'));
      const slot2Exists = await page.evaluate(() => !!localStorage.getItem('save_slot_2'));
      const slot3Exists = await page.evaluate(() => !!localStorage.getItem('save_slot_3'));

      console.log(`[存档] 槽位1存在: ${slot1Exists}, 槽位2存在: ${slot2Exists}, 槽位3存在: ${slot3Exists}`);

      // Load slot 2 (should be day 5)
      await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_2');
        if (data) localStorage.setItem('save_slot_1', data);
      });
      await loadGameUI(page);
      await page.waitForTimeout(500);

      const loadedDay = await getCurrentDay(page);
      console.log(`[存档] 读取槽位2后天数: ${loadedDay} (期望: ${day5})`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.4-multi-slot.png` });

      // Note: The UI only supports slot 1 for save/load - this is a DESIGN limitation
      console.log('[DESIGN] UI只支持单个存档槽位（slot 1），设计上应支持3个槽位的UI');
    });

    test('3.5 存档数据完整性验证', async ({ page }) => {
      // Advance game, modify state, then save and verify data integrity
      // First trigger an event to change state
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        // Buy book (martial +1, gold -100)
        const bookBtn = page.locator('button').filter({ hasText: '书摊' }).first();
        if (await bookBtn.isVisible()) {
          await bookBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      // Advance some days
      for (let i = 0; i < 3; i++) await nextDay(page);

      // Save
      await saveGameUI(page);
      await page.waitForTimeout(500);

      // Read save data from localStorage
      const saveData = await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        return data ? JSON.parse(data) : null;
      });

      console.log(`[存档完整性] 存档版本: ${saveData?.version}`);
      console.log(`[存档完整性] 存档日期: ${saveData?.saveDate}`);
      console.log(`[存档完整性] 游戏天数: ${saveData?.gameState?.day}`);
      console.log(`[存档完整性] 金币: ${saveData?.gameState?.gold}`);
      console.log(`[存档完整性] 属性-武功: ${saveData?.gameState?.protagonist?.attributes?.martial}`);
      console.log(`[存档完整性] 属性-谋略: ${saveData?.gameState?.protagonist?.attributes?.strategy}`);
      console.log(`[存档完整性] 属性-仁德: ${saveData?.gameState?.protagonist?.attributes?.virtue}`);
      console.log(`[存档完整性] 声望: ${JSON.stringify(saveData?.gameState?.reputation)}`);
      console.log(`[存档完整性] 角色数: ${saveData?.gameState?.characters?.length}`);
      console.log(`[存档完整性] 天命卡数: ${saveData?.gameState?.cards?.destinyCards?.length}`);
      console.log(`[存档完整性] 已完成事件: ${JSON.stringify(saveData?.gameState?.events?.completed)}`);
      console.log(`[存档完整性] 可用事件: ${JSON.stringify(saveData?.gameState?.events?.available)}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.5-save-data-integrity.png` });

      // Verify required fields exist
      expect(saveData?.gameState?.day).toBeDefined();
      expect(saveData?.gameState?.protagonist).toBeDefined();
      expect(saveData?.gameState?.reputation).toBeDefined();
      expect(saveData?.gameState?.cards).toBeDefined();
      expect(saveData?.gameState?.characters).toBeDefined();
    });

    test('3.6 存档后推进再读档 - 完整状态恢复', async ({ page }) => {
      // Save at initial state
      await saveGameUI(page);

      // Record initial state
      const initialDay = await getCurrentDay(page);
      const initialGold = await getCurrentGold(page);

      // Make changes: advance days, trigger event
      for (let i = 0; i < 7; i++) await nextDay(page);

      // Trigger market event
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);
        const beggarBtn = page.locator('button').filter({ hasText: '江湖乞丐' }).first();
        if (await beggarBtn.isVisible()) {
          await beggarBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      // Take screenshot of modified state
      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.6-modified-state.png`, fullPage: true });

      // Load - should restore to initial state
      await loadGameUI(page);
      await page.waitForTimeout(800);

      const restoredDay = await getCurrentDay(page);
      const restoredGold = await getCurrentGold(page);

      console.log(`[存档恢复] 初始: day=${initialDay}, gold=${initialGold}`);
      console.log(`[存档恢复] 恢复: day=${restoredDay}, gold=${restoredGold}`);
      console.log(`[存档恢复] 天数正确: ${restoredDay === initialDay}`);
      console.log(`[存档恢复] 金币正确: ${restoredGold === initialGold}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.6-restored-state.png`, fullPage: true });

      // Check characters are still present
      await goToCharactersTab(page);
      await page.waitForTimeout(500);
      const hasLaohuang = await page.locator('text=老黄').first().isVisible().catch(() => false);
      const hasJiangni = await page.locator('text=姜泥').first().isVisible().catch(() => false);
      console.log(`[存档恢复] 角色老黄存在: ${hasLaohuang}`);
      console.log(`[存档恢复] 角色姜泥存在: ${hasJiangni}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.6-restored-characters.png`, fullPage: true });
    });

    test('3.7 localStorage损坏恢复测试', async ({ page }) => {
      // Test what happens when save data is corrupted
      await page.evaluate(() => {
        localStorage.setItem('save_slot_1', 'corrupted_data_{}}}');
      });

      // Try to load
      let errorOccurred = false;
      try {
        await loadGameUI(page);
        await page.waitForTimeout(1000);
      } catch (e) {
        errorOccurred = true;
      }

      // Check if page is still functional
      const pageStillWorks = await page.locator('h1').first().isVisible().catch(() => false);
      console.log(`[存档] 损坏数据读取后页面是否正常: ${pageStillWorks}`);
      console.log(`[存档] 是否抛出错误: ${errorOccurred}`);

      // Check console for errors
      await page.screenshot({ path: `${SCREENSHOT_DIR}/3.7-corrupted-data.png` });
    });
  });

  // ==========================================================================
  // SECTION 4: Event Chain & Dependencies
  // ==========================================================================
  test.describe('4. 事件链与依赖', () => {
    test('4.1 天命卡与事件池关联', async ({ page }) => {
      // Check if destiny card is generated on init
      const destinySection = await page.content();
      const hasDestiny = destinySection.includes('令');
      console.log(`[事件链] 初始天命卡是否存在: ${hasDestiny}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/4.1-destiny-card.png`, fullPage: true });

      // Check destiny card type
      const destinyTypes = ['江湖令', '富贵令', '武功令', '血刃令'];
      for (const type of destinyTypes) {
        const found = destinySection.includes(type);
        if (found) {
          console.log(`[事件链] 初始天命卡类型: ${type}`);
        }
      }
    });

    test('4.2 天命卡每7天自动生成', async ({ page }) => {
      // Record initial destiny cards
      const initialContent = await page.content();
      const initialDestinyCount = (initialContent.match(/令/g) || []).length;
      console.log(`[事件链] 初始页面"令"字出现次数: ${initialDestinyCount}`);

      // Advance 7 days
      for (let i = 0; i < 7; i++) {
        await nextDay(page);
      }

      await page.waitForTimeout(500);
      const afterContent = await page.content();
      const afterDestinyCount = (afterContent.match(/令/g) || []).length;
      console.log(`[事件链] 7天后页面"令"字出现次数: ${afterDestinyCount}`);

      // NOTE: the day check is (day + 1) % 7 === 0 in App.tsx handleNextDay
      // So at day 6 (after 6 clicks), the check (6+1)%7=0 triggers
      // This means destiny card is generated when going FROM day 6 TO day 7

      await page.screenshot({ path: `${SCREENSHOT_DIR}/4.2-destiny-7days.png`, fullPage: true });
    });

    test('4.3 主线事件前置条件检查', async ({ page }) => {
      // event_14 (武林盟主竞选): requires reputation.jianghu >= 80
      // event_28 (挑战天下第一): requires day >= ? AND martial >= 10
      // event_39 (杀母仇人复仇): requires day >= 50
      // event_46 (北莽入侵): requires day >= 30

      await goToEventsTab(page);
      await page.waitForTimeout(500);

      // These events are shown in the "all events" list on events tab
      // but should they be available to start at day 1?
      const mainEvents = [
        { name: '武林盟主竞选', requirement: '声望>=80' },
        { name: '挑战天下第一', requirement: '属性>=10' },
        { name: '杀母仇人复仇', requirement: 'day>=50' },
        { name: '北莽入侵', requirement: 'day>=30' },
        { name: '皇帝召见', requirement: 'day>=60' },
        { name: '老黄之死', requirement: 'day>=80' },
        { name: '天下第一战', requirement: 'day>=90' },
      ];

      for (const evt of mainEvents) {
        const visible = await page.locator(`text=${evt.name}`).first().isVisible().catch(() => false);
        console.log(`[事件链] ${evt.name}(${evt.requirement}) 在事件列表可见: ${visible}`);
      }

      // BUG CHECK: Events tab shows ALL events regardless of trigger conditions
      // The events with triggerConditions should not appear in available list at day 1
      console.log('[DESIGN] 事件列表显示所有事件（包括未满足条件的），可能导致玩家混淆');

      await page.screenshot({ path: `${SCREENSHOT_DIR}/4.3-event-prerequisites.png`, fullPage: true });
    });

    test('4.4 角色支线事件依赖检查', async ({ page }) => {
      // event_51 (李淳罡传剑): requires lichungang affection >= 60
      // event_53 (鱼幼薇救赎): requires yuyouwei affection >= 70
      // These characters are NOT recruited initially

      await goToEventsTab(page);
      await page.waitForTimeout(500);

      const characterEvents = [
        { name: '李淳罡传剑', character: '李淳罡', requirement: '好感>=60' },
        { name: '鱼幼薇救赎', character: '鱼幼薇', requirement: '好感>=70' },
        { name: '听潮湖畔', character: '姜泥', requirement: '好感>=30' },
      ];

      for (const evt of characterEvents) {
        const visible = await page.locator(`text=${evt.name}`).first().isVisible().catch(() => false);
        console.log(`[事件链] ${evt.name}(需要${evt.character}${evt.requirement}) 可见: ${visible}`);
      }

      // BUG: event_51 and event_53 appear in events tab even though required characters
      // are not recruited. The triggerConditions are not checked in the events tab display.
      await page.screenshot({ path: `${SCREENSHOT_DIR}/4.4-character-events.png`, fullPage: true });
    });

    test('4.5 事件完成后从列表移除', async ({ page }) => {
      // Trigger and complete event_10 (市集奇遇)
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        const leaveBtn = page.locator('button').filter({ hasText: '离开市集' }).first();
        if (await leaveBtn.isVisible()) {
          await leaveBtn.click();
          await page.waitForTimeout(3500); // Wait for auto-close
        }
      }

      await page.waitForTimeout(1000);

      // Check if event_10 is removed from available events
      await goToMainTab(page);
      await page.waitForTimeout(500);

      const event10StillVisible = await page.locator('text=市集奇遇').first().isVisible().catch(() => false);
      console.log(`[事件链] 完成后市集奇遇是否仍可见: ${event10StillVisible}`);

      // Go to events tab
      await goToEventsTab(page);
      await page.waitForTimeout(500);

      const event10InList = await page.locator('text=市集奇遇').first().isVisible().catch(() => false);
      console.log(`[事件链] 完成后事件列表中市集奇遇是否仍可见: ${event10InList}`);
      // BUG: Events tab shows ALL events from events data, not just available ones

      await page.screenshot({ path: `${SCREENSHOT_DIR}/4.5-event-completion.png`, fullPage: true });
    });
  });

  // ==========================================================================
  // SECTION 5: Edge Cases & Boundary Conditions
  // ==========================================================================
  test.describe('5. 边界情况', () => {
    test('5.1 金币不足时购买检查', async ({ page }) => {
      // Initial gold: 500
      // Try to buy antique (500 gold) - should exactly deplete
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        const antiqueBtn = page.locator('button').filter({ hasText: '古董商人' }).first();
        if (await antiqueBtn.isVisible()) {
          await antiqueBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      await page.waitForTimeout(500);
      const goldAfterBuy = await getCurrentGold(page);
      console.log(`[边界] 购买古董(500两)后金币: ${goldAfterBuy}`);

      // Gold should be 0 now. But spendGold checks gold >= amount
      // So 500 >= 500 = true, gold becomes 0
      // No gold check in event consequences - it just calls addGold/spendGold
      // What if gold goes negative? spendGold returns false, but consequences don't check return value!

      await page.screenshot({ path: `${SCREENSHOT_DIR}/5.1-gold-depleted.png` });
    });

    test('5.2 金币负数边界 - 连续消费', async ({ page }) => {
      // Try to trigger multiple expensive events
      // Save state first
      await saveGameUI(page);

      // Gold = 500, buy book (100), then reload, buy antique (500)
      // But after event completes, event_10 should be removed from available
      // Let's check what happens with direct gold manipulation

      // Check if gold can go negative via consequences
      // In applyConsequences, for gold < 0 it calls spendGold(abs(value))
      // spendGold checks gold >= amount and returns false if not enough
      // BUT the event result text is still shown regardless!

      const initialGold = await getCurrentGold(page);

      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        // Buy antique for 500
        const antiqueBtn = page.locator('button').filter({ hasText: '古董商人' }).first();
        if (await antiqueBtn.isVisible()) {
          await antiqueBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      const goldAfter = await getCurrentGold(page);
      console.log(`[边界] 初始金币: ${initialGold}, 购买500两后: ${goldAfter}`);
      console.log(`[边界BUG] 金币不足时是否阻止购买: ${goldAfter >= 0 ? '金币未变负' : '金币变负了!'}`);

      // NOTE: The EventModal.applyConsequences does NOT check spendGold return value
      // If gold is insufficient, spendGold returns false but result text still shows as if successful!
      console.log('[BUG] EventModal.applyConsequences不检查spendGold返回值，金币不足时仍显示成功');

      await page.screenshot({ path: `${SCREENSHOT_DIR}/5.2-gold-negative.png` });
    });

    test('5.3 事件执行到一半切换界面', async ({ page }) => {
      // Start an event, then switch to characters tab before completing
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/5.3-event-mid-open.png` });

        // Try switching tab while modal is open
        // The modal has z-50, so tab buttons might be behind it
        // But we can try clicking outside the modal
        await page.locator('button').filter({ hasText: '×' }).first().click();
        await page.waitForTimeout(300);

        // Now switch to characters
        await goToCharactersTab(page);
        await page.waitForTimeout(500);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/5.3-event-tab-switch.png` });

        // Switch back to main - event should still be available
        await goToMainTab(page);
        await page.waitForTimeout(500);

        const eventStillAvailable = await page.locator('text=市集奇遇').first().isVisible().catch(() => false);
        console.log(`[边界] 关闭事件模态框后事件仍可用: ${eventStillAvailable}`);

        // BUG CHECK: What happens if we click the event but DON'T choose any option?
        // The event is started (added to active) but not completed
        // Is it now in active events AND available events?

        await page.screenshot({ path: `${SCREENSHOT_DIR}/5.3-event-still-available.png` });
      }
    });

    test('5.4 同一事件重复触发', async ({ page }) => {
      // Try to start the same event twice
      // Click event_10 to start it
      const event10 = page.locator('text=市集奇遇').first();
      if (await event10.isVisible()) {
        await event10.click();
        await page.waitForTimeout(800);

        // Close without choosing
        await page.locator('button').filter({ hasText: '×' }).first().click();
        await page.waitForTimeout(300);

        // Try to click it again
        const event10Again = page.locator('text=市集奇遇').first();
        const stillClickable = await event10Again.isVisible().catch(() => false);
        console.log(`[边界] 事件是否可重复触发: ${stillClickable}`);

        if (stillClickable) {
          await event10Again.click();
          await page.waitForTimeout(800);

          // Check: is there now TWO active instances?
          const activeCount = await page.evaluate(() => {
            const data = localStorage.getItem('save_slot_1');
            if (!data) return -1;
            const parsed = JSON.parse(data);
            return parsed?.gameState?.events?.active?.length || 0;
          });

          // The startEvent in App.tsx always adds to active and removes from available
          // But if event was started but modal closed, is it in active or available?
          console.log(`[边界] 活跃事件数: 检查UI中`);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/5.4-duplicate-event.png` });

          await page.locator('button').filter({ hasText: '×' }).first().click().catch(() => {});
        }
      }
    });

    test('5.5 天命卡倒计时到期', async ({ page }) => {
      // Advance many days to expire a destiny card
      // Destiny cards have 7 days remaining
      // Every day, daysRemaining decrements
      // When daysRemaining <= 0 and not completed -> "Game Over" (but it's just console.log!)

      for (let i = 0; i < 8; i++) {
        await nextDay(page);
      }

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/5.5-destiny-expired.png`, fullPage: true });

      // Check if there's any game over indication in the UI
      const content = await page.content();
      const hasGameOver = content.includes('Game Over') || content.includes('结束') || content.includes('失败');
      console.log(`[边界] 天命卡到期后是否显示Game Over: ${hasGameOver}`);
      console.log('[BUG] 天命卡到期只有console.log，UI没有任何提示，游戏继续正常运行');

      // Check destiny card display
      const destinyContent = await page.locator('main').first().textContent();
      console.log(`[边界] 天命卡到期后UI状态: 检查截图`);
    });

    test('5.6 事件中骰子面板叠加测试', async ({ page }) => {
      // Check if selecting a dice choice twice causes issues
      const event7 = page.locator('text=结拜兄弟').first();
      if (await event7.isVisible()) {
        await event7.click();
        await page.waitForTimeout(800);

        const choiceBtn = page.locator('button').filter({ hasText: '选择江湖游侠温华' }).first();
        if (await choiceBtn.isVisible()) {
          await choiceBtn.click();
          await page.waitForTimeout(500);

          // At this point, dice roll UI should appear and choices should disappear
          const diceVisible = await page.locator('text=投掷骰子').first().isVisible().catch(() => false);
          const choicesVisible = await page.locator('text=选择你的行动').first().isVisible().catch(() => false);

          console.log(`[边界] 选择后骰子UI可见: ${diceVisible}`);
          console.log(`[边界] 选择后选项列表仍可见: ${choicesVisible}`);
          // If both visible, there's a UI overlap issue

          await page.screenshot({ path: `${SCREENSHOT_DIR}/5.6-dice-overlay.png` });
        }
      }
    });
  });

  // ==========================================================================
  // SECTION 6: Comprehensive Event Coverage
  // ==========================================================================
  test.describe('6. 事件覆盖率测试', () => {
    test('6.1 通过事件列表页触发尽可能多的事件', { timeout: 180000 }, async ({ page }) => {
      const triggeredEvents: string[] = [];
      const failedEvents: string[] = [];
      const skippedEvents: string[] = [];

      // Go to events tab to see all events
      await goToEventsTab(page);
      await page.waitForTimeout(1000);

      // Get all event names from the page
      const allEventCards = page.locator('h3');
      const eventNames = await allEventCards.allTextContents();
      console.log(`[覆盖率] 事件列表页中发现 ${eventNames.length} 个事件`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/6.1-all-events-list.png`, fullPage: true });

      // Click through events from the events tab
      for (let i = 0; i < Math.min(eventNames.length, 30); i++) {
        const eventName = eventNames[i];
        if (!eventName || eventName.trim() === '') continue;

        try {
          // Click on event card
          const eventCard = page.locator(`text=${eventName}`).first();
          if (await eventCard.isVisible()) {
            await eventCard.click();
            await page.waitForTimeout(800);

            // Check if modal appeared
            const modalVisible = await page.locator('.fixed.inset-0').first().isVisible().catch(() => false);

            if (modalVisible) {
              triggeredEvents.push(eventName);

              // Take screenshot of first 10 events
              if (triggeredEvents.length <= 10) {
                await page.screenshot({
                  path: `${SCREENSHOT_DIR}/6.1-event-${triggeredEvents.length}-${eventName.replace(/[^\w\u4e00-\u9fff]/g, '')}.png`,
                });
              }

              // Check if there are choices
              const hasChoices = await page.locator('text=选择你的行动').first().isVisible().catch(() => false);
              if (hasChoices) {
                // Try first available choice
                const firstChoice = page.locator('button:not([disabled])').filter({ hasText: /选项|参加|接受|执行|开始|护送|出面|率军|虔心|接受|火速|拼死|提前|离开|施舍|购买|古董|书摊|江湖/ }).first();
                if (await firstChoice.isVisible().catch(() => false)) {
                  await firstChoice.click();
                  await page.waitForTimeout(2500);

                  // If dice roll appears, click roll
                  const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
                  if (await rollBtn.isVisible().catch(() => false)) {
                    await rollBtn.click();
                    await page.waitForTimeout(3000);
                  }

                  await page.waitForTimeout(3500); // Wait for auto-close
                }
              }

              // Close modal if still open
              const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
              if (await closeBtn.isVisible().catch(() => false)) {
                await closeBtn.click();
                await page.waitForTimeout(300);
              }
            } else {
              skippedEvents.push(eventName);
            }
          }
        } catch (e: any) {
          failedEvents.push(`${eventName}: ${e.message.substring(0, 100)}`);
        }

        // Re-navigate to events tab if needed
        const onEventsTab = await page.locator('text=所有事件').first().isVisible().catch(() => false);
        if (!onEventsTab) {
          await goToEventsTab(page);
          await page.waitForTimeout(500);
        }
      }

      console.log(`[覆盖率] 成功触发事件数: ${triggeredEvents.length}`);
      console.log(`[覆盖率] 触发的事件: ${triggeredEvents.join(', ')}`);
      console.log(`[覆盖率] 跳过的事件: ${skippedEvents.join(', ')}`);
      console.log(`[覆盖率] 失败的事件: ${failedEvents.join('; ')}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/6.1-coverage-final.png`, fullPage: true });
    });
  });

  // ==========================================================================
  // SECTION 7: Integration Tests
  // ==========================================================================
  test.describe('7. 集成测试', () => {
    test('7.1 完整游戏流程: 开始->事件->存档->读档->继续', async ({ page }) => {
      // Step 1: Check initial state
      const initialDay = await getCurrentDay(page);
      const initialGold = await getCurrentGold(page);
      console.log(`[集成] 初始状态: day=${initialDay}, gold=${initialGold}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step1-initial.png`, fullPage: true });

      // Step 2: Advance 3 days
      for (let i = 0; i < 3; i++) await nextDay(page);
      const day3 = await getCurrentDay(page);
      console.log(`[集成] 推进3天: day=${day3}`);

      // Step 3: Trigger event_1 (天命压迫)
      const event1 = page.locator('text=天命压迫').first();
      if (await event1.isVisible()) {
        await event1.click();
        await page.waitForTimeout(800);

        const acceptBtn = page.locator('button').filter({ hasText: '接受天命卡' }).first();
        if (await acceptBtn.isVisible()) {
          await acceptBtn.click();
          await page.waitForTimeout(3500);
        }
      }

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step3-event1.png`, fullPage: true });

      // Step 4: Save
      await saveGameUI(page);
      console.log(`[集成] 存档完成`);

      // Step 5: Advance more days and trigger another event
      for (let i = 0; i < 4; i++) await nextDay(page);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step5-advanced.png`, fullPage: true });

      // Step 6: Load saved state
      await loadGameUI(page);
      await page.waitForTimeout(800);

      const restoredDay = await getCurrentDay(page);
      console.log(`[集成] 读档后天数: ${restoredDay} (期望: 保存时的天数)`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step6-loaded.png`, fullPage: true });

      // Step 7: Check all panels
      await goToCharactersTab(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step7-characters.png`, fullPage: true });

      await goToEventsTab(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step7-events.png`, fullPage: true });

      await goToMainTab(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-step7-main.png`, fullPage: true });

      // Verify the game is still fully functional after load
      await nextDay(page);
      const finalDay = await getCurrentDay(page);
      console.log(`[集成] 读档后继续游戏 - 推进一天: day=${finalDay}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.1-final.png`, fullPage: true });
    });

    test('7.2 天命卡生命周期: 生成->倒计时->到期', async ({ page }) => {
      // Check initial destiny card
      const mainContent = await page.content();
      const hasDestiny = mainContent.includes('令');
      console.log(`[天命卡] 初始天命卡存在: ${hasDestiny}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.2-destiny-initial.png`, fullPage: true });

      // Advance days and watch countdown
      for (let day = 1; day <= 10; day++) {
        await nextDay(page);

        if (day === 3 || day === 6 || day === 7 || day === 8) {
          await page.screenshot({ path: `${SCREENSHOT_DIR}/7.2-destiny-day${day + 1}.png`, fullPage: true });
          const dayContent = await page.content();
          console.log(`[天命卡] Day ${day + 1}: 页面包含天命信息`);
        }
      }

      // After 7 days, the destiny card should have expired
      // And a new one should have been generated (at day 7)
      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.2-destiny-expired-new.png`, fullPage: true });
    });

    test('7.3 属性变化影响事件选项', async ({ page }) => {
      // Check that event_2 (听潮湖畔) choices are initially locked
      // Then boost attributes and check again

      // First check - all locked
      const event2 = page.locator('text=听潮湖畔').first();
      if (await event2.isVisible()) {
        await event2.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/7.3-event2-before-boost.png`, fullPage: true });

        // Count disabled/enabled choices
        const allButtons = page.locator('button').filter({ hasText: /选项/ });
        const allCount = await allButtons.count();
        console.log(`[属性影响] 初始选项按钮数: ${allCount}`);

        // Close
        await page.locator('button').filter({ hasText: '×' }).first().click();
        await page.waitForTimeout(300);
      }

      // Boost attributes via game state injection
      await page.evaluate(() => {
        // We can't directly access zustand store, so we use a workaround:
        // Save, modify, reload
        const saveData = {
          version: '1.0.0',
          saveDate: new Date().toISOString(),
          saveSlot: 1,
          gameState: {
            day: 1,
            playerId: 'player_test',
            narrator: 'default',
            protagonist: {
              name: '徐凤年',
              attributes: { martial: 10, strategy: 10, virtue: 10 },
              buffs: [],
              debuffs: [],
            },
            cards: { hand: [], deck: [], discard: [], destinyCards: [] },
            characters: [
              {
                id: 'jiangni', name: '姜泥', type: 'character', tier: 'gold',
                description: '西楚亡国公主', loyalty: 70, affection: 30, level: 7,
                tags: [], abilities: [],
              },
              {
                id: 'laohuang', name: '老黄（剑九黄）', type: 'character', tier: 'gold',
                description: '忠心护卫', loyalty: 100, affection: 80, level: 10,
                tags: [], abilities: [],
              },
            ],
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 },
            events: {
              active: [],
              completed: [],
              available: ['event_1', 'event_2', 'event_6', 'event_7', 'event_10'],
            },
            gold: 5000,
            endings: { unlocked: [], current: '' },
            meta: { rebirthPoints: 0, achievements: [], purchased: [] },
          },
        };
        localStorage.setItem('save_slot_1', JSON.stringify(saveData));
      });

      // Load boosted state
      await loadGameUI(page);
      await page.waitForTimeout(800);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.3-boosted-state.png`, fullPage: true });

      // Now check event_2 again - choices should be unlocked
      const event2Boosted = page.locator('text=听潮湖畔').first();
      if (await event2Boosted.isVisible()) {
        await event2Boosted.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/7.3-event2-after-boost.png`, fullPage: true });

        const enabledChoices = page.locator('button:not([disabled])').filter({ hasText: /选项/ });
        const enabledCount = await enabledChoices.count();
        console.log(`[属性影响] 属性提升后可用选项数: ${enabledCount}`);
        console.log(`[属性影响] 期望所有3个选项都可用 (martial>=6, strategy>=6, virtue>=5)`);

        // Try virtue choice with dice
        const virtueBtn = page.locator('button').filter({ hasText: '仁德选项' }).first();
        if (await virtueBtn.isVisible() && !(await virtueBtn.getAttribute('disabled'))) {
          await virtueBtn.click();
          await page.waitForTimeout(800);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/7.3-event2-virtue-dice.png`, fullPage: true });

          // Dice count should be high now: virtue(10) + strategy(10) - difficulty(3) = 17
          const diceText = await page.locator('text=/投掷.*个骰子/').first().textContent().catch(() => '');
          console.log(`[属性影响] 高属性骰子数: ${diceText}`);
          console.log(`[属性影响] 期望: 投掷17个骰子 (virtue 10 + strategy 10 - difficulty 3)`);

          // Roll dice
          const rollBtn = page.locator('button', { hasText: '投掷骰子' }).first();
          if (await rollBtn.isVisible()) {
            await rollBtn.click();
            await page.waitForTimeout(3000);

            await page.screenshot({ path: `${SCREENSHOT_DIR}/7.3-high-attr-dice-result.png`, fullPage: true });

            // With 17 dice and threshold 4 (50% per die), we should get ~8.5 successes
            // Needing only 4 successes, should almost always succeed
            const resultText = await page.content();
            const hasSuccess = resultText.includes('成功');
            console.log(`[属性影响] 高属性事件结果包含成功: ${hasSuccess}`);
          }
        }
      }
    });

    test('7.4 声望系统显示验证', async ({ page }) => {
      // Check reputation panel displays correctly
      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.4-reputation-initial.png`, fullPage: true });

      // Boost reputation via state injection and check display
      await page.evaluate(() => {
        const saveData = {
          version: '1.0.0',
          saveDate: new Date().toISOString(),
          saveSlot: 1,
          gameState: {
            day: 1,
            playerId: 'player_test',
            narrator: 'default',
            protagonist: {
              name: '徐凤年',
              attributes: { martial: 5, strategy: 5, virtue: 5 },
              buffs: [],
              debuffs: [],
            },
            cards: { hand: [], deck: [], discard: [], destinyCards: [] },
            characters: [
              {
                id: 'jiangni', name: '姜泥', type: 'character', tier: 'gold',
                description: '西楚亡国公主', loyalty: 70, affection: 30, level: 7,
                tags: [], abilities: [],
              },
              {
                id: 'laohuang', name: '老黄（剑九黄）', type: 'character', tier: 'gold',
                description: '忠心护卫', loyalty: 100, affection: 80, level: 10,
                tags: [], abilities: [],
              },
            ],
            reputation: {
              court: 50,
              jianghu: 30,
              chivalry: 20,
              benevolence: 45,
              military: 60,
              notoriety: 15,
            },
            events: {
              active: [],
              completed: [],
              available: ['event_1', 'event_2', 'event_6', 'event_7', 'event_10'],
            },
            gold: 3000,
            endings: { unlocked: [], current: '' },
            meta: { rebirthPoints: 0, achievements: [], purchased: [] },
          },
        };
        localStorage.setItem('save_slot_1', JSON.stringify(saveData));
      });

      await loadGameUI(page);
      await page.waitForTimeout(800);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/7.4-reputation-boosted.png`, fullPage: true });

      // Verify reputation values are shown
      const content = await page.content();
      const hasCourt = content.includes('庙堂权势');
      const hasJianghu = content.includes('江湖声望');
      console.log(`[声望] 庙堂权势显示: ${hasCourt}`);
      console.log(`[声望] 江湖声望显示: ${hasJianghu}`);
    });
  });
});
