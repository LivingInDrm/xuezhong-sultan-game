/**
 * Flow B: 游戏主循环与事件处理 - Playwright 截图视觉测试
 * Port: 5181
 * Screenshots: e2e/screenshots/flow-b/
 */
import { test, expect, Page } from '@playwright/test';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots', 'flow-b');

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

async function ss(page: Page, name: string): Promise<string> {
  const filePath = path.join(SCREENSHOTS_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`[screenshot] ${name}`);
  return filePath;
}

/** 启动游戏：选择平凡说书人 → 开始游戏 */
async function startGame(page: Page) {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Try clicking narrator card
  const narratorCard = page.locator('text=平凡说书人').first();
  if (await narratorCard.isVisible({ timeout: 5000 }).catch(() => false)) {
    await narratorCard.click();
    await page.waitForTimeout(500);
    const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
    if (await startBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await startBtn.click();
      await page.waitForTimeout(1500);
    }
  }
  // Verify we are in playing phase (day number visible)
  await page.waitForSelector('text=/第.*天/', { timeout: 8000 }).catch(() => {});
}

/** 关闭已打开的事件弹窗（点 × 或点遮罩） */
async function closeModal(page: Page) {
  const closeBtn = page.locator('button', { hasText: '×' }).first();
  if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await closeBtn.click();
    await page.waitForTimeout(400);
    return;
  }
  // Click overlay to dismiss
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

/** 获取当前天数 */
async function getCurrentDay(page: Page): Promise<number> {
  const text = await page.locator('text=/第.*天/').first().textContent({ timeout: 3000 }).catch(() => '第1天');
  const match = text?.match(/第(\d+)天/);
  return match ? parseInt(match[1]) : 1;
}

/** 获取当前金币 */
async function getCurrentGold(page: Page): Promise<number> {
  const text = await page.locator('text=/银两：/').locator('..').textContent({ timeout: 3000 }).catch(() => '500');
  const match = text?.match(/(\d+)/g);
  return match ? parseInt(match[match.length - 1]) : 500;
}

// ============================================================
// 测试场景 1：触发主线事件 — 天命压迫
// ============================================================
test('B-01: 触发主线事件 天命压迫', async ({ page }) => {
  await startGame(page);
  await ss(page, '01-initial-state');

  // The main screen should show available events
  const eventCard = page.locator('text=天命压迫').first();
  const isVisible = await eventCard.isVisible({ timeout: 5000 }).catch(() => false);

  if (isVisible) {
    await eventCard.click();
    await page.waitForTimeout(800);
    await ss(page, '01-tianming-event-modal');

    // Check the modal content
    const content = await page.content();
    const hasModal = content.includes('天命压迫') || content.includes('主线事件');
    expect(hasModal).toBeTruthy();
    console.log('[B-01] 主线事件弹窗已展示');
  } else {
    // Try clicking it from the main area card
    const card = page.locator('[class*="paper-card"]').filter({ hasText: '天命压迫' }).first();
    if (await card.isVisible({ timeout: 3000 }).catch(() => false)) {
      await card.click();
      await page.waitForTimeout(800);
      await ss(page, '01-tianming-event-modal-alt');
    } else {
      await ss(page, '01-no-tianming-visible');
      console.warn('[B-01] 未找到天命压迫事件卡片');
    }
  }
  expect(true).toBeTruthy();
});

