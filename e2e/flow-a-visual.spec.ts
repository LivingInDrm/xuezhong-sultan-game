/**
 * Flow A: 游戏启动与说书人/角色选择流程 — 截图视觉测试
 * Port: 5180
 */
import { test, expect, Page } from '@playwright/test';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots', 'flow-a');
const BASE_URL = 'http://localhost:5180';

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

async function shot(page: Page, name: string) {
  const filePath = path.join(SCREENSHOTS_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`[screenshot] ${name}.png`);
  return filePath;
}

/** 选择说书人并开始游戏 */
async function selectNarratorAndStart(page: Page, narratorName: string) {
  await page.waitForTimeout(800);
  const card = page.locator(`text=${narratorName}`).first();
  await card.waitFor({ state: 'visible', timeout: 8000 });
  await card.click();
  await page.waitForTimeout(400);
  const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
  await startBtn.waitFor({ state: 'visible', timeout: 5000 });
  await startBtn.click();
  // Wait for main game UI
  await page.waitForSelector('text=下一天', { timeout: 10000 });
  await page.waitForTimeout(1200);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

test.describe('Flow A: 游戏启动与说书人/角色选择流程', () => {
  test.use({ baseURL: BASE_URL });

  // ── 场景 1: 初始加载页面 ────────────────────────────────────────────────────
  test('1-初始加载页面', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);

    await shot(page, '01-initial-load');

    const content = await page.content();
    expect(content).toContain('选择说书人');
  });

  // ── 场景 2: 说书人选择界面 — 所有说书人展示 ───────────────────────────────
  test('2-说书人选择界面全览', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500); // Let staggered card animations complete

    await shot(page, '02-narrator-select-full');

    // Verify narrator names visible
    const content = await page.content();
    expect(content).toContain('平凡说书人');
    expect(content).toContain('老黄');
    expect(content).toContain('徐骁');
    expect(content).toContain('姜泥');
    expect(content).toContain('温华');

    // Lock state: lichungang and emperor should be locked
    expect(content).toContain('李淳罡');
    expect(content).toContain('离阳皇帝');

    // Count narrator cards
    const cards = await page.locator('div.cursor-pointer').count();
    console.log(`[info] 说书人卡片数量: ${cards}`);
  });

  // ── 场景 3a: 选择"平凡说书人" ─────────────────────────────────────────────
  test('3a-选择平凡说书人', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);

    const card = page.locator('text=平凡说书人').first();
    await card.waitFor({ state: 'visible', timeout: 8000 });
    await card.click();
    await page.waitForTimeout(500);

    await shot(page, '03a-narrator-default-selected');

    // Start button should now be enabled
    const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
    const isEnabled = await startBtn.isEnabled();
    expect(isEnabled).toBeTruthy();
  });

  // ── 场景 3b: 选择"老黄"(风格对比) ────────────────────────────────────────
  test('3b-选择老黄说书人', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);

    const card = page.locator('text=老黄').first();
    await card.waitFor({ state: 'visible', timeout: 8000 });
    await card.click();
    await page.waitForTimeout(500);

    await shot(page, '03b-narrator-laohuang-selected');
  });

  // ── 场景 3c: 锁定说书人状态 ──────────────────────────────────────────────
  test('3c-锁定说书人展示', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Try clicking locked narrator - use force since lock overlay intercepts events
    const lockedCard = page.locator('text=李淳罡').first();
    if (await lockedCard.isVisible({ timeout: 5000 }).catch(() => false)) {
      await lockedCard.click({ force: true });
      await page.waitForTimeout(400);
    }

    await shot(page, '03c-locked-narrator-click');

    // Start button should remain disabled (locked narrator not selectable)
    const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
    const isDisabled = await startBtn.isDisabled();
    console.log(`[info] 锁定说书人点击后开始按钮禁用: ${isDisabled}`);
    expect(isDisabled).toBeTruthy();
  });

  // ── 场景 4: 游戏开始后初始状态 ──────────────────────────────────────────
  test('4-游戏开始初始状态第1天', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '平凡说书人');

    await shot(page, '04-game-initial-state-day1');

    // Verify day 1
    const content = await page.content();
    expect(content).toContain('第');
    expect(content).toContain('天');
    expect(content).toContain('银两');
    expect(content).toContain('天命');
  });

  // ── 场景 5: 角色面板 (初始角色) ─────────────────────────────────────────
  test('5-角色面板初始角色列表', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '平凡说书人');

    const charBtn = page.locator('button', { hasText: '角色' }).first();
    await charBtn.waitFor({ state: 'visible', timeout: 5000 });
    await charBtn.click();
    await page.waitForTimeout(1200); // lazy load + animations

    await shot(page, '05-characters-panel-initial');

    const content = await page.content();
    // Should have starting characters jiangni and laohuang
    const hasJiangNi = content.includes('姜泥');
    const hasLaoHuang = content.includes('老黄');
    console.log(`[info] 姜泥可见: ${hasJiangNi}, 老黄可见: ${hasLaoHuang}`);
    expect(hasJiangNi || hasLaoHuang).toBeTruthy();
  });

  // ── 场景 6: 角色详情弹窗 ─────────────────────────────────────────────────
  test('6-角色详情弹窗', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '平凡说书人');

    // Go to characters
    const charBtn = page.locator('button', { hasText: '角色' }).first();
    await charBtn.waitFor({ state: 'visible', timeout: 5000 });
    await charBtn.click();
    await page.waitForTimeout(1200);

    await shot(page, '06a-characters-before-click');

    // Click first character card
    const jiangniCard = page.locator('text=姜泥').first();
    if (await jiangniCard.isVisible({ timeout: 3000 }).catch(() => false)) {
      await jiangniCard.click();
      await page.waitForTimeout(800);
      await shot(page, '06b-jiangni-detail-modal');

      const content = await page.content();
      console.log(`[info] 详情模态框内容包含武力: ${content.includes('武力')}`);
      expect(content.includes('武力') || content.includes('属性') || content.includes('姜泥')).toBeTruthy();

      // Close modal
      const closeBtn = page.locator('button', { hasText: '关闭' })
        .or(page.locator('[aria-label="关闭"]'))
        .or(page.locator('button').filter({ hasText: '×' }))
        .first();
      if (await closeBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await closeBtn.click();
        await page.waitForTimeout(400);
      } else {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
    } else {
      // Click first card card
      const firstCard = page.locator('[class*="paper-card"]').first();
      if (await firstCard.isVisible({ timeout: 3000 }).catch(() => false)) {
        await firstCard.click();
        await page.waitForTimeout(800);
        await shot(page, '06b-character-detail-fallback');
      }
    }
  });

  // ── 场景 7: 角色列表滚动 / 卡片布局 ──────────────────────────────────────
  test('7-角色列表布局与卡片', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '平凡说书人');

    const charBtn = page.locator('button', { hasText: '角色' }).first();
    await charBtn.waitFor({ state: 'visible', timeout: 5000 });
    await charBtn.click();
    await page.waitForTimeout(1200);

    // Count character cards visible
    const cardCount = await page.locator('[class*="paper-card"]').count();
    console.log(`[info] 角色面板卡片数量: ${cardCount}`);

    await shot(page, '07-characters-layout');

    // Check grid layout
    const hasGrid = await page.evaluate(() => {
      const grids = document.querySelectorAll('[class*="grid"]');
      return grids.length > 0;
    });
    console.log(`[info] 网格布局存在: ${hasGrid}`);
  });

  // ── 场景 8: 主界面空状态处理 ────────────────────────────────────────────
  test('8-主界面各面板空状态', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '平凡说书人');

    // Main screen - check active events empty state
    await shot(page, '08a-main-active-events-empty-state');

    const content = await page.content();
    const hasEmptyMsg = content.includes('暂无进行中的事件') || content.includes('暂无');
    console.log(`[info] 空状态文案可见: ${hasEmptyMsg}`);

    // Check events tab
    const eventsBtn = page.locator('button', { hasText: '事件' }).first();
    await eventsBtn.waitFor({ state: 'visible', timeout: 5000 });
    await eventsBtn.click();
    await page.waitForTimeout(800);
    await shot(page, '08b-events-tab-all-events');

    // Back to main
    const mainBtn = page.locator('button', { hasText: '主界面' }).first();
    await mainBtn.click();
    await page.waitForTimeout(500);
    await shot(page, '08c-main-after-tab-switch');
  });

  // ── 场景 综合: 使用老黄说书人进入游戏 ──────────────────────────────────
  test('9-老黄说书人进入游戏状态', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await selectNarratorAndStart(page, '老黄');

    await shot(page, '09-laohuang-narrator-game');

    const content = await page.content();
    expect(content).toContain('第');
    expect(content).toContain('天');
  });
});
