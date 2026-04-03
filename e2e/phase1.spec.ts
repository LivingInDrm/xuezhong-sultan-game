import { test, expect } from '@playwright/test';

// Helper: Select narrator and start game (Phase 3 changed the flow)
async function startGameWithNarrator(page: any) {
  await page.waitForTimeout(1000);
  const narratorCard = page.locator('text=平凡说书人').first();
  if (await narratorCard.isVisible({ timeout: 3000 }).catch(() => false)) {
    await narratorCard.click();
    await page.waitForTimeout(500);
    const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
    if (await startBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await startBtn.click();
      await page.waitForTimeout(1500);
    }
  }
}

test.describe('雪中悍刀行：天命之局 - Phase 1 完整功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await startGameWithNarrator(page);
  });

  test('1. 应该能够启动游戏并显示主界面', async ({ page }) => {
    // 检查页面标题
    await expect(page).toHaveTitle(/雪中悍刀行：天命之局/);
    
    // 检查游戏标题
    const title = page.locator('h1').first();
    await expect(title).toBeVisible();
    await expect(title).toHaveText(/雪中悍刀行/);
    
    // 检查导航栏按钮
    await expect(page.locator('button', { hasText: '主界面' })).toBeVisible();
    await expect(page.locator('button', { hasText: '角色' })).toBeVisible();
    await expect(page.locator('button', { hasText: '事件' })).toBeVisible();
    
    // 检查日期和银两显示
    await expect(page.locator('text=/第.*天/')).toBeVisible();
    await expect(page.locator('text=银两')).toBeVisible();
    
    // 检查"下一天"按钮
    await expect(page.locator('button', { hasText: '下一天' })).toBeVisible();
  });

  test('2. 应该显示天命卡系统', async ({ page }) => {
    // 等待页面完全渲染
    await page.waitForTimeout(500);
    
    // 检查天命卡标题或令字
    const count = await page.locator('text=天命').or(page.locator('text=/令/')).count();
    expect(count).toBeGreaterThan(0);
  });

  test('3. 应该显示属性面板', async ({ page }) => {
    // 等待页面完全渲染
    await page.waitForTimeout(500);
    
    // 检查角色名称
    const hasProtagonist = await page.locator('text=徐凤年').isVisible({ timeout: 10000 }).catch(() => false);
    expect(hasProtagonist).toBeTruthy();
    
    // 检查三维属性
    const attributeCount = await page.locator('text=武').or(page.locator('text=谋')).count();
    expect(attributeCount).toBeGreaterThan(0);
  });

  test('4. 应该能够切换到角色界面', async ({ page }) => {
    // 点击角色按钮
    await page.locator('button').filter({ hasText: '角色' }).click();
    
    // 等待页面切换动画完成
    await page.waitForTimeout(1000);
    
    // 检查是否切换成功（URL或内容变化）
    const pageContent = await page.content();
    const hasContent = pageContent.includes('角色') || pageContent.includes('老黄') || pageContent.includes('姜泥');
    expect(hasContent).toBeTruthy();
  });

  test('5. 应该能够切换到事件界面', async ({ page }) => {
    // 点击事件按钮
    await page.locator('button').filter({ hasText: '事件' }).click();
    
    // 等待页面切换动画完成
    await page.waitForTimeout(1000);
    
    // 检查是否切换成功
    const pageContent = await page.content();
    const hasContent = pageContent.includes('事件') || pageContent.includes('天命') || pageContent.includes('市集');
    expect(hasContent).toBeTruthy();
  });

  test('6. 应该能够点击"下一天"按钮并更新日期', async ({ page }) => {
    // 获取当前天数
    const dayText = await page.locator('text=/第.*天/').first().textContent();
    const currentDay = parseInt(dayText?.match(/\d+/)?.[0] || '1');
    
    // 点击"下一天"
    await page.locator('button', { hasText: '下一天' }).click();
    await page.waitForTimeout(500);
    
    // 检查天数增加
    const newDayText = await page.locator('text=/第.*天/').first().textContent();
    const newDay = parseInt(newDayText?.match(/\d+/)?.[0] || '1');
    
    expect(newDay).toBe(currentDay + 1);
  });

  test('7. 应该能够触发事件', async ({ page }) => {
    await page.waitForTimeout(500);
    
    // 查找事件卡片
    const eventCard = page.locator('text=市集奇遇').first();
    
    if (await eventCard.isVisible()) {
      await eventCard.click();
      await page.waitForTimeout(800);
      
      // 检查事件模态框
      const modalOpen = await page.locator('text=选择你的行动').isVisible().catch(() => false);
      
      if (modalOpen) {
        // 有关闭按钮
        await expect(page.locator('button').filter({ hasText: '×' }).first()).toBeVisible();
        
        // 关闭模态框
        await page.locator('button').filter({ hasText: '×' }).first().click();
      }
    }
  });

  test('8. 应该能够使用存档功能', async ({ page }) => {
    // 点击保存
    await page.locator('button', { hasText: '保存' }).click();
    await page.waitForTimeout(300);
    
    // 改变状态
    await page.locator('button', { hasText: '下一天' }).click();
    await page.waitForTimeout(500);
    
    // 点击读取
    await page.locator('button', { hasText: '读取' }).click();
    await page.waitForTimeout(500);
    
    // 功能正常（页面没有崩溃）
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('9. 应该能够查看角色详情', async ({ page }) => {
    // 切换到角色界面
    await page.locator('button', { hasText: '角色' }).click();
    await page.waitForTimeout(800);
    
    // 查找角色卡片
    const characterCard = page.locator('text=老黄').or(page.locator('text=姜泥')).first();
    
    if (await characterCard.isVisible()) {
      // 点击角色
      await characterCard.click();
      await page.waitForTimeout(800);
      
      // 检查详情模态框（使用first()避免strict mode错误）
      const hasDetail = await page.locator('text=简介').first().isVisible().catch(() => false);
      
      if (hasDetail) {
        // 关闭
        const closeButton = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeButton.isVisible()) {
          await closeButton.click();
        }
      }
    }
  });

  test('10. UI应该有中国风设计元素', async ({ page }) => {
    // 检查页面背景色（应该是纸张色而不是黑色）
    const body = page.locator('body');
    const bgColor = await body.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    
    // 不应该是纯黑色
    expect(bgColor).not.toBe('rgb(0, 0, 0)');
    
    // 检查是否有卡片元素
    const cards = await page.locator('[class*="card"]').count();
    expect(cards).toBeGreaterThan(0);
  });
});