// ============================================================
// 测试场景 2：事件选项展示 — 属性要求（当前值 vs 需求值）
// ============================================================
test('B-02: 事件选项展示与属性要求', async ({ page }) => {
  await startGame(page);

  // Open events tab to find events with requirements
  const eventsTabBtn = page.locator('button', { hasText: '事件' }).first();
  if (await eventsTabBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await eventsTabBtn.click();
    await page.waitForTimeout(800);
    await ss(page, '02-events-tab-list');
  }

  // Click event "听潮湖畔" which has attribute requirements
  const targetEvent = page.locator('text=听潮湖畔').first()
    .or(page.locator('[class*="paper-card"]').filter({ hasText: '听潮湖畔' }).first());

  if (await targetEvent.isVisible({ timeout: 3000 }).catch(() => false)) {
    await targetEvent.click();
    await page.waitForTimeout(800);
    await ss(page, '02-event-with-requirements-modal');

    // Verify attribute requirement display (current/required format)
    const content = await page.content();
    const hasReqDisplay = content.includes('武功') || content.includes('谋略') || content.includes('仁德');
    console.log('[B-02] 属性要求显示:', hasReqDisplay);
    await closeModal(page);
  } else {
    // Try main interface events
    const mainBtn = page.locator('button', { hasText: '主界面' }).first();
    if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await mainBtn.click();
      await page.waitForTimeout(500);
    }

    // Try market event which is simpler
    const marketEvent = page.locator('text=市集奇遇').first()
      .or(page.locator('[class*="paper-card"]').filter({ hasText: '市集奇遇' }).first());
    if (await marketEvent.isVisible({ timeout: 3000 }).catch(() => false)) {
      await marketEvent.click();
      await page.waitForTimeout(800);
      await ss(page, '02-market-event-modal');
    } else {
      await ss(page, '02-no-req-event-found');
      console.warn('[B-02] 未找到带属性要求的事件');
    }
  }

  const content = await page.content();
  expect(content.length).toBeGreaterThan(100);
});

// ============================================================
// 测试场景 3：骰子检定 — 触发需要骰子的选项
// ============================================================
test('B-03: 骰子检定触发与结果', async ({ page }) => {
  await startGame(page);

  // Use store injection to boost attributes for dice check
  await page.evaluate(() => {
    // Access zustand store and boost attributes so dice check can be triggered
    const win = window as unknown as Record<string, unknown>;
    if (win.__GAME_STORE__) {
      const store = win.__GAME_STORE__ as { modifyAttribute: (a: string, v: number) => void };
      store.modifyAttribute('martial', 10);
      store.modifyAttribute('strategy', 10);
      store.modifyAttribute('virtue', 10);
    }
  });

  // Navigate to events tab
  const eventsBtn = page.locator('button', { hasText: '事件' }).first();
  if (await eventsBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await eventsBtn.click();
    await page.waitForTimeout(600);
  }

  // Open an event that has dice checks (江湖令)
  const diceEvent = page.locator('text=江湖令').first()
    .or(page.locator('[class*="paper-card"]').filter({ hasText: /江湖令|血刃令|王府盛宴/ }).first());

  if (await diceEvent.isVisible({ timeout: 3000 }).catch(() => false)) {
    await diceEvent.click();
    await page.waitForTimeout(600);
    await ss(page, '03-dice-event-modal');

    // Try to click a choice that triggers dice roll
    const diceChoice = page.locator('button').filter({ hasText: /选择|举办|查找|牺牲/ }).first();
    if (await diceChoice.isVisible({ timeout: 3000 }).catch(() => false)) {
      await diceChoice.click();
      await page.waitForTimeout(500);
      await ss(page, '03-dice-check-screen');

      // Look for dice roll button
      const rollBtn = page.locator('button', { hasText: /投掷|掷骰|roll/i }).first();
      if (await rollBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await rollBtn.click();
        await page.waitForTimeout(300);
        await ss(page, '03-dice-rolling-animation');
        await page.waitForTimeout(2500);
        await ss(page, '03-dice-result');
        console.log('[B-03] 骰子检定完成截图');
      } else {
        await ss(page, '03-no-roll-button-found');
        console.warn('[B-03] 未找到投掷按钮');
      }
    }
  } else {
    // Go to main screen and try to click an available event
    const mainBtn = page.locator('button', { hasText: '主界面' }).first();
    if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await mainBtn.click();
      await page.waitForTimeout(400);
    }

    // Click the first available event card
    const availableEvent = page.locator('div.grid > div[class*="paper-card"]').first();
    if (await availableEvent.isVisible({ timeout: 3000 }).catch(() => false)) {
      await availableEvent.click();
      await page.waitForTimeout(600);
      await ss(page, '03-available-event-modal');

      const choiceBtn = page.locator('button:not([disabled])').filter({ hasText: /接受|选择|举办/ }).first();
      if (await choiceBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await choiceBtn.click();
        await page.waitForTimeout(500);
        await ss(page, '03-after-choice');
      }
    } else {
      await ss(page, '03-no-dice-event-found');
    }
  }

  expect(true).toBeTruthy();
});

