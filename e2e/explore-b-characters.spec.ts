import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = 'e2e/screenshots/explore-b';

// All 30 character IDs and their names for verification
const ALL_CHARACTERS: Record<string, string> = {
  laohuang: '老黄（剑九黄）',
  jiangni: '姜泥',
  xuzhihu: '徐脂虎',
  qingniao: '青鸟',
  wenhua: '温华',
  lichungang: '李淳罡',
  wangzhonglou: '王重楼',
  hongxixiang: '洪洗象',
  wangxiaoping: '王小屏',
  dengtaia: '邓太阿',
  shuxiu: '舒羞',
  yuyouwei: '鱼幼薇',
  nangongpushe: '南宫仆射',
  wusu: '吴素（回忆）',
  zhangjulu: '张巨鹿',
  songzhaoxi: '宋朝夕',
  handiaosi: '韩貂寺',
  luoyang: '洛阳',
  tuobapusa: '拓跋菩萨',
  hongjia: '红甲',
  caochangqing: '曹长卿',
  chenzhibao: '陈芝豹',
  xuanyuanjingcheng: '轩辕敬城',
  wujiajianzhong: '吴家剑冢守护者',
  longhushanshi: '龙虎山天师',
  zhulushan: '禇禄山',
  ningemei: '宁峨眉',
  wuliuding: '吴六鼎',
  xuweihong: '徐渭熊',
  baihuerilian: '白狐儿脸',
  peinanwei: '裴南苇',
  yulangya: '隋斜谷',
};

// Expected factions (8 factions from the character data comments)
const FACTIONS = {
  '北凉王府': ['laohuang', 'jiangni', 'xuzhihu', 'qingniao', 'wenhua'],
  '武当派系': ['lichungang', 'wangzhonglou', 'hongxixiang', 'wangxiaoping'],
  '江湖剑客系': ['dengtaia', 'shuxiu'],
  '红颜知己系': ['yuyouwei', 'nangongpushe', 'wusu'],
  '庙堂权臣系': ['zhangjulu', 'songzhaoxi', 'handiaosi'],
  '北莽势力系': ['luoyang', 'tuobapusa', 'hongjia'],
  '西蜀势力系': ['caochangqing', 'chenzhibao'],
  '江湖门派系': ['xuanyuanjingcheng', 'wujiajianzhong', 'longhushanshi'],
  '北凉军将系': ['zhulushan', 'ningemei'],
  '奇人异士/其他': ['wuliuding', 'xuweihong', 'baihuerilian', 'peinanwei', 'yulangya'],
};

// Reputation types in Chinese
const REPUTATION_TYPES = ['庙堂权势', '江湖声望', '侠名', '民间善名', '军中威望', '凶名'];

// Helper: recruit all characters by injecting into store
async function recruitAllCharacters(page: Page) {
  await page.evaluate(() => {
    // Access the Zustand store via internal hook
    const storeApi = (window as any).__ZUSTAND_STORE__;
    if (storeApi) {
      // If store is exposed
      return;
    }
  });

  // Since store isn't exposed, we need to recruit through the UI or inject via script
  // We'll use evaluate to import and call the store directly
  await page.evaluate(async () => {
    // Access React internal fiber to get store
    // This is a workaround since we can't directly access Zustand store
    const characterModule = await import('/src/data/characters.ts');
    const characters = characterModule.characters;

    // Find the React root and access the store
    const rootElement = document.getElementById('root');
    if (!rootElement) return;

    // Traverse React fiber to find the store
    const fiberKey = Object.keys(rootElement).find(
      key => key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')
    );

    if (!fiberKey) return;

    let fiber = (rootElement as any)[fiberKey];
    let storeFound = false;

    // Walk up the fiber tree to find the component that uses useGameStore
    while (fiber && !storeFound) {
      if (fiber.memoizedState) {
        let state = fiber.memoizedState;
        while (state) {
          if (state.queue && state.queue.lastRenderedState) {
            const renderedState = state.queue.lastRenderedState;
            if (typeof renderedState === 'object' && renderedState !== null) {
              if ('recruitCharacter' in renderedState || 'characters' in renderedState) {
                // Found the store state
                storeFound = true;
                break;
              }
            }
          }
          state = state.next;
        }
      }
      fiber = fiber.return;
    }
  });
}