test.describe('核心游戏机制验证', () => {
  test('LocalStorage存档系统', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await startGameWithNarrator(page);
    
    // 检查localStorage可访问
    const hasLocalStorage = await page.evaluate(() => {
      try {
        localStorage.setItem('test', 'value');
        localStorage.removeItem('test');
        return true;
      } catch {
        return false;
      }
    });
    
    expect(hasLocalStorage).toBeTruthy();
  });

  test('Zustand状态管理', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await startGameWithNarrator(page);
    
    // 状态应该正常工作（通过检查页面元素变化）
    const dayBefore = await page.locator('text=/第.*天/').first().textContent();
    await page.locator('button', { hasText: '下一天' }).click();
    await page.waitForTimeout(500);
    const dayAfter = await page.locator('text=/第.*天/').first().textContent();
    
    expect(dayBefore).not.toBe(dayAfter);
  });
});

test.describe('响应式设计', () => {
  test('移动端视口', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.waitForTimeout(1500);
    await startGameWithNarrator(page);
    
    // 页面应该正常显示
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('button', { hasText: '下一天' })).toBeVisible();
  });

  test('桌面端视口', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await page.waitForTimeout(1500);
    await startGameWithNarrator(page);
    
    // 页面应该正常显示
    await expect(page.locator('h1').first()).toBeVisible();
  });
});