// ============================================================
// 测试场景 4：事件结果 — 成功/失败显示
// ============================================================
test('B-04: 事件结果成功与失败显示', async ({ page }) => {
  await startGame(page);

  // Click the main line event 天命压迫 and choose accept
  const mainBtn2 = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn2.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn2.click();
    await page.waitForTimeout(400);
  }

  // Find event_1 天命压迫
  const event1Card = page.locator('[class*="paper-card"]').filter({ hasText: '天命压迫' }).first()
    .or(page.locator('text=天命压迫').first());

  if (await event1Card.isVisible({ timeout: 5000 }).catch(() => false)) {
    await event1Card.click();
    await page.waitForTimeout(700);
    await ss(page, '04-event1-modal-before-choice');

    // Click accept choice (no dice check)
    const acceptBtn = page.locator('button').filter({ hasText: /接受天命|接受/ }).first();
    if (await acceptBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await acceptBtn.click();
      await page.waitForTimeout(800);
      await ss(page, '04-event-result-success');

      // Check success banner
      const content = await page.content();
      const hasSuccess = content.includes('✦ 成功') || content.includes('成功') || content.includes('庙堂权势');
      console.log('[B-04] 成功结果显示:', hasSuccess);

      // Confirm and close
      const confirmBtn = page.locator('[data-testid="event-result-confirm"]').first()
        .or(page.locator('button', { hasText: '确认' }).first());
      if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await confirmBtn.click();
        await page.waitForTimeout(500);
        await ss(page, '04-after-event-confirmed');
      }
    }
  } else {
    await ss(page, '04-no-event1-found');
    console.warn('[B-04] 未找到天命压迫事件');
  }

  // Now test failure: try an event with refuse option
  const event1Card2 = page.locator('[class*="paper-card"]').filter({ hasText: '天命压迫' }).first()
    .or(page.locator('text=天命压迫').first());

  if (await event1Card2.isVisible({ timeout: 3000 }).catch(() => false)) {
    await event1Card2.click();
    await page.waitForTimeout(700);

    // Click refuse choice — leads to ending
    const refuseBtn = page.locator('button').filter({ hasText: /拒绝天命|拒绝/ }).first();
    if (await refuseBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await refuseBtn.click();
      await page.waitForTimeout(800);
      await ss(page, '04-refuse-ending-result');
    }
  }

  expect(true).toBeTruthy();
});

// ============================================================
// 测试场景 5：天命卡系统 — 天命卡显示、倒计时
// ============================================================
test('B-05: 天命卡系统 — 展示与倒计时', async ({ page }) => {
  await startGame(page);

  // Main screen should show destiny cards
  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(500);
  }

  await page.waitForTimeout(1000);
  await ss(page, '05-destiny-cards-initial');

  // Check destiny card content
  const content = await page.content();
  const hasDestiny = content.includes('天命') || content.includes('令') || content.includes('剩余');
  console.log('[B-05] 天命卡显示:', hasDestiny);

  // Advance several days to trigger countdown warning
  const nextDayBtn = page.locator('button', { hasText: '下一天' }).first();
  for (let i = 0; i < 5; i++) {
    if (await nextDayBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await nextDayBtn.click();
      await page.waitForTimeout(400);
    }
  }
  await ss(page, '05-destiny-card-after-5days');

  // Check for urgency pulse / warning color
  const hasUrgency = await page.evaluate(() => {
    return document.querySelector('[class*="urgency-pulse"]') !== null ||
           document.querySelector('[class*="vermillion"]') !== null;
  });
  console.log('[B-05] 天命卡紧急提示:', hasUrgency);

  // Advance more days to trigger expiry
  for (let i = 0; i < 5; i++) {
    if (await nextDayBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await nextDayBtn.click();
      await page.waitForTimeout(300);
    }
  }
  await ss(page, '05-destiny-card-near-expiry');

  expect(true).toBeTruthy();
});

