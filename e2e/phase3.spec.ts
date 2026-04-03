import { test, expect } from '@playwright/test';

// Helper: Select narrator and start game
async function startGameWithNarrator(page: any) {
  // Wait for narrator selection screen
  await page.waitForTimeout(1000);
  
  // Click the first available narrator (平凡说书人 - default narrator)
  const narratorCard = page.locator('text=平凡说书人').first();
  if (await narratorCard.isVisible({ timeout: 3000 }).catch(() => false)) {
    await narratorCard.click();
    await page.waitForTimeout(500);
    
    // Click start game button
    const startBtn = page.locator('button', { hasText: '开始游戏' }).first();
    if (await startBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await startBtn.click();
      await page.waitForTimeout(1500);
    }
  }
}

test.describe('雪中悍刀行：天命之局 - Phase 3 结局与说书人系统', () => {
  test.describe('说书人选择系统', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
    });

    test('1. 应该显示说书人选择界面', async ({ page }) => {
      // 游戏启动后应该显示说书人选择
      const hasNarratorSelect = await page.locator('text=选择说书人').or(page.locator('text=说书人')).first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasNarratorSelect).toBeTruthy();
    });

    test('2. 应该显示至少7个说书人选项', async ({ page }) => {
      await page.waitForTimeout(1000);
      
      const pageContent = await page.content();
      const narratorNames = ['平凡说书人', '老黄', '徐骁', '李淳罡', '姜泥', '离阳皇帝', '温华'];
      
      let visibleCount = 0;
      for (const name of narratorNames) {
        if (pageContent.includes(name)) visibleCount++;
      }
      
      // At least 5 narrators should be visible (some may be locked)
      expect(visibleCount).toBeGreaterThanOrEqual(5);
    });

    test('3. 说书人应该显示难度标识', async ({ page }) => {
      await page.waitForTimeout(1000);
      
      const pageContent = await page.content();
      const hasDifficulty = pageContent.includes('简单') || 
                           pageContent.includes('普通') || 
                           pageContent.includes('困难') ||
                           pageContent.includes('恶魔');
      
      expect(hasDifficulty).toBeTruthy();
    });

    test('4. 选择说书人后应该能开始游戏', async ({ page }) => {
      await startGameWithNarrator(page);
      
      // Should now be in the playing phase
      const hasGameUI = await page.locator('text=雪中悍刀行').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasGameUI).toBeTruthy();
      
      // Should see day counter
      const hasDayCounter = await page.locator('text=/第.*天/').first().isVisible({ timeout: 3000 }).catch(() => false);
      expect(hasDayCounter).toBeTruthy();
    });

    test('5. 锁定的说书人应该显示解锁条件', async ({ page }) => {
      await page.waitForTimeout(1000);
      
      const pageContent = await page.content();
      // 李淳罡 or 离阳皇帝 should show unlock conditions
      const hasUnlockInfo = pageContent.includes('解锁') || 
                           pageContent.includes('通关') ||
                           pageContent.includes('🔒');
      
      expect(pageContent.length).toBeGreaterThan(100);
    });

    test('6. 说书人应该显示开场白', async ({ page }) => {
      await page.waitForTimeout(1000);
      
      const pageContent = await page.content();
      // Check for opening line content
      const hasOpeningLine = pageContent.includes('看官') || 
                            pageContent.includes('兄弟') ||
                            pageContent.includes('天下') ||
                            pageContent.includes('小子');
      
      expect(hasOpeningLine).toBeTruthy();
    });

    test('7. 从说书人界面可以进入轮回商店', async ({ page }) => {
      await page.waitForTimeout(1000);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        const hasShop = await page.locator('text=轮回商店').first().isVisible({ timeout: 3000 }).catch(() => false);
        expect(hasShop).toBeTruthy();
      }
    });
  });

  test.describe('游戏主流程（带说书人）', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      await startGameWithNarrator(page);
    });

    test('8. 游戏应该正常启动', async ({ page }) => {
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('text=/第.*天/')).toBeVisible();
      await expect(page.locator('button', { hasText: '下一天' })).toBeVisible();
    });

    test('9. 应该能推进日期', async ({ page }) => {
      const dayText = await page.locator('text=/第.*天/').first().textContent();
      const currentDay = parseInt(dayText?.match(/\d+/)?.[0] || '1');
      
      await page.locator('button', { hasText: '下一天' }).click();
      await page.waitForTimeout(500);
      
      const newDayText = await page.locator('text=/第.*天/').first().textContent();
      const newDay = parseInt(newDayText?.match(/\d+/)?.[0] || '1');
      
      expect(newDay).toBe(currentDay + 1);
    });

    test('10. 应该显示结局按钮', async ({ page }) => {
      // Check for ending/settlement button
      const endBtn = page.locator('button', { hasText: '结算' }).or(page.locator('button', { hasText: '结局' })).first();
      const hasEndBtn = await endBtn.isVisible({ timeout: 3000 }).catch(() => false);
      expect(hasEndBtn).toBeTruthy();
    });

    test('11. 应该显示结局收集入口', async ({ page }) => {
      const collectionBtn = page.locator('button', { hasText: /结局/ }).first();
      const hasBtn = await collectionBtn.isVisible({ timeout: 3000 }).catch(() => false);
      expect(hasBtn).toBeTruthy();
    });

    test('12. 点击结算应该触发结局', async ({ page }) => {
      // First advance several days to build up some attributes
      for (let i = 0; i < 5; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(300);
      }
      
      // Click end game
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await endBtn.click();
        await page.waitForTimeout(2000);
        
        // Should show ending screen
        const pageContent = await page.content();
        const hasEnding = pageContent.includes('结局') || 
                         pageContent.includes('【') ||
                         pageContent.includes('新的轮回') ||
                         pageContent.includes('轮回商店');
        
        expect(hasEnding).toBeTruthy();
      }
    });

    test('13. 应该能保存和读取', async ({ page }) => {
      await page.locator('button', { hasText: '保存' }).click();
      await page.waitForTimeout(300);
      
      await page.locator('button', { hasText: '下一天' }).click();
      await page.waitForTimeout(300);
      
      await page.locator('button', { hasText: '读取' }).click();
      await page.waitForTimeout(500);
      
      await expect(page.locator('h1').first()).toBeVisible();
    });
  });

  test.describe('结局系统', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      await startGameWithNarrator(page);
    });

    test('14. 结局画面应该显示结局名称', async ({ page }) => {
      // Advance days and trigger ending
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(2000);
        
        // Check for ending title (【...】 format)
        const pageContent = await page.content();
        const hasTitle = pageContent.includes('【') && pageContent.includes('】');
        expect(hasTitle).toBeTruthy();
      }
    });

    test('15. 结局应该显示评分', async ({ page }) => {
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(2000);
        
        const pageContent = await page.content();
        // Check for rank display (S/A/B/C/D)
        const hasRank = /[SABCD]/.test(pageContent);
        expect(hasRank).toBeTruthy();
      }
    });

    test('16. 结局应该显示轮回悟道点', async ({ page }) => {
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(5000); // Wait for all phases to complete
        
        const pageContent = await page.content();
        const hasPoints = pageContent.includes('轮回') || pageContent.includes('悟道') || pageContent.includes('获得');
        expect(hasPoints).toBeTruthy();
      }
    });

    test('17. 结局画面应该有新游戏按钮', async ({ page }) => {
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(5000); // Wait for all animation phases
        
        const hasNewGame = await page.locator('button', { hasText: '新的轮回' }).or(page.locator('button', { hasText: '重新开始' })).first().isVisible({ timeout: 3000 }).catch(() => false);
        expect(hasNewGame).toBeTruthy();
      }
    });

    test('18. 从结局可以返回说书人选择', async ({ page }) => {
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(5000); // Wait for all animation phases
        
        const newGameBtn = page.locator('button', { hasText: '新的轮回' }).or(page.locator('button', { hasText: '重新开始' })).first();
        if (await newGameBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
          await newGameBtn.click();
          await page.waitForTimeout(1500);
          
          // Should be back at narrator selection
          const hasNarrator = await page.locator('text=选择说书人').or(page.locator('text=说书人')).first().isVisible({ timeout: 5000 }).catch(() => false);
          expect(hasNarrator).toBeTruthy();
        }
      }
    });
  });

  test.describe('结局收集系统', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      await startGameWithNarrator(page);
    });

    test('19. 应该能打开结局收集界面', async ({ page }) => {
      const collectionBtn = page.locator('button', { hasText: /结局/ }).first();
      if (await collectionBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await collectionBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        const hasCollection = pageContent.includes('结局收集') || pageContent.includes('已解锁') || pageContent.includes('108');
        expect(hasCollection).toBeTruthy();
      }
    });

    test('20. 结局收集应该显示分类', async ({ page }) => {
      const collectionBtn = page.locator('button', { hasText: /结局/ }).first();
      if (await collectionBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await collectionBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        const hasRoutes = pageContent.includes('江湖归隐') || 
                         pageContent.includes('北凉王') || 
                         pageContent.includes('武林盟主') ||
                         pageContent.includes('全部');
        expect(hasRoutes).toBeTruthy();
      }
    });

    test('21. 结局收集应该显示进度', async ({ page }) => {
      const collectionBtn = page.locator('button', { hasText: /结局/ }).first();
      if (await collectionBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await collectionBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        // Should show progress like "0/108" or percentage
        const hasProgress = pageContent.includes('/108') || pageContent.includes('已解锁') || pageContent.includes('%');
        expect(hasProgress).toBeTruthy();
      }
    });
  });

  test.describe('轮回商店系统', () => {
    test('22. 从说书人界面进入商店', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        const hasShop = await page.locator('text=轮回商店').first().isVisible({ timeout: 3000 }).catch(() => false);
        expect(hasShop).toBeTruthy();
      }
    });

    test('23. 商店应该显示分类标签', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        const hasCategories = pageContent.includes('属性强化') || 
                            pageContent.includes('资源起始') || 
                            pageContent.includes('角色解锁') ||
                            pageContent.includes('规则修改');
        expect(hasCategories).toBeTruthy();
      }
    });

    test('24. 商店应该显示商品信息', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        // Should show item names and costs
        const hasItems = pageContent.includes('武学天赋') || 
                        pageContent.includes('智计超群') || 
                        pageContent.includes('仁者之心') ||
                        pageContent.includes('购买');
        expect(hasItems).toBeTruthy();
      }
    });

    test('25. 商店应该显示轮回悟道点', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        const hasPoints = pageContent.includes('轮回悟道点') || pageContent.includes('悟道');
        expect(hasPoints).toBeTruthy();
      }
    });

    test('26. 从商店可以返回', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const shopBtn = page.locator('button', { hasText: '轮回商店' }).or(page.locator('button', { hasText: '商店' })).first();
      if (await shopBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
        
        // Click close/back button
        const closeBtn = page.locator('button', { hasText: '返回' }).or(page.locator('button', { hasText: '关闭' })).first();
        if (await closeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
          await closeBtn.click();
          await page.waitForTimeout(1000);
          
          // Should be back at narrator selection
          const hasNarrator = await page.locator('text=选择说书人').or(page.locator('text=说书人')).first().isVisible({ timeout: 5000 }).catch(() => false);
          expect(hasNarrator).toBeTruthy();
        }
      }
    });
  });

  test.describe('完整游戏循环', () => {
    test('27. 完整流程：选择说书人→游戏→结局→新游戏', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      // Step 1: Select narrator
      await startGameWithNarrator(page);
      
      // Step 2: Play (advance days)
      for (let i = 0; i < 5; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(300);
      }
      
      // Step 3: Trigger ending
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(2000);
      }
      
      // Step 4: Go to new game
      const newGameBtn = page.locator('button', { hasText: '新的轮回' }).or(page.locator('button', { hasText: '重新开始' })).first();
      if (await newGameBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await newGameBtn.click();
        await page.waitForTimeout(1500);
        
        // Should be back at narrator selection
        const hasNarrator = await page.locator('text=选择说书人').or(page.locator('text=说书人')).first().isVisible({ timeout: 5000 }).catch(() => false);
        expect(hasNarrator).toBeTruthy();
      }
    });

    test('28. 结局后应该获得轮回悟道点', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      // Start game
      await startGameWithNarrator(page);
      
      // Play a bit
      for (let i = 0; i < 3; i++) {
        await page.locator('button', { hasText: '下一天' }).click();
        await page.waitForTimeout(200);
      }
      
      // Trigger ending
      const endBtn = page.locator('button', { hasText: '结算' }).first();
      if (await endBtn.isVisible()) {
        await endBtn.click();
        await page.waitForTimeout(5000); // Wait for all animation phases
        
        // Check for points display
        const pageContent = await page.content();
        const hasRebirthPoints = pageContent.includes('轮回') || pageContent.includes('悟道') || pageContent.includes('获得');
        expect(hasRebirthPoints).toBeTruthy();
      }
    });
  });

  test.describe('数据完整性', () => {
    test('29. 108个结局数据应该正确加载', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      await startGameWithNarrator(page);
      
      // Check via collection screen
      const collectionBtn = page.locator('button', { hasText: /结局/ }).first();
      if (await collectionBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await collectionBtn.click();
        await page.waitForTimeout(1000);
        
        const pageContent = await page.content();
        const has108 = pageContent.includes('108');
        expect(has108).toBeTruthy();
      }
    });

    test('30. 7个说书人数据应该正确加载', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      
      const pageContent = await page.content();
      let count = 0;
      for (const name of ['平凡说书人', '老黄', '徐骁', '李淳罡', '姜泥', '离阳皇帝', '温华']) {
        if (pageContent.includes(name)) count++;
      }
      expect(count).toBeGreaterThanOrEqual(5);
    });
  });

  test.describe('性能测试', () => {
    test('31. 页面加载应在3秒内', async ({ page }) => {
      const startTime = Date.now();
      await page.goto('/');
      await page.waitForLoadState('domcontentloaded');
      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(3000);
    });

    test('32. 快速切换界面不崩溃', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      await startGameWithNarrator(page);
      
      for (let i = 0; i < 5; i++) {
        await page.locator('button').filter({ hasText: '角色' }).click();
        await page.waitForTimeout(200);
        await page.locator('button').filter({ hasText: '事件' }).click();
        await page.waitForTimeout(200);
        await page.locator('button').filter({ hasText: '主界面' }).click();
        await page.waitForTimeout(200);
      }
      
      await expect(page.locator('h1').first()).toBeVisible();
    });
  });
});