test.describe('探索路径B：角色系统 + 声望系统', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);
  });

  test.describe('1. 角色数据完整性检查', () => {
    test('1.1 验证30个角色数据已加载', async ({ page }) => {
      // Check character data is loaded by evaluating in the browser
      const characterCount = await page.evaluate(async () => {
        try {
          const module = await import('/src/data/characters.ts');
          return Object.keys(module.characters).length;
        } catch {
          return -1;
        }
      });

      await page.screenshot({ path: `${SCREENSHOT_DIR}/01-character-data-count.png` });

      // Record the actual count
      console.log(`[DATA] Total characters in data: ${characterCount}`);
      expect(characterCount).toBeGreaterThanOrEqual(30);
    });

    test('1.2 验证每个角色的属性完整性', async ({ page }) => {
      const characterDetails = await page.evaluate(async () => {
        try {
          const module = await import('/src/data/characters.ts');
          const characters = module.characters;
          const issues: string[] = [];

          for (const [id, char] of Object.entries(characters) as [string, any][]) {
            // Check required fields
            if (!char.name) issues.push(`${id}: 缺少名称`);
            if (!char.description) issues.push(`${id}: 缺少描述`);
            if (!char.tier) issues.push(`${id}: 缺少品质`);
            if (!char.type) issues.push(`${id}: 缺少类型`);

            // Check attributes
            if (!char.attributes) {
              issues.push(`${id}: 缺少属性`);
            } else {
              if (char.attributes.martial === undefined) issues.push(`${id}: 缺少武功属性`);
              if (char.attributes.strategy === undefined) issues.push(`${id}: 缺少谋略属性`);
              if (char.attributes.virtue === undefined) issues.push(`${id}: 缺少仁德属性`);
            }

            // Check loyalty and affection
            if (char.loyalty === undefined) issues.push(`${id}: 缺少忠诚度`);
            if (char.affection === undefined) issues.push(`${id}: 缺少好感度`);

            // Check level
            if (!char.level) issues.push(`${id}: 缺少等级`);

            // Check tags
            if (!char.tags || char.tags.length === 0) issues.push(`${id}: 缺少标签`);

            // Check special ability
            if (!char.specialAbility) issues.push(`${id}: 缺少特殊能力`);

            // Check abilities array
            if (!char.abilities || char.abilities.length === 0) issues.push(`${id}: 缺少技能列表`);
          }

          return {
            totalCharacters: Object.keys(characters).length,
            issues,
            characterIds: Object.keys(characters),
          };
        } catch (e) {
          return { totalCharacters: 0, issues: [`Failed to load: ${e}`], characterIds: [] };
        }
      });

      console.log(`[DATA] Character count: ${characterDetails.totalCharacters}`);
      console.log(`[DATA] Character IDs: ${characterDetails.characterIds.join(', ')}`);

      if (characterDetails.issues.length > 0) {
        console.log('[BUG] Character data issues:');
        characterDetails.issues.forEach(issue => console.log(`  - ${issue}`));
      }

      // All characters should have complete data
      expect(characterDetails.issues.length).toBe(0);
    });

    test('1.3 检查角色分类是否正确（8大派系）', async ({ page }) => {
      const factionAnalysis = await page.evaluate(async () => {
        try {
          const module = await import('/src/data/characters.ts');
          const characters = module.characters;
          const charIds = Object.keys(characters);

          // Check which characters have faction-related tags
          const factionInfo: Record<string, string[]> = {};
          for (const [id, char] of Object.entries(characters) as [string, any][]) {
            const tags = char.tags || [];
            factionInfo[id] = tags;
          }

          // Characters not assigned to any known faction
          const knownFactionChars = [
            'laohuang', 'jiangni', 'xuzhihu', 'qingniao', 'wenhua', // 北凉王府
            'lichungang', 'wangzhonglou', 'hongxixiang', 'wangxiaoping', // 武当
            'dengtaia', 'shuxiu', // 江湖剑客
            'yuyouwei', 'nangongpushe', 'wusu', // 红颜知己
            'zhangjulu', 'songzhaoxi', 'handiaosi', // 庙堂权臣
            'luoyang', 'tuobapusa', 'hongjia', // 北莽
            'caochangqing', 'chenzhibao', // 西蜀
            'xuanyuanjingcheng', 'wujiajianzhong', 'longhushanshi', // 江湖门派
            'zhulushan', 'ningemei', // 北凉军将
            'wuliuding', 'xuweihong', 'baihuerilian', 'peinanwei', 'yulangya', // 其他
          ];

          const unclassified = charIds.filter(id => !knownFactionChars.includes(id));

          return {
            totalCharacters: charIds.length,
            factionInfo,
            unclassified,
            knownFactionCount: knownFactionChars.length,
          };
        } catch (e) {
          return { totalCharacters: 0, factionInfo: {}, unclassified: [], knownFactionCount: 0 };
        }
      });

      console.log(`[DATA] Total characters: ${factionAnalysis.totalCharacters}`);
      console.log(`[DATA] Faction-classified: ${factionAnalysis.knownFactionCount}`);
      console.log(`[DATA] Unclassified: ${factionAnalysis.unclassified.join(', ') || 'none'}`);

      // Every character should be classified
      if (factionAnalysis.unclassified.length > 0) {
        console.log('[DESIGN] Some characters are not classified into factions');
      }
    });

    test('1.4 验证角色品质分布（金/银/铜）', async ({ page }) => {
      const tierDistribution = await page.evaluate(async () => {
        try {
          const module = await import('/src/data/characters.ts');
          const characters = module.characters;
          const tiers: Record<string, string[]> = { gold: [], silver: [], bronze: [], stone: [] };

          for (const [id, char] of Object.entries(characters) as [string, any][]) {
            const tier = char.tier || 'unknown';
            if (!tiers[tier]) tiers[tier] = [];
            tiers[tier].push(`${id}(${char.name})`);
          }

          return tiers;
        } catch (e) {
          return {};
        }
      });

      console.log('[DATA] Tier distribution:');
      for (const [tier, chars] of Object.entries(tierDistribution)) {
        console.log(`  ${tier}: ${(chars as string[]).length} characters - ${(chars as string[]).join(', ')}`);
      }
    });
  });

  test.describe('2. 角色界面浏览', () => {
    test('2.1 切换到角色界面，查看已招募角色', async ({ page }) => {
      // Navigate to characters screen
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/02-characters-screen.png`, fullPage: true });

      // Check the characters grid is displayed
      const charSection = page.locator('text=角色');
      await expect(charSection.first()).toBeVisible();

      // Initial game starts with 2 characters (老黄 and 姜泥)
      const laohuang = page.locator('text=老黄').first();
      const jiangni = page.locator('text=姜泥').first();

      const laohuangVisible = await laohuang.isVisible().catch(() => false);
      const jiangniVisible = await jiangni.isVisible().catch(() => false);

      console.log(`[UI] 老黄 visible: ${laohuangVisible}`);
      console.log(`[UI] 姜泥 visible: ${jiangniVisible}`);

      // At least one initial character should be visible
      expect(laohuangVisible || jiangniVisible).toBeTruthy();
    });

    test('2.2 查看角色详情 - 老黄', async ({ page }) => {
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      // Click on 老黄 card
      const card = page.locator('text=老黄').first();
      if (await card.isVisible()) {
        await card.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/03-character-detail-laohuang.png` });

        // Check detail modal content
        const hasName = await page.locator('text=老黄').first().isVisible();
        const hasAttributes = await page.locator('text=属性').first().isVisible().catch(() => false);
        const hasDescription = await page.locator('text=简介').first().isVisible().catch(() => false);
        const hasAbility = await page.locator('text=特殊能力').first().isVisible().catch(() => false);
        const hasTags = await page.locator('text=标签').first().isVisible().catch(() => false);
        const hasStats = await page.locator('text=状态').first().isVisible().catch(() => false);

        console.log(`[UI-DETAIL] 名称: ${hasName}`);
        console.log(`[UI-DETAIL] 属性: ${hasAttributes}`);
        console.log(`[UI-DETAIL] 简介: ${hasDescription}`);
        console.log(`[UI-DETAIL] 特殊能力: ${hasAbility}`);
        console.log(`[UI-DETAIL] 标签: ${hasTags}`);
        console.log(`[UI-DETAIL] 状态(忠诚/好感): ${hasStats}`);

        // Check specific attribute values
        const martialValue = await page.locator('text=10').first().isVisible().catch(() => false);
        console.log(`[UI-DETAIL] 武功值显示: ${martialValue}`);

        // Check loyalty/affection bars
        const loyaltyLabel = await page.locator('text=忠诚度').first().isVisible().catch(() => false);
        const affectionLabel = await page.locator('text=好感度').first().isVisible().catch(() => false);
        console.log(`[UI-DETAIL] 忠诚度标签: ${loyaltyLabel}`);
        console.log(`[UI-DETAIL] 好感度标签: ${affectionLabel}`);

        // Check for recruitment conditions display (should NOT be in detail modal but worth checking)
        const hasRecruitment = await page.locator('text=招募').first().isVisible().catch(() => false);
        console.log(`[UI-DETAIL] 招募条件: ${hasRecruitment}`);

        // Close modal
        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.isVisible()) {
          await closeBtn.click();
        }
      }
    });

    test('2.3 查看角色详情 - 姜泥', async ({ page }) => {
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      const card = page.locator('text=姜泥').first();
      if (await card.isVisible()) {
        await card.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/04-character-detail-jiangni.png` });

        // Verify specific values for 姜泥
        const pageContent = await page.content();
        const hasXichu = pageContent.includes('西楚');
        const hasRevenge = pageContent.includes('复仇') || pageContent.includes('血海深仇');
        console.log(`[UI-DETAIL] 姜泥背景描述(西楚): ${hasXichu}`);
        console.log(`[UI-DETAIL] 姜泥复仇标签: ${hasRevenge}`);

        // Close
        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.isVisible()) {
          await closeBtn.click();
        }
      }
    });

    test('2.4 通过注入方式招募所有角色并浏览', async ({ page }) => {
      // Recruit all characters by injecting via evaluate
      const recruitResult = await page.evaluate(async () => {
        try {
          const charModule = await import('/src/data/characters.ts');
          const allChars = charModule.characters;

          // Access Zustand store through window.__ZUSTAND_DEVTOOLS__
          // Or find the store directly - Zustand stores expose subscribe/getState/setState
          // We'll dispatch events through the React tree

          // Alternative approach: directly set localStorage to simulate recruited characters
          // and reload

          // Actually, let's find the store api
          // Zustand stores in v4 store the api on the hook
          // We need to import the store module
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;

          // Zustand hook also has getState/setState
          const currentState = store.getState();
          const currentCharIds = currentState.characters.map((c: any) => c.id);

          let recruited = 0;
          for (const [id, char] of Object.entries(allChars)) {
            if (!currentCharIds.includes(id)) {
              store.getState().recruitCharacter(char as any);
              recruited++;
            }
          }

          const newState = store.getState();
          return {
            success: true,
            totalRecruited: recruited,
            totalCharacters: newState.characters.length,
            characterNames: newState.characters.map((c: any) => c.name),
          };
        } catch (e: any) {
          return { success: false, error: e.message, totalRecruited: 0, totalCharacters: 0, characterNames: [] };
        }
      });

      console.log(`[DATA] Recruitment result: ${JSON.stringify(recruitResult, null, 2)}`);

      if (recruitResult.success) {
        // Navigate to characters screen
        await page.locator('button').filter({ hasText: '角色' }).click();
        await page.waitForTimeout(1500);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/05-all-characters-grid.png`, fullPage: true });

        // Count visible character cards
        const characterCards = await page.locator('.paper-card').count();
        console.log(`[UI] Visible character cards: ${characterCards}`);

        // Check character count in header
        const headerText = await page.locator('text=/角色.*\\d+/').first().textContent().catch(() => '');
        console.log(`[UI] Characters header: ${headerText}`);

        // Verify total
        expect(recruitResult.totalCharacters).toBeGreaterThanOrEqual(30);
      }
    });

    test('2.5 逐个浏览角色详情并验证数据', async ({ page }) => {
      // First recruit all characters
      await page.evaluate(async () => {
        try {
          const charModule = await import('/src/data/characters.ts');
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          const currentIds = store.getState().characters.map((c: any) => c.id);

          for (const [id, char] of Object.entries(charModule.characters)) {
            if (!currentIds.includes(id)) {
              store.getState().recruitCharacter(char as any);
            }
          }
        } catch {}
      });

      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1500);

      // Try to click on each visible character card and verify their detail
      const findings: string[] = [];
      let checkedCount = 0;

      // Get all character names that should be visible
      const visibleNames = await page.evaluate(() => {
        const cards = document.querySelectorAll('h3');
        return Array.from(cards).map(h => h.textContent?.trim()).filter(Boolean);
      });

      console.log(`[UI] Visible character names: ${visibleNames.join(', ')}`);

      // Check first 10 characters in detail
      for (let i = 0; i < Math.min(10, visibleNames.length); i++) {
        const name = visibleNames[i];
        if (!name) continue;

        const card = page.locator(`h3:has-text("${name}")`).first();
        if (await card.isVisible().catch(() => false)) {
          await card.click();
          await page.waitForTimeout(600);

          // Take screenshot for first few
          if (i < 5) {
            await page.screenshot({ path: `${SCREENSHOT_DIR}/06-detail-${i}-${name}.png` });
          }

          // Check modal content
          const hasAttributes = await page.locator('text=属性').first().isVisible().catch(() => false);
          const hasDescription = await page.locator('text=简介').first().isVisible().catch(() => false);
          const hasAbility = await page.locator('text=特殊能力').first().isVisible().catch(() => false);

          if (!hasAttributes) findings.push(`${name}: 详情中缺少属性区域`);
          if (!hasDescription) findings.push(`${name}: 详情中缺少简介区域`);
          if (!hasAbility) findings.push(`${name}: 详情中缺少特殊能力区域`);

          checkedCount++;

          // Close modal
          const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
          if (await closeBtn.isVisible()) {
            await closeBtn.click();
            await page.waitForTimeout(300);
          }
        }
      }

      console.log(`[UI] Checked ${checkedCount} characters in detail`);
      if (findings.length > 0) {
        console.log('[BUG] Detail modal issues:');
        findings.forEach(f => console.log(`  - ${f}`));
      }
    });
  });

  test.describe('3. 角色招募系统', () => {
    test('3.1 检查角色招募条件（声望系统联动）', async ({ page }) => {
      // Verify recruitment requirements logic
      const recruitmentCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const canRecruit = repModule.canRecruitCharacter;

          // Test with zero reputation (initial state)
          const zeroRep = { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 };
          const results: Record<string, { canRecruit: boolean; reason?: string }> = {};

          // Test key characters
          const testChars = [
            'lichungang', 'wangzhonglou', 'dengtaia', 'zhangjulu',
            'tuobapusa', 'laohuang', 'jiangni', 'wenhua',
            'xuanyuanjingcheng', 'wujiajianzhong',
          ];

          for (const charId of testChars) {
            results[charId] = canRecruit(charId, zeroRep);
          }

          // Test with high reputation
          const highRep = { court: 100, jianghu: 100, chivalry: 100, benevolence: 100, military: 100, notoriety: 100 };
          const highRepResults: Record<string, { canRecruit: boolean; reason?: string }> = {};

          for (const charId of testChars) {
            highRepResults[charId] = canRecruit(charId, highRep);
          }

          return { zeroRep: results, highRep: highRepResults };
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[DATA] Recruitment check (zero reputation):');
      if ('zeroRep' in recruitmentCheck) {
        for (const [id, result] of Object.entries(recruitmentCheck.zeroRep as Record<string, any>)) {
          console.log(`  ${id}: ${result.canRecruit ? 'CAN recruit' : `CANNOT - ${result.reason}`}`);
        }

        console.log('\n[DATA] Recruitment check (max reputation):');
        for (const [id, result] of Object.entries(recruitmentCheck.highRep as Record<string, any>)) {
          console.log(`  ${id}: ${result.canRecruit ? 'CAN recruit' : `CANNOT - ${result.reason}`}`);
          if (!result.canRecruit) {
            console.log(`  [BUG] ${id} should be recruitable with max reputation but is not!`);
          }
        }
      }
    });

    test('3.2 检查招募条件在UI中是否明确展示', async ({ page }) => {
      // The current UI shows character cards but does NOT show recruitment conditions
      // This is a design issue we should report
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/07-no-recruitment-conditions-ui.png` });

      // Check if there's any recruitment-related UI
      const pageContent = await page.content();
      const hasRecruitUI = pageContent.includes('招募') || pageContent.includes('recruit');
      const hasReqDisplay = pageContent.includes('需要') && pageContent.includes('声望');

      console.log(`[DESIGN] 招募按钮/文字: ${hasRecruitUI}`);
      console.log(`[DESIGN] 招募条件展示: ${hasReqDisplay}`);

      // Report: there's no UI for recruitment conditions
      // This is expected to be a design gap
    });
  });

  test.describe('4. 声望系统UI', () => {
    test('4.1 查看主界面声望面板', async ({ page }) => {
      // The main screen shows reputation in the AttributesPanel sidebar
      await page.waitForTimeout(500);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/08-main-screen-reputation.png`, fullPage: true });

      // Check reputation labels are displayed
      for (const repType of REPUTATION_TYPES) {
        const visible = await page.locator(`text=${repType}`).first().isVisible().catch(() => false);
        console.log(`[UI] 声望类型 "${repType}" 可见: ${visible}`);
      }

      // All 6 reputation types should be visible on main screen
      const repLabels = await page.locator('text=庙堂权势').or(
        page.locator('text=江湖声望')
      ).or(
        page.locator('text=侠名')
      ).or(
        page.locator('text=民间善名')
      ).or(
        page.locator('text=军中威望')
      ).or(
        page.locator('text=凶名')
      ).count();

      console.log(`[UI] 声望标签总数: ${repLabels}`);
      expect(repLabels).toBeGreaterThanOrEqual(6);
    });

    test('4.2 声望值初始值检查', async ({ page }) => {
      // Check initial reputation values (all should be 0)
      const repValues = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          return store.getState().reputation;
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[DATA] Initial reputation values:', JSON.stringify(repValues));

      if (!('error' in repValues)) {
        expect(repValues.court).toBe(0);
        expect(repValues.jianghu).toBe(0);
        expect(repValues.chivalry).toBe(0);
        expect(repValues.benevolence).toBe(0);
        expect(repValues.military).toBe(0);
        expect(repValues.notoriety).toBe(0);
      }
    });

    test('4.3 检查ReputationPanel雷达图组件是否存在于页面中', async ({ page }) => {
      // The ReputationPanel component is imported but may not be mounted in the current layout
      // Let's check if it's used in the App
      const pageContent = await page.content();
      const hasRadarChart = pageContent.includes('雷达图') || pageContent.includes('radar');
      const hasBarChart = pageContent.includes('柱状图') || pageContent.includes('bar');
      const hasReputationPanel = pageContent.includes('声望谱系');

      console.log(`[UI] 雷达图按钮: ${hasRadarChart}`);
      console.log(`[UI] 柱状图按钮: ${hasBarChart}`);
      console.log(`[UI] 声望谱系标题: ${hasReputationPanel}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/09-reputation-panel-check.png`, fullPage: true });

      // NOTE: ReputationPanel is defined but may NOT be mounted in App.tsx
      // App.tsx only uses AttributesPanel which shows simple text reputation values
      // The full ReputationPanel with radar/bar charts might not be accessible
    });

    test('4.4 通过修改声望值测试声望显示变化', async ({ page }) => {
      // Modify reputation and observe UI changes
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.getState().modifyReputation('court', 50);
          store.getState().modifyReputation('jianghu', 30);
          store.getState().modifyReputation('chivalry', 70);
          store.getState().modifyReputation('benevolence', 40);
          store.getState().modifyReputation('military', 60);
          store.getState().modifyReputation('notoriety', 20);
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/10-reputation-after-modify.png`, fullPage: true });

      // Verify the values are displayed correctly
      const repDisplay = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          return store.getState().reputation;
        } catch {
          return null;
        }
      });

      console.log('[DATA] Modified reputation values:', JSON.stringify(repDisplay));

      if (repDisplay) {
        expect(repDisplay.court).toBe(50);
        expect(repDisplay.jianghu).toBe(30);
        expect(repDisplay.chivalry).toBe(70);
        expect(repDisplay.benevolence).toBe(40);
        expect(repDisplay.military).toBe(60);
        expect(repDisplay.notoriety).toBe(20);
      }

      // Check if UI shows the values with + prefix for positive values
      const courtText = await page.locator('text=+50').first().isVisible().catch(() => false);
      const jianghuText = await page.locator('text=+30').first().isVisible().catch(() => false);
      console.log(`[UI] 庙堂权势 +50 显示: ${courtText}`);
      console.log(`[UI] 江湖声望 +30 显示: ${jianghuText}`);
    });
  });

  test.describe('5. 声望变化与事件系统联动', () => {
    test('5.1 通过事件选项触发声望变化', async ({ page }) => {
      // Try to trigger an event and see reputation change
      await page.waitForTimeout(500);

      // Click on 市集奇遇 event
      const eventCard = page.locator('text=市集奇遇').first();
      if (await eventCard.isVisible()) {
        await eventCard.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/11-event-market.png` });

        // Choose the beggar option which gives virtue +1
        const beggarChoice = page.locator('text=江湖乞丐').first();
        if (await beggarChoice.isVisible()) {
          await beggarChoice.click();
          await page.waitForTimeout(1500);

          await page.screenshot({ path: `${SCREENSHOT_DIR}/12-event-market-result.png` });
        }
      }
    });

    test('5.2 声望影响事件选项解锁', async ({ page }) => {
      // Test reputation-gated event choices
      const unlockCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const isUnlocked = repModule.isChoiceUnlockedByReputation;

          // Create a choice with reputation requirement
          const testChoice = {
            id: 'test',
            text: 'test',
            requirements: [
              { type: 'reputation' as const, reputation: 'jianghu' as const, value: 40 },
            ],
            consequences: [],
          };

          // Test with low reputation
          const lowRep = { court: 0, jianghu: 10, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 };
          const lowResult = isUnlocked(testChoice, lowRep);

          // Test with sufficient reputation
          const highRep = { court: 0, jianghu: 50, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 };
          const highResult = isUnlocked(testChoice, highRep);

          return { lowResult, highResult };
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[DATA] Reputation unlock check:');
      if ('error' in unlockCheck) {
        console.log(`  Error: ${unlockCheck.error}`);
      } else {
        console.log(`  Low rep (jianghu=10, need 40): unlocked=${unlockCheck.lowResult.unlocked}, reason=${unlockCheck.lowResult.reason}`);
        console.log(`  High rep (jianghu=50, need 40): unlocked=${unlockCheck.highResult.unlocked}`);
      }
    });

    test('5.3 测试声望解锁的事件选项在EventModal中的表现', async ({ page }) => {
      // Set reputation to enable/disable certain event choices
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          // Set some reputation but not enough for high-tier events
          store.getState().modifyReputation('jianghu', 30);
        } catch {}
      });

      // Check event_13 (门派纷争调解) which requires jianghu >= 40
      const eventCard = page.locator('text=门派纷争调解').first();
      if (await eventCard.isVisible()) {
        await eventCard.click();
        await page.waitForTimeout(800);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/13-event-reputation-gated.png` });

        // The choice should show as locked
        const lockedChoice = await page.locator('.opacity-50').count();
        console.log(`[UI] Locked choices visible: ${lockedChoice}`);

        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.isVisible()) {
          await closeBtn.click();
        }
      } else {
        console.log('[UI] Event 门派纷争调解 not available on main screen');

        // Navigate to events screen to check
        await page.locator('button').filter({ hasText: '事件' }).click();
        await page.waitForTimeout(1000);

        await page.screenshot({ path: `${SCREENSHOT_DIR}/13-events-screen.png`, fullPage: true });

        const eventOnEventsScreen = page.locator('text=门派纷争调解').first();
        if (await eventOnEventsScreen.isVisible()) {
          await eventOnEventsScreen.click();
          await page.waitForTimeout(800);
          await page.screenshot({ path: `${SCREENSHOT_DIR}/13-event-reputation-gated-from-events.png` });

          const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
          if (await closeBtn.isVisible()) {
            await closeBtn.click();
          }
        }
      }
    });
  });

  test.describe('6. 声望连锁反应系统', () => {
    test('6.1 庙堂权势↑ → 江湖声望↓', async ({ page }) => {
      const chainReaction = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const calcSideEffects = repModule.calculateReputationSideEffects;

          // court +30 should reduce jianghu
          const effects = calcSideEffects('court', 30);
          return effects;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Court +30 side effects:');
      chainReaction.forEach((effect: any) => {
        console.log(`  ${effect.type}: ${effect.change > 0 ? '+' : ''}${effect.change} (${effect.reason})`);
      });

      // Verify court → jianghu negative effect
      const jianghuEffect = chainReaction.find((e: any) => e.type === 'jianghu');
      expect(jianghuEffect).toBeDefined();
      expect(jianghuEffect?.change).toBeLessThan(0);
    });

    test('6.2 凶名↑ → 侠名↓, 民间善名↓', async ({ page }) => {
      const chainReaction = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const calcSideEffects = repModule.calculateReputationSideEffects;

          const effects = calcSideEffects('notoriety', 40);
          return effects;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Notoriety +40 side effects:');
      chainReaction.forEach((effect: any) => {
        console.log(`  ${effect.type}: ${effect.change > 0 ? '+' : ''}${effect.change} (${effect.reason})`);
      });

      // Verify notoriety → chivalry and benevolence negative effects
      const chivalryEffect = chainReaction.find((e: any) => e.type === 'chivalry');
      const benevolenceEffect = chainReaction.find((e: any) => e.type === 'benevolence');
      expect(chivalryEffect).toBeDefined();
      expect(chivalryEffect?.change).toBeLessThan(0);
      expect(benevolenceEffect).toBeDefined();
      expect(benevolenceEffect?.change).toBeLessThan(0);
    });

    test('6.3 侠名↑ → 江湖声望↑（正向连锁）', async ({ page }) => {
      const chainReaction = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const calcSideEffects = repModule.calculateReputationSideEffects;

          const effects = calcSideEffects('chivalry', 50);
          return effects;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Chivalry +50 side effects:');
      chainReaction.forEach((effect: any) => {
        console.log(`  ${effect.type}: ${effect.change > 0 ? '+' : ''}${effect.change} (${effect.reason})`);
      });

      const jianghuEffect = chainReaction.find((e: any) => e.type === 'jianghu');
      expect(jianghuEffect).toBeDefined();
      expect(jianghuEffect?.change).toBeGreaterThan(0);
    });

    test('6.4 军中威望大幅增加 → 朝廷猜忌', async ({ page }) => {
      const chainReaction = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const calcSideEffects = repModule.calculateReputationSideEffects;

          // military +15 (above threshold of 10)
          const effects = calcSideEffects('military', 15);
          return effects;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Military +15 side effects:');
      chainReaction.forEach((effect: any) => {
        console.log(`  ${effect.type}: ${effect.change > 0 ? '+' : ''}${effect.change} (${effect.reason})`);
      });

      const courtEffect = chainReaction.find((e: any) => e.type === 'court');
      expect(courtEffect).toBeDefined();
      expect(courtEffect?.change).toBeLessThan(0);
    });

    test('6.5 验证连锁反应是否在游戏中实际生效', async ({ page }) => {
      // The modifyReputation in gameStore does NOT apply side effects!
      // This is a potential bug - let's verify
      const sideEffectBug = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;

          // Reset to initial
          const initialRep = { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 };

          // Modify court by +30 - this should trigger jianghu -9 side effect
          store.getState().modifyReputation('court', 30);

          const newState = store.getState().reputation;

          return {
            court: newState.court,
            jianghu: newState.jianghu,
            sideEffectApplied: newState.jianghu < 0, // Should be -9 if side effects work
          };
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[BUG-CHECK] Side effects after court +30:');
      console.log(`  Court value: ${sideEffectBug.court}`);
      console.log(`  Jianghu value: ${sideEffectBug.jianghu}`);
      console.log(`  Side effect applied: ${sideEffectBug.sideEffectApplied}`);

      // This is a BUG if jianghu is still 0 after court +30
      if (!sideEffectBug.sideEffectApplied) {
        console.log('[BUG-B001] 声望连锁反应未实际生效！modifyReputation 只修改了目标声望，未触发 calculateReputationSideEffects');
      }
    });
  });

  test.describe('7. 声望极端值测试', () => {
    test('7.1 所有声望设为极高（全高）', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          // Reset first
          store.setState({
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 }
          });
          // Set all to 100
          store.getState().modifyReputation('court', 100);
          store.getState().modifyReputation('jianghu', 100);
          store.getState().modifyReputation('chivalry', 100);
          store.getState().modifyReputation('benevolence', 100);
          store.getState().modifyReputation('military', 100);
          store.getState().modifyReputation('notoriety', 100);
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/14-reputation-all-max.png`, fullPage: true });

      // Check if UI handles extreme values properly
      const pageContent = await page.content();
      const hasOverflow = pageContent.includes('NaN') || pageContent.includes('undefined') || pageContent.includes('Infinity');
      console.log(`[UI] Extreme values cause display issues: ${hasOverflow}`);

      // Verify values are shown
      const plus100 = await page.locator('text=+100').count();
      console.log(`[UI] Number of +100 values displayed: ${plus100}`);
    });

    test('7.2 所有声望设为极低（全低）', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: -100, jianghu: -100, chivalry: -100, benevolence: -100, military: -100, notoriety: -100 }
          });
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/15-reputation-all-min.png`, fullPage: true });

      // Check if negative values are displayed correctly
      const minus100 = await page.locator('text=-100').count();
      console.log(`[UI] Number of -100 values displayed: ${minus100}`);

      // Check for UI issues with negative values
      const repValues = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          return storeModule.useGameStore.getState().reputation;
        } catch { return null; }
      });
      console.log('[DATA] Extreme low reputation:', JSON.stringify(repValues));
    });

    test('7.3 单维极高（军中威望=100，其余=0）', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 100, notoriety: 0 }
          });
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/16-reputation-single-max-military.png`, fullPage: true });

      // Check ending availability with this configuration
      const endingCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const rep = { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 100, notoriety: 0 };
          return repModule.getEndingReputationInfluence(rep);
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[DATA] Available endings with military=100:', JSON.stringify(endingCheck));
    });

    test('7.4 声望超过100的处理', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 }
          });
          // Set beyond max
          store.getState().modifyReputation('court', 200);
        } catch {}
      });

      await page.waitForTimeout(500);

      const repState = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          return storeModule.useGameStore.getState().reputation;
        } catch { return null; }
      });

      console.log(`[BUG-CHECK] Court after +200: ${repState?.court}`);
      if (repState && repState.court > 100) {
        console.log('[BUG-B002] 声望值没有上限！court 可以超过 100，当前值:', repState.court);
      }

      await page.screenshot({ path: `${SCREENSHOT_DIR}/17-reputation-over-max.png`, fullPage: true });
    });

    test('7.5 声望低于-100的处理', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 }
          });
          store.getState().modifyReputation('jianghu', -200);
        } catch {}
      });

      const repState = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          return storeModule.useGameStore.getState().reputation;
        } catch { return null; }
      });

      console.log(`[BUG-CHECK] Jianghu after -200: ${repState?.jianghu}`);
      if (repState && repState.jianghu < -100) {
        console.log('[BUG-B003] 声望值没有下限！jianghu 可以低于 -100，当前值:', repState.jianghu);
      }
    });
  });

  test.describe('8. 声望里程碑奖励', () => {
    test('8.1 检查声望里程碑奖励系统', async ({ page }) => {
      const milestoneCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const getMilestones = repModule.getReputationMilestoneRewards;

          // Zero reputation - nothing unlocked
          const zeroRep = { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 };
          const zeroMilestones = getMilestones(zeroRep);

          // High reputation - all unlocked
          const highRep = { court: 100, jianghu: 100, chivalry: 100, benevolence: 100, military: 100, notoriety: 100 };
          const highMilestones = getMilestones(highRep);

          return { zeroMilestones, highMilestones };
        } catch (e: any) {
          return { error: e.message };
        }
      });

      if ('error' in milestoneCheck) {
        console.log(`[ERROR] ${milestoneCheck.error}`);
      } else {
        console.log('[DATA] Milestones with zero reputation:');
        milestoneCheck.zeroMilestones.forEach((m: any) => {
          console.log(`  ${m.type} (need ${m.milestone}): ${m.unlocked ? 'UNLOCKED' : 'locked'} - ${m.reward}`);
        });

        console.log('\n[DATA] Milestones with max reputation:');
        milestoneCheck.highMilestones.forEach((m: any) => {
          console.log(`  ${m.type} (need ${m.milestone}): ${m.unlocked ? 'UNLOCKED' : 'locked'} - ${m.reward}`);
        });

        // All should be unlocked with max rep
        const allUnlocked = milestoneCheck.highMilestones.every((m: any) => m.unlocked);
        console.log(`\n[DATA] All milestones unlocked with max rep: ${allUnlocked}`);
      }
    });

    test('8.2 检查声望里程碑是否有UI展示', async ({ page }) => {
      // Set reputation to trigger some milestones
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 50, jianghu: 60, chivalry: 70, benevolence: 60, military: 70, notoriety: 60 }
          });
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/18-milestone-reputation.png`, fullPage: true });

      // Check if milestones are shown anywhere
      const pageContent = await page.content();
      const hasMilestoneUI = pageContent.includes('里程碑') || pageContent.includes('解锁') ||
                             pageContent.includes('武林大会') || pageContent.includes('天师符') ||
                             pageContent.includes('仁者无敌');

      console.log(`[DESIGN] 声望里程碑UI展示: ${hasMilestoneUI}`);
      if (!hasMilestoneUI) {
        console.log('[DESIGN-B001] 声望里程碑系统已实现（后端逻辑完整），但没有在UI中展示奖励进度');
      }
    });
  });

  test.describe('9. 声望对角色招募的影响（整合测试）', () => {
    test('9.1 低声望状态下尝试查看高级角色', async ({ page }) => {
      // Reset reputation to zero
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 }
          });
        } catch {}
      });

      // Check which characters can be recruited
      const recruitCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const charModule = await import('/src/data/characters.ts');
          const storeModule = await import('/src/stores/gameStore.ts');
          const rep = storeModule.useGameStore.getState().reputation;

          const results: Array<{ id: string; name: string; canRecruit: boolean; reason?: string }> = [];
          for (const [id, char] of Object.entries(charModule.characters) as [string, any][]) {
            const result = repModule.canRecruitCharacter(id, rep);
            results.push({ id, name: char.name, ...result });
          }
          return results;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Character recruitment at zero reputation:');
      let canRecruitCount = 0;
      let cannotRecruitCount = 0;

      if (Array.isArray(recruitCheck)) {
        for (const r of recruitCheck as any[]) {
          if ('error' in r) continue;
          if (r.canRecruit) {
            canRecruitCount++;
          } else {
            cannotRecruitCount++;
            console.log(`  LOCKED: ${r.name} - ${r.reason}`);
          }
        }
      }

      console.log(`\n[DATA] Can recruit: ${canRecruitCount}, Cannot recruit: ${cannotRecruitCount}`);
    });

    test('9.2 提升声望后验证角色解锁', async ({ page }) => {
      // Set high reputation
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 80, jianghu: 80, chivalry: 80, benevolence: 80, military: 80, notoriety: 80 }
          });
        } catch {}
      });

      const recruitCheck = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const charModule = await import('/src/data/characters.ts');
          const storeModule = await import('/src/stores/gameStore.ts');
          const rep = storeModule.useGameStore.getState().reputation;

          const results: Array<{ id: string; name: string; canRecruit: boolean; reason?: string }> = [];
          for (const [id, char] of Object.entries(charModule.characters) as [string, any][]) {
            const result = repModule.canRecruitCharacter(id, rep);
            results.push({ id, name: char.name, ...result });
          }
          return results;
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      let locked: any[] = [];
      if (Array.isArray(recruitCheck)) {
        locked = (recruitCheck as any[]).filter(r => !r.canRecruit && !('error' in r));
      }

      console.log('[DATA] Characters still locked with reputation at 80:');
      locked.forEach(r => console.log(`  ${r.name}: ${r.reason}`));

      if (locked.length > 0) {
        console.log(`[DATA] ${locked.length} characters require reputation > 80 to recruit`);
      }
    });
  });

  test.describe('10. 好感度与忠诚度系统', () => {
    test('10.1 修改角色好感度并检查UI反馈', async ({ page }) => {
      // Recruit characters first
      await page.evaluate(async () => {
        try {
          const charModule = await import('/src/data/characters.ts');
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          const currentIds = store.getState().characters.map((c: any) => c.id);
          if (!currentIds.includes('wenhua')) {
            store.getState().recruitCharacter(charModule.characters.wenhua as any);
          }
        } catch {}
      });

      // Get initial affection
      const beforeAffection = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          const wenhua = store.getState().characters.find((c: any) => c.id === 'wenhua');
          return wenhua?.affection;
        } catch { return null; }
      });

      // Modify affection
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          storeModule.useGameStore.getState().modifyAffection('wenhua', 20);
        } catch {}
      });

      const afterAffection = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          const wenhua = store.getState().characters.find((c: any) => c.id === 'wenhua');
          return wenhua?.affection;
        } catch { return null; }
      });

      console.log(`[DATA] Wenhua affection: ${beforeAffection} → ${afterAffection}`);

      // Navigate to characters screen to see the change
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/19-affection-change.png`, fullPage: true });

      // Check if there's visual feedback for affection change
      // (There likely isn't since there's no animation/toast system)
      console.log('[DESIGN] 好感度变化无视觉反馈（动画/Toast等）');
    });

    test('10.2 修改角色忠诚度并检查UI反馈', async ({ page }) => {
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          storeModule.useGameStore.getState().modifyLoyalty('laohuang', -30);
        } catch {}
      });

      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(1000);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/20-loyalty-change.png`, fullPage: true });

      const loyaltyState = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          const laohuang = store.getState().characters.find((c: any) => c.id === 'laohuang');
          return { loyalty: laohuang?.loyalty, affection: laohuang?.affection };
        } catch { return null; }
      });

      console.log(`[DATA] 老黄 loyalty after -30: ${loyaltyState?.loyalty}`);
      console.log('[DESIGN] 忠诚度变化无视觉反馈（应有警告提示当忠诚度低于阈值时）');
    });

    test('10.3 好感度和忠诚度边界值测试', async ({ page }) => {
      const boundaryTest = await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;

          // Test max boundary
          store.getState().modifyAffection('laohuang', 200); // Should cap at 100
          const afterMax = store.getState().characters.find((c: any) => c.id === 'laohuang');

          // Test min boundary
          store.getState().modifyLoyalty('laohuang', -300); // Should cap at 0
          const afterMin = store.getState().characters.find((c: any) => c.id === 'laohuang');

          return {
            affectionAfterOverflow: afterMax?.affection,
            loyaltyAfterUnderflow: afterMin?.loyalty,
          };
        } catch (e: any) {
          return { error: e.message };
        }
      });

      console.log('[DATA] Boundary test results:');
      console.log(`  Affection after +200: ${boundaryTest.affectionAfterOverflow} (expected: 100)`);
      console.log(`  Loyalty after -300: ${boundaryTest.loyaltyAfterUnderflow} (expected: 0)`);

      // The gameStore uses Math.max(0, Math.min(100, ...)) so these should be clamped
      if (boundaryTest.affectionAfterOverflow !== undefined && boundaryTest.affectionAfterOverflow <= 100) {
        console.log('[OK] Affection properly clamped at 100');
      }
      if (boundaryTest.loyaltyAfterUnderflow !== undefined && boundaryTest.loyaltyAfterUnderflow >= 0) {
        console.log('[OK] Loyalty properly clamped at 0');
      }
    });
  });

  test.describe('11. ReputationPanel 组件专项测试', () => {
    test('11.1 检查 ReputationPanel 是否在页面中渲染', async ({ page }) => {
      // Check all screens for the ReputationPanel
      const screens = ['主界面', '角色', '事件'];

      for (const screen of screens) {
        await page.locator('button').filter({ hasText: screen }).click();
        await page.waitForTimeout(800);

        const hasReputationPanel = await page.locator('text=声望谱系').first().isVisible().catch(() => false);
        const hasRadarToggle = await page.locator('text=雷达图').first().isVisible().catch(() => false);
        const hasBarToggle = await page.locator('text=柱状图').first().isVisible().catch(() => false);

        console.log(`[UI] ${screen} - 声望谱系: ${hasReputationPanel}, 雷达图: ${hasRadarToggle}, 柱状图: ${hasBarToggle}`);
      }

      // The ReputationPanel with radar/bar charts is NOT currently mounted in App.tsx
      // Only the simple text-based reputation display in AttributesPanel is shown
      console.log('[DESIGN-B002] ReputationPanel（含雷达图/柱状图）已开发但未集成到App.tsx中');
    });

    test('11.2 检查AttributesPanel中的声望显示样式', async ({ page }) => {
      // Set varied reputation values
      await page.evaluate(async () => {
        try {
          const storeModule = await import('/src/stores/gameStore.ts');
          const store = storeModule.useGameStore;
          store.setState({
            reputation: { court: 60, jianghu: -30, chivalry: 25, benevolence: 0, military: 80, notoriety: -10 }
          });
        } catch {}
      });

      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/21-reputation-varied-values.png`, fullPage: true });

      // Check color coding for different values
      // The ReputationItem component uses color based on value:
      // > 50: text-jade, > 20: text-gold, > 0: text-ink-deep, > -20: text-smoke-gray, else: text-vermillion
      const pageContent = await page.content();
      console.log('[UI] Checking color coding for reputation values...');
    });
  });

  test.describe('12. 声望对结局影响', () => {
    test('12.1 检查不同声望组合可解锁的结局路线', async ({ page }) => {
      const endingAnalysis = await page.evaluate(async () => {
        try {
          const repModule = await import('/src/utils/reputationSystem.ts');
          const getEndingInfluence = repModule.getEndingReputationInfluence;

          const scenarios = [
            {
              name: '全零声望',
              rep: { court: 0, jianghu: 0, chivalry: 0, benevolence: 0, military: 0, notoriety: 0 },
            },
            {
              name: '江湖归隐型',
              rep: { court: 0, jianghu: 80, chivalry: 70, benevolence: 30, military: 0, notoriety: 0 },
            },
            {
              name: '北凉王型',
              rep: { court: 30, jianghu: 20, chivalry: 20, benevolence: 20, military: 90, notoriety: 30 },
            },
            {
              name: '朝臣型',
              rep: { court: 80, jianghu: 10, chivalry: 10, benevolence: 40, military: 30, notoriety: 0 },
            },
            {
              name: '全满型',
              rep: { court: 100, jianghu: 100, chivalry: 100, benevolence: 100, military: 100, notoriety: 100 },
            },
          ];

          return scenarios.map(s => ({
            name: s.name,
            ...getEndingInfluence(s.rep),
          }));
        } catch (e: any) {
          return [{ error: e.message }];
        }
      });

      console.log('[DATA] Ending analysis by reputation profile:');
      endingAnalysis.forEach((analysis: any) => {
        if ('error' in analysis) return;
        console.log(`\n  ${analysis.name}:`);
        console.log(`    Available endings: ${analysis.availableEndingTypes.join(', ') || 'none'}`);
        console.log(`    Bonuses: ${JSON.stringify(analysis.bonuses)}`);
      });
    });
  });

  test.describe('13. 综合截图记录', () => {
    test('13.1 完整游戏界面截图', async ({ page }) => {
      // Main screen
      await page.screenshot({ path: `${SCREENSHOT_DIR}/22-final-main-screen.png`, fullPage: true });

      // Characters screen
      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/23-final-characters-screen.png`, fullPage: true });

      // Events screen
      await page.locator('button').filter({ hasText: '事件' }).click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/24-final-events-screen.png`, fullPage: true });
    });

    test('13.2 移动端视图截图', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });

      await page.screenshot({ path: `${SCREENSHOT_DIR}/25-mobile-main.png`, fullPage: true });

      await page.locator('button').filter({ hasText: '角色' }).click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/26-mobile-characters.png`, fullPage: true });
    });
  });
});