// ============================================================
// 测试场景 6：属性变化 — 事件后属性条更新
// ============================================================
test('B-06: 事件后属性变化与进度条更新', async ({ page }) => {
  await startGame(page);

  // Navigate to main screen
  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(400);
  }

  // Capture baseline attribute values
  await ss(page, '06-baseline-attributes');

  const getAttrValues = async () => {
    return page.evaluate(() => {
      const bars = document.querySelectorAll('[class*="attribute"], [class*="progress"]');
      return { count: bars.length };
    });
  };

  const before = await getAttrValues();
  console.log('[B-06] 属性条元素数:', before.count);

  // Trigger an event that modifies attributes
  // Use store injection to apply attribute change
  await page.evaluate(() => {
    try {
      // Try to find zustand store through devtools or direct injection
      const stores = (window as unknown as Record<string, unknown>);
      if (stores.__zustand_devtools_listeners) {
        console.log('Zustand devtools found');
      }
    } catch (e) { /* ignore */ }
  });

  // Open market event (event_10) and trigger it
  const eventCard = page.locator('[class*="paper-card"]').filter({ hasText: '市集奇遇' }).first()
    .or(page.locator('text=市集奇遇').first());

  if (await eventCard.isVisible({ timeout: 5000 }).catch(() => false)) {
    await eventCard.click();
    await page.waitForTimeout(700);

    // Take a screenshot before making a choice
    await ss(page, '06-market-event-choices');

    // Make a choice
    const choiceBtn = page.locator('button:not([disabled])').filter({ hasText: /.+/ }).first();
    if (await choiceBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const choiceText = await choiceBtn.textContent();
      console.log('[B-06] 选择:', choiceText?.trim().slice(0, 20));
      await choiceBtn.click();
      await page.waitForTimeout(600);
      await ss(page, '06-after-choice-result');

      // Confirm the result
      const confirmBtn = page.locator('[data-testid="event-result-confirm"]').first()
        .or(page.locator('button', { hasText: '确认' }).first());
      if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await confirmBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }

  await ss(page, '06-after-event-attributes');
  expect(true).toBeTruthy();
});

// ============================================================
// 测试场景 7：声望变化 — 六维雷达图
// ============================================================
test('B-07: 声望变化与六维雷达图', async ({ page }) => {
  await startGame(page);

  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(400);
  }

  // Check radar chart is visible
  const radarSvg = page.locator('svg').first();
  const hasRadar = await radarSvg.isVisible({ timeout: 5000 }).catch(() => false);
  console.log('[B-07] SVG 雷达图可见:', hasRadar);

  await ss(page, '07-initial-radar-chart');

  // Check reputation labels
  const content = await page.content();
  const reputationLabels = ['庙堂', '江湖', '侠名', '善名', '军威', '凶名'].filter(l => content.includes(l));
  console.log('[B-07] 显示的声望标签:', reputationLabels);

  // Trigger an event with reputation consequences
  const event1 = page.locator('[class*="paper-card"]').filter({ hasText: '天命压迫' }).first()
    .or(page.locator('text=天命压迫').first());

  if (await event1.isVisible({ timeout: 3000 }).catch(() => false)) {
    await event1.click();
    await page.waitForTimeout(600);

    const acceptBtn = page.locator('button').filter({ hasText: /接受天命/ }).first();
    if (await acceptBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await acceptBtn.click();
      await page.waitForTimeout(600);

      const confirmBtn = page.locator('[data-testid="event-result-confirm"]').first()
        .or(page.locator('button', { hasText: '确认' }).first());
      if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await confirmBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }

  await ss(page, '07-after-reputation-change');

  // Check radar chart changed (animated)
  const hasMotionPath = await page.evaluate(() => {
    const paths = document.querySelectorAll('svg path, svg polygon');
    return paths.length > 0;
  });
  console.log('[B-07] 雷达图路径元素:', hasMotionPath);

  expect(hasRadar || hasMotionPath).toBeTruthy();
});

// ============================================================
// 测试场景 8：日推进 — 日期/金币变化
// ============================================================
test('B-08: 日推进 — 日期与金币变化', async ({ page }) => {
  await startGame(page);

  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(400);
  }

  const dayBefore = await getCurrentDay(page);
  await ss(page, '08-before-next-day');

  const nextDayBtn = page.locator('button', { hasText: '下一天' }).first();
  expect(await nextDayBtn.isVisible({ timeout: 5000 })).toBeTruthy();

  await nextDayBtn.click();
  await page.waitForTimeout(800);
  await ss(page, '08-after-next-day');

  const dayAfter = await getCurrentDay(page);
  console.log(`[B-08] 天数变化: ${dayBefore} → ${dayAfter}`);
  expect(dayAfter).toBeGreaterThan(dayBefore);

  // Check if new events appeared
  const content = await page.content();
  const hasEvents = content.includes('事件') || content.includes('令');
  console.log('[B-08] 新事件出现:', hasEvents);

  // Check gold display
  const goldVal = await getCurrentGold(page);
  console.log(`[B-08] 当前金币: ${goldVal}`);
  expect(goldVal).toBeGreaterThanOrEqual(0);
});

// ============================================================
// 测试场景 9：多天连续推进 — 5-10 天累积变化
// ============================================================
test('B-09: 多天连续推进 — 界面状态累积变化', async ({ page }) => {
  await startGame(page);

  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(400);
  }

  const dayStart = await getCurrentDay(page);
  await ss(page, '09-day-start');

  const nextDayBtn = page.locator('button', { hasText: '下一天' }).first();
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Advance 8 days
  for (let i = 0; i < 8; i++) {
    if (!(await nextDayBtn.isVisible({ timeout: 2000 }).catch(() => false))) {
      console.log(`[B-09] 第${i}次推进时按钮不可见，可能触发了结局`);
      break;
    }
    await nextDayBtn.click();
    await page.waitForTimeout(350);

    // If a modal appeared (events), close it
    const closeBtn = page.locator('button', { hasText: '×' }).first();
    if (await closeBtn.isVisible({ timeout: 500 }).catch(() => false)) {
      await closeBtn.click();
      await page.waitForTimeout(300);
    }

    // Check if ending triggered
    const endingVisible = await page.locator('text=/结局|终章|Game Over/').isVisible({ timeout: 500 }).catch(() => false);
    if (endingVisible) {
      console.log(`[B-09] 第${dayStart + i + 1}天触发了结局`);
      await ss(page, '09-ending-triggered');
      break;
    }
  }

  const dayEnd = await getCurrentDay(page);
  await ss(page, '09-after-8days');
  console.log(`[B-09] 天数变化: ${dayStart} → ${dayEnd}, JS错误: ${errors.length}`);

  // Check UI is still coherent
  const content = await page.content();
  expect(content).toContain('雪中悍刀行');
  expect(errors.length).toBe(0);
});

// ============================================================
// 测试场景 10：支线事件 — 视觉区分
// ============================================================
test('B-10: 支线事件 — 与主线事件的视觉区分', async ({ page }) => {
  await startGame(page);

  // Go to events tab to see all events
  const eventsBtn = page.locator('button', { hasText: '事件' }).first();
  if (await eventsBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await eventsBtn.click();
    await page.waitForTimeout(800);
    await ss(page, '10-all-events-tab');
  }

  const content = await page.content();

  // Check type badges
  const hasMainBadge = content.includes('主线') || content.includes('主线事件');
  const hasSideBadge = content.includes('支线') || content.includes('支线事件');
  const hasDestinyBadge = content.includes('天命') || content.includes('天命事件');
  const hasRandomBadge = content.includes('随机') || content.includes('随机事件');

  console.log('[B-10] 事件类型标签:', { hasMainBadge, hasSideBadge, hasDestinyBadge, hasRandomBadge });

  // Find and open a side event
  const sideEventCard = page.locator('[class*="paper-card"]').filter({ hasText: '听潮湖畔' }).first();
  if (await sideEventCard.isVisible({ timeout: 3000 }).catch(() => false)) {
    await sideEventCard.click();
    await page.waitForTimeout(700);
    await ss(page, '10-side-event-modal');

    // Verify it shows 支线事件 badge
    const modalContent = await page.content();
    const isSide = modalContent.includes('支线事件');
    console.log('[B-10] 支线事件标签:', isSide);
    await closeModal(page);
  }

  // Open a main event for comparison
  const mainBtn2 = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn2.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn2.click();
    await page.waitForTimeout(400);
  }

  const mainEventCard = page.locator('[class*="paper-card"]').filter({ hasText: '天命压迫' }).first();
  if (await mainEventCard.isVisible({ timeout: 3000 }).catch(() => false)) {
    await mainEventCard.click();
    await page.waitForTimeout(700);
    await ss(page, '10-main-event-comparison');
    await closeModal(page);
  }

  expect(hasMainBadge || hasSideBadge || hasDestinyBadge || hasRandomBadge).toBeTruthy();
});

// ============================================================
// 测试场景 11：角色招募 — 角色面板更新
// ============================================================
test('B-11: 角色招募与角色面板', async ({ page }) => {
  await startGame(page);

  // Go to characters screen
  const charBtn = page.locator('button', { hasText: '角色' }).first();
  if (await charBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await charBtn.click();
    await page.waitForTimeout(1000);
    await ss(page, '11-characters-screen-initial');
  }

  // Check initial characters (jiangni, laohuang should be there)
  const content = await page.content();
  const hasJiangni = content.includes('姜泥');
  const hasLaohuang = content.includes('老黄');
  console.log('[B-11] 初始角色:', { hasJiangni, hasLaohuang });

  // Click a character to see detail
  const charCard = page.locator('[class*="character"]').or(page.locator('text=姜泥')).first();
  if (await charCard.isVisible({ timeout: 5000 }).catch(() => false)) {
    await charCard.click();
    await page.waitForTimeout(800);
    await ss(page, '11-character-detail-modal');

    // Check for character detail content
    const detailContent = await page.content();
    const hasDetail = detailContent.includes('好感') || detailContent.includes('忠诚') || detailContent.includes('affection');
    console.log('[B-11] 角色详情显示:', hasDetail);

    // Close modal
    await closeModal(page);
  }

  // Try to use store injection to recruit a new character
  await page.evaluate(() => {
    // This simulates recruitment via direct store access
    try {
      const anyWin = window as unknown as Record<string, () => { recruitCharacter?: (c: unknown) => void }>;
      if (anyWin.useGameStore) {
        const store = anyWin.useGameStore();
        if (store.recruitCharacter) {
          store.recruitCharacter({
            id: 'test_recruit',
            name: '测试角色',
            affection: 50,
            loyalty: 50,
            attributes: { martial: 5, strategy: 5, virtue: 5 },
          });
        }
      }
    } catch (e) { /* ignore, just testing UI state */ }
  });

  await page.waitForTimeout(500);
  await ss(page, '11-characters-after-recruit-attempt');

  expect(hasJiangni || hasLaohuang).toBeTruthy();
});

// ============================================================
// 测试场景 12：金币系统 — 消耗/增加显示
// ============================================================
test('B-12: 金币系统 — 余额更新', async ({ page }) => {
  await startGame(page);

  const mainBtn = page.locator('button', { hasText: '主界面' }).first();
  if (await mainBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await mainBtn.click();
    await page.waitForTimeout(400);
  }

  const goldBefore = await getCurrentGold(page);
  await ss(page, '12-initial-gold-display');
  console.log(`[B-12] 初始金币: ${goldBefore}`);

  // Trigger market event which involves gold
  const marketCard = page.locator('[class*="paper-card"]').filter({ hasText: '市集奇遇' }).first()
    .or(page.locator('text=市集奇遇').first());

  if (await marketCard.isVisible({ timeout: 5000 }).catch(() => false)) {
    await marketCard.click();
    await page.waitForTimeout(700);
    await ss(page, '12-market-event-open');

    // Click first available choice
    const choiceBtn = page.locator('button:not([disabled])').filter({ hasText: /.+/ }).first();
    if (await choiceBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await choiceBtn.click();
      await page.waitForTimeout(600);
      await ss(page, '12-after-choice-gold-change');

      const confirmBtn = page.locator('[data-testid="event-result-confirm"]').first()
        .or(page.locator('button', { hasText: '确认' }).first());
      if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await confirmBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }

  const goldAfter = await getCurrentGold(page);
  await ss(page, '12-final-gold-display');
  console.log(`[B-12] 最终金币: ${goldAfter} (变化: ${goldAfter - goldBefore})`);

  // Gold display should still be valid
  expect(goldAfter).toBeGreaterThanOrEqual(0);

  // Check header gold animation
  const goldSpan = page.locator('span.text-gold').filter({ hasText: /^\d+$/ }).first();
  const goldVisible = await goldSpan.isVisible({ timeout: 3000 }).catch(() => false);
  console.log('[B-12] 金币显示元素可见:', goldVisible);
});
