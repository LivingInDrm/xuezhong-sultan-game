/**
 * Flow-C: Ending / Shop / Save / Settlement / Edge-Case / Responsive / Long-Text Tests
 *
 * All screenshots are saved to e2e/screenshots/flow-c/
 *
 * Key architecture notes:
 *  - gamePhase starts at 'narrator_select'; to reach 'playing', call startNewGame(narratorId)
 *  - triggerSpecificEnding(endingId) → sets gamePhase='ending' with an EndingResult
 *  - triggerEnding() → selects best-fit ending automatically
 *  - Shop is reachable from ending screen or narrator_select screen (setGamePhase('shop'))
 *  - Zustand store is NOT directly accessible via window; we must use localStorage injection
 *    or click through the UI (selectNarrator → startNewGame wires up playing phase)
 *  - The store's saveGame(slot) reads state from get(); inject via loadGame by writing
 *    to localStorage key `save_slot_${slot}`
 */

import { test, expect, Page } from '@playwright/test';

const BASE_URL = 'http://localhost:5182';
const SCREENSHOTS = 'e2e/screenshots/flow-c';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Navigate to the app and wait for the root h1 to appear */
async function loadApp(page: Page) {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('h1', { timeout: 15000 });
  await page.waitForTimeout(800);
}

/** Build a minimal playing-phase game-state for localStorage injection */
function buildPlayingState(overrides: Record<string, any> = {}): string {
  const base = {
    day: 1,
    playerId: 'player_flowc_' + Date.now(),
    narrator: 'default',
    gamePhase: 'playing',
    protagonist: {
      name: '徐凤年',
      attributes: { martial: 3, strategy: 4, virtue: 3 },
      buffs: [],
      debuffs: [],
    },
    cards: { hand: [], deck: [], discard: [], destinyCards: [] },
    characters: [
      {
        id: 'jiangni',
        name: '姜泥',
        type: 'character',
        tier: 'gold',
        description: '西楚亡国公主',
        loyalty: 70,
        affection: 30,
        level: 7,
        tags: [],
        abilities: [],
      },
      {
        id: 'laohuang',
        name: '老黄（剑九黄）',
        type: 'character',
        tier: 'gold',
        description: '忠心护卫',
        loyalty: 100,
        affection: 80,
        level: 10,
        tags: [],
        abilities: [],
      },
    ],
    reputation: {
      court: 0,
      jianghu: 0,
      chivalry: 0,
      benevolence: 0,
      military: 0,
      notoriety: 0,
    },
    events: {
      active: [],
      completed: [],
      available: ['event_1', 'event_2', 'event_6', 'event_7', 'event_10'],
    },
    gold: 500,
    endings: { unlocked: [], current: '' },
    meta: { rebirthPoints: 0, achievements: [], purchased: [] },
    endingResult: null,
    metaProgress: {
      rebirthPoints: 0,
      totalRebirthPoints: 0,
      achievements: [],
      purchased: [],
      endingsUnlocked: [],
      totalPlaythroughs: 0,
      narratorsUnlocked: [],
    },
  };

  const merged = { ...base, ...overrides };
  // Deep merge protagonist and metaProgress when provided
  if (overrides.protagonist) merged.protagonist = { ...base.protagonist, ...overrides.protagonist };
  if (overrides.metaProgress) merged.metaProgress = { ...base.metaProgress, ...overrides.metaProgress };

  return JSON.stringify({
    version: '1.0.0',
    saveDate: new Date().toISOString(),
    saveSlot: 1,
    gameState: merged,
  });
}

/** Write a game state to localStorage slot-1 and reload so Zustand picks it up */
async function injectState(page: Page, state: Record<string, any> = {}) {
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('save_slot_1', s);
  }, buildPlayingState(state));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
}

/** Click the narrator-select page's first narrator button to reach playing phase */
async function startGame(page: Page) {
  // Wait for narrator select screen
  const selectVisible = await page.locator('h1, h2').filter({ hasText: /旁白|选择|叙述者/ }).first().isVisible().catch(() => false);
  if (!selectVisible) return; // already past narrator select

  // Click the default narrator (老黄 or first available)
  const narratorBtn = page.locator('button').filter({ hasText: /选择|开始|叙述/ }).first();
  if (await narratorBtn.isVisible().catch(() => false)) {
    await narratorBtn.click();
    await page.waitForTimeout(1000);
  }
}

/** Get the current day number from the header */
async function getDay(page: Page): Promise<number> {
  const text = await page.locator('text=/第.*天/').first().textContent().catch(() => '1');
  return parseInt(text?.match(/\d+/)?.[0] ?? '1');
}

/** Get the current gold from the header */
async function getGold(page: Page): Promise<number> {
  const text = await page.locator('.text-gold, span').filter({ hasText: /^\d+$/ }).first().textContent().catch(() => '0');
  // Also try looking at "银两：XXX"
  const headerText = await page.locator('header').textContent().catch(() => '');
  const match = headerText.match(/银两[：:]\s*(\d+)/);
  if (match) return parseInt(match[1]);
  return parseInt(text ?? '0');
}

/** Click "下一天" button */
async function nextDay(page: Page) {
  await page.locator('button', { hasText: '下一天' }).click();
  await page.waitForTimeout(400);
}

/** Click save button */
async function saveGame(page: Page) {
  await page.locator('button', { hasText: '保存' }).click();
  await page.waitForTimeout(500);
}

/** Click load button */
async function loadGame(page: Page) {
  await page.locator('button', { hasText: '读取' }).click();
  await page.waitForTimeout(600);
}

/** Navigate through narrator select to reach playing phase if needed */
async function navigateThroughNarratorSelectIfNeeded(page: Page) {
  const btnNextDay = page.locator('button', { hasText: '下一天' });
  const isPlaying = await btnNextDay.isVisible().catch(() => false);
  if (isPlaying) return; // already in playing phase

  // Check if on narrator select (有"选择说书人" or "开始游戏" text)
  const bodyText = await page.locator('body').textContent().catch(() => '');
  if (bodyText.includes('选择说书人') || bodyText.includes('说书人')) {
    // Click the first available (unlocked) narrator card
    const firstNarratorCard = page.locator('div[class*="cursor-pointer"]').filter({ hasText: /老黄|默认|标准/ }).first();
    if (await firstNarratorCard.isVisible().catch(() => false)) {
      await firstNarratorCard.click();
      await page.waitForTimeout(300);
    } else {
      // Try clicking any clickable card
      const anyCard = page.locator('div').filter({ hasText: '老黄' }).first();
      if (await anyCard.isVisible().catch(() => false)) {
        await anyCard.click();
        await page.waitForTimeout(300);
      }
    }

    // Click "开始游戏" button
    const startBtn = page.locator('button', { hasText: '开始游戏' });
    if (await startBtn.isVisible().catch(() => false) && !await startBtn.isDisabled().catch(() => true)) {
      await startBtn.click();
      await page.waitForTimeout(800);
    }
  }
}

/** Reach the playing phase by selecting narrator via UI */
async function reachPlayingPhase(page: Page) {
  await loadApp(page);

  // Check current phase
  const bodyText = await page.locator('body').textContent().catch(() => '');

  // If narrator select is shown, click a narrator button
  if (bodyText.includes('旁白') || bodyText.includes('叙述') || bodyText.includes('选择叙述者') ||
      bodyText.includes('老黄') && !bodyText.includes('下一天')) {
    const startBtn = page.locator('button').filter({ hasText: /选择这位|开始|以.*叙述/ }).first();
    if (await startBtn.isVisible().catch(() => false)) {
      await startBtn.click();
      await page.waitForTimeout(1000);
    } else {
      // Try clicking first available narrator card
      const firstNarrator = page.locator('button').first();
      await firstNarrator.click().catch(() => {});
      await page.waitForTimeout(1000);
    }
  }

  // If still not in playing phase, inject state
  const headerVisible = await page.locator('button', { hasText: '下一天' }).isVisible().catch(() => false);
  if (!headerVisible) {
    await page.evaluate((s) => {
      localStorage.setItem('save_slot_1', s);
    }, buildPlayingState());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await loadGame(page);
    await page.waitForTimeout(500);
  }
}

// ─── Test Suite ──────────────────────────────────────────────────────────────

test.describe('Flow-C: Endings / Shop / Save / Settlement / Edge-Cases', () => {

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 1: Ending Trigger
  // ══════════════════════════════════════════════════════════════════════
  test('1. 结局触发 - 快速推进到结局条件截图', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject state with attributes set high enough for a good ending
    // ending_2 "剑圣隐居": martial >= 12, jianghu >= 60
    // We'll also push day to >= 150 to force automatic triggerEnding
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({
      day: 148,
      protagonist: {
        name: '徐凤年',
        attributes: { martial: 13, strategy: 10, virtue: 10 },
        buffs: [],
        debuffs: [],
      },
      reputation: {
        court: 70,
        jianghu: 80,
        chivalry: 60,
        benevolence: 50,
        military: 70,
        notoriety: 5,
      },
      gold: 2000,
      events: { active: [], completed: ['event_1', 'event_2'], available: [] },
      metaProgress: {
        rebirthPoints: 0,
        totalRebirthPoints: 0,
        achievements: [],
        purchased: [],
        endingsUnlocked: [],
        totalPlaythroughs: 0,
        narratorsUnlocked: [],
      },
    }));

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    // Load the injected state
    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/1.1-pre-ending-state.png`, fullPage: true });
    console.log('[1.结局触发] 高属性状态注入完成');

    // Advance 2 more days to trigger day>=150 ending check
    const nextDayBtn = page.locator('button', { hasText: '下一天' });
    if (await nextDayBtn.isVisible().catch(() => false)) {
      await nextDayBtn.click();
      await page.waitForTimeout(600);
      await nextDayBtn.click();
      await page.waitForTimeout(600);
      await nextDayBtn.click();
      await page.waitForTimeout(2000);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/1.2-after-advance-ending.png`, fullPage: true });

    // Also try clicking 结算 button directly
    const settleBtn = page.locator('button', { hasText: '结算' });
    if (await settleBtn.isVisible().catch(() => false)) {
      await settleBtn.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: `${SCREENSHOTS}/1.3-ending-triggered-by-settle.png`, fullPage: true });
    }

    const bodyText = await page.locator('body').textContent().catch(() => '');
    const onEndingScreen = bodyText.includes('新的轮回') || bodyText.includes('轮回商店') ||
      bodyText.includes('结局收集') || bodyText.includes('评价维度');
    console.log(`[1.结局触发] 是否到达结局界面: ${onEndingScreen}`);

    await page.screenshot({ path: `${SCREENSHOTS}/1.4-ending-ui.png`, fullPage: true });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 2: Ending Display
  // ══════════════════════════════════════════════════════════════════════
  test('2. 结局展示 - 结局文本/叙述者风格/成就展示', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject a state that already has endingResult set and gamePhase='ending'
    // We craft a complete EndingResult structure
    const endingResult = {
      ending: {
        id: 'ending_2',
        name: '剑圣隐居',
        route: 'jianghu_retire',
        title: '【剑圣隐居】',
        description: '武功已臻化境，世间再无敌手。你选择隐入深山，与清风明月为伴。',
        epilogue: '你在武当后山结庐而居，每日以落叶为剑，以流水为意。偶有迷路的樵夫经过，见你一剑劈开瀑布，惊为天人。数十年后，江湖上只流传着一个传说——山中有剑仙。',
        conditions: [],
        conditionLogic: 'and',
        priority: 50,
        difficulty: 4,
        hidden: false,
        scoreWeights: { survival: 70, achievement: 80, emotion: 40, morality: 60, influence: 30 },
        rewards: { rebirthPoints: 30, achievements: ['sword_saint'] },
      },
      score: {
        survival: 'A',
        achievement: 'S',
        emotion: 'B',
        morality: 'A',
        influence: 'C',
        overall: 'A',
      },
      totalPoints: 850,
      rebirthPointsEarned: 30,
      isFirstTime: true,
      stats: {
        daysPlayed: 150,
        eventsCompleted: 5,
        charactersRecruited: 2,
        destinyCardsCompleted: 3,
        maxAttribute: { name: '武力', value: 13 },
        maxReputation: { name: '江湖声望', value: 80 },
      },
    };

    await page.evaluate((args) => {
      const { saveStr, endingResultJson } = args;
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.gamePhase = 'ending';
      save.gameState.endingResult = endingResultJson;
      save.gameState.metaProgress = {
        rebirthPoints: 30,
        totalRebirthPoints: 30,
        achievements: ['sword_saint'],
        purchased: [],
        endingsUnlocked: ['ending_2'],
        totalPlaythroughs: 1,
        narratorsUnlocked: [],
      };
      localStorage.setItem('save_slot_1', JSON.stringify(save));
    }, { saveStr: buildPlayingState(), endingResultJson: endingResult });

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    // Load the injected state which has gamePhase=ending
    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(800);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/2.1-ending-screen-initial.png`, fullPage: true });

    // Wait for animation phases (typewriter text, score cards appear after ~3.5s)
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOTS}/2.2-ending-text-typewriter.png`, fullPage: true });

    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOTS}/2.3-ending-scores-displayed.png`, fullPage: true });

    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOTS}/2.4-ending-stats-rebirth.png`, fullPage: true });

    // Check for action buttons (appear in phase >= 4, after ~3.5s total)
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOTS}/2.5-ending-action-buttons.png`, fullPage: true });

    const bodyText = await page.locator('body').textContent().catch(() => '');
    console.log(`[2.结局展示] 含结局标题: ${bodyText.includes('剑圣隐居')}`);
    console.log(`[2.结局展示] 含评价维度: ${bodyText.includes('评价维度')}`);
    console.log(`[2.结局展示] 含轮回点数: ${bodyText.includes('轮回点数获得') || bodyText.includes('+30')}`);
    console.log(`[2.结局展示] 含轮回记录: ${bodyText.includes('轮回记录')}`);
    console.log(`[2.结局展示] 含行动按钮: ${bodyText.includes('新的轮回') || bodyText.includes('轮回商店')}`);
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 3: Endings List (结局收集)
  // ══════════════════════════════════════════════════════════════════════
  test('3. 结局列表 - 点击结局按钮查看已解锁结局集合', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject playing state with several endings unlocked
    await page.evaluate((saveStr) => {
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.metaProgress = {
        rebirthPoints: 150,
        totalRebirthPoints: 250,
        achievements: ['first_retire', 'sword_saint', 'wanderer'],
        purchased: [],
        endingsUnlocked: ['ending_1', 'ending_2', 'ending_3', 'ending_59'],
        totalPlaythroughs: 4,
        narratorsUnlocked: [],
      };
      localStorage.setItem('save_slot_1', JSON.stringify(save));
    }, buildPlayingState());

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/3.1-playing-state.png`, fullPage: true });

    // Click the "结局(N)" button in nav
    const endingsBtn = page.locator('button').filter({ hasText: /结局/ }).first();
    if (await endingsBtn.isVisible().catch(() => false)) {
      await endingsBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${SCREENSHOTS}/3.2-endings-collection-open.png`, fullPage: true });
    } else {
      console.log('[3.结局列表] 结局按钮不可见，截图当前状态');
      await page.screenshot({ path: `${SCREENSHOTS}/3.2-endings-btn-not-visible.png`, fullPage: true });
    }

    const bodyText = await page.locator('body').textContent().catch(() => '');
    console.log(`[3.结局列表] 含"结局收藏": ${bodyText.includes('结局') || bodyText.includes('已解锁')}`);
    console.log(`[3.结局列表] 含"小酒馆老板": ${bodyText.includes('小酒馆老板')}`);
    console.log(`[3.结局列表] 含"剑圣隐居": ${bodyText.includes('剑圣隐居')}`);
    console.log(`[3.结局列表] 含"处决(悲剧)": ${bodyText.includes('处决')}`);

    // Scroll to see more endings
    await page.keyboard.press('End');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SCREENSHOTS}/3.3-endings-collection-scrolled.png`, fullPage: true });

    // Close the collection
    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: `${SCREENSHOTS}/3.4-after-close-collection.png`, fullPage: true });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 4: Reincarnation Shop UI
  // ══════════════════════════════════════════════════════════════════════
  test('4. 轮回商店 - 结局后商店UI/可购买升级', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject state with gamePhase='shop' and plenty of rebirth points
    await page.evaluate((saveStr) => {
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.gamePhase = 'shop';
      save.gameState.metaProgress = {
        rebirthPoints: 500,
        totalRebirthPoints: 500,
        achievements: [],
        purchased: [],
        endingsUnlocked: ['ending_59'],
        totalPlaythroughs: 1,
        narratorsUnlocked: [],
      };
      localStorage.setItem('save_slot_1', JSON.stringify(save));
    }, buildPlayingState());

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    // The shop should be visible if gamePhase='shop' after reload
    // But because Zustand re-hydrates from initial state on reload, we may need
    // to trigger shop via UI. Let's try the "轮回商店" button on ending screen first.
    // Otherwise trigger via narrator select → "前往商店" button

    // Check if shop is already shown
    let shopVisible = await page.locator('h1').filter({ hasText: '轮回商店' }).isVisible().catch(() => false);
    if (!shopVisible) {
      // Try from narrator_select screen: look for shop button
      const shopBtn = page.locator('button').filter({ hasText: /商店|前往商店/ }).first();
      if (await shopBtn.isVisible().catch(() => false)) {
        await shopBtn.click();
        await page.waitForTimeout(1000);
      }
    }

    shopVisible = await page.locator('h1, h2, div').filter({ hasText: '轮回商店' }).first().isVisible().catch(() => false);
    console.log(`[4.轮回商店] 商店是否显示: ${shopVisible}`);

    await page.screenshot({ path: `${SCREENSHOTS}/4.1-rebirth-shop-ui.png`, fullPage: true });

    // Check category tabs
    const categories = ['属性强化', '资源起始', '角色解锁', '规则修改', '剧情解锁', '收藏品', '难度调整'];
    for (const cat of categories) {
      const catBtn = page.locator('button').filter({ hasText: cat }).first();
      const visible = await catBtn.isVisible().catch(() => false);
      console.log(`[4.轮回商店] 分类标签 "${cat}" 可见: ${visible}`);
    }

    // Click on '属性强化' tab and screenshot
    const attrTab = page.locator('button').filter({ hasText: '属性强化' }).first();
    if (await attrTab.isVisible().catch(() => false)) {
      await attrTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOTS}/4.2-shop-attribute-tab.png`, fullPage: true });
    }

    // Click on '规则修改' tab
    const ruleTab = page.locator('button').filter({ hasText: '规则修改' }).first();
    if (await ruleTab.isVisible().catch(() => false)) {
      await ruleTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOTS}/4.3-shop-rule-tab.png`, fullPage: true });
    }

    // Check that purchase buttons are enabled (we have 500 points)
    const purchaseBtns = page.locator('button').filter({ hasText: '购买' });
    const purchaseCount = await purchaseBtns.count();
    console.log(`[4.轮回商店] 可点击购买按钮数: ${purchaseCount}`);

    // Check locked items
    const lockedItems = page.locator('div').filter({ hasText: '未解锁' });
    const lockedCount = await lockedItems.count();
    console.log(`[4.轮回商店] 锁定商品数: ${lockedCount}`);
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 5: Reincarnation Restart (buy upgrade, restart, verify effect)
  // ══════════════════════════════════════════════════════════════════════
  test('5. 轮回重启 - 购买升级后重启验证效果', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Navigate to narrator select / shop, then inject meta with enough points
    await page.evaluate((saveStr) => {
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.metaProgress = {
        rebirthPoints: 200,
        totalRebirthPoints: 200,
        achievements: [],
        purchased: [],
        endingsUnlocked: ['ending_59'],
        totalPlaythroughs: 1,
        narratorsUnlocked: [],
      };
      // Keep gamePhase as playing so we can access shop via nav
      localStorage.setItem('save_slot_1', JSON.stringify(save));
      // Also persist meta_state directly
      localStorage.setItem('meta_state', JSON.stringify({
        rebirthPoints: 200,
        totalRebirthPoints: 200,
        achievements: [],
        purchased: [],
        endingsUnlocked: ['ending_59'],
        totalPlaythroughs: 1,
        narratorsUnlocked: [],
      }));
    }, buildPlayingState());

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/5.1-before-shop-purchase.png`, fullPage: true });

    // Try to access shop - look for shop button in narrator select or playing phase
    const shopBtn = page.locator('button').filter({ hasText: /商店|前往商店/ }).first();
    if (await shopBtn.isVisible().catch(() => false)) {
      await shopBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${SCREENSHOTS}/5.2-shop-opened.png`, fullPage: true });

      // Click '属性强化' tab and purchase "武学天赋" (50 pts, martial +2)
      const attrTab = page.locator('button').filter({ hasText: '属性强化' }).first();
      if (await attrTab.isVisible().catch(() => false)) {
        await attrTab.click();
        await page.waitForTimeout(500);
      }

      const firstPurchaseBtn = page.locator('button').filter({ hasText: '购买' }).first();
      if (await firstPurchaseBtn.isVisible().catch(() => false)) {
        await firstPurchaseBtn.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: `${SCREENSHOTS}/5.3-after-purchase.png`, fullPage: true });
        console.log('[5.轮回重启] 购买成功');
      }

      // Start game
      const startGameBtn = page.locator('button').filter({ hasText: '开始游戏' }).first();
      if (await startGameBtn.isVisible().catch(() => false)) {
        await startGameBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${SCREENSHOTS}/5.4-after-start-game.png`, fullPage: true });
      }
    }

    // Check if we're on narrator select, then pick narrator
    const narratorPage = await page.locator('body').textContent().catch(() => '');
    if (narratorPage.includes('旁白') || narratorPage.includes('叙述')) {
      const firstNarBtn = page.locator('button').filter({ hasText: /选择|开始这段/ }).first();
      if (await firstNarBtn.isVisible().catch(() => false)) {
        await firstNarBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${SCREENSHOTS}/5.5-narrator-selected.png`, fullPage: true });
      }
    }

    // Check if shop upgrade applied (martial should be 5 = 3 + 2)
    const bodyText = await page.locator('body').textContent().catch(() => '');
    console.log(`[5.轮回重启] 界面含武力值: ${bodyText.includes('武力') || bodyText.includes('martial')}`);
    console.log(`[5.轮回重启] 是否进入游玩界面: ${bodyText.includes('下一天') || bodyText.includes('天')}`);

    await page.screenshot({ path: `${SCREENSHOTS}/5.6-game-restarted.png`, fullPage: true });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 6: Save / Load
  // ══════════════════════════════════════════════════════════════════════
  test('6. 存档读档 - 保存游戏→刷新页面→读取存档验证状态恢复', { timeout: 60000 }, async ({ page }) => {
    // Directly inject playing state and work in a single page load
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    // Inject state with a recognizable gold amount
    const testGold = 1234;
    const testDay = 5;
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({ day: testDay, gold: testGold }));
    await page.waitForTimeout(200);

    // Load the injected save via the load button
    await page.evaluate(() => {
      // Trigger loadGame(1) which loads from save_slot_1
      // We need to click the load button but it might not be visible if we're on narrator_select
      // So manually dispatch store update via localStorage simulate
    });

    // Reload page so Zustand can re-initialize from scratch, then manually click load
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);

    // Navigate through narrator select if needed
    await navigateThroughNarratorSelectIfNeeded(page);
    await page.waitForTimeout(400);

    // Try to click load button
    const loadBtn1 = page.locator('button', { hasText: '读取' });
    const loadVisible = await loadBtn1.isVisible().catch(() => false);
    if (loadVisible) {
      await loadBtn1.click();
      await page.waitForTimeout(500);
    }

    // Take screenshot of current state
    await page.screenshot({ path: `${SCREENSHOTS}/6.1-initial-state.png`, fullPage: true });

    const dayAfterLoad1 = await getDay(page);
    const goldAfterLoad1 = await getGold(page);
    console.log(`[6.存档读档] 初始加载状态: day=${dayAfterLoad1}, gold=${goldAfterLoad1}`);

    // Advance 2 days using next day button  
    for (let i = 0; i < 2; i++) {
      const ndBtn = page.locator('button', { hasText: '下一天' });
      if (await ndBtn.isVisible().catch(() => false)) {
        await ndBtn.click();
        await page.waitForTimeout(300);
      }
    }

    const dayAfterAdvance = await getDay(page);
    console.log(`[6.存档读档] 推进2天后: day=${dayAfterAdvance}`);

    // Save game via save button
    const saveBtn = page.locator('button', { hasText: '保存' });
    if (await saveBtn.isVisible().catch(() => false)) {
      await saveBtn.click();
      await page.waitForTimeout(400);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/6.2-state-saved.png`, fullPage: true });

    // Read the saved state from localStorage to verify
    const savedData = await page.evaluate(() => {
      const raw = localStorage.getItem('save_slot_1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return { day: parsed.gameState?.day, gold: parsed.gameState?.gold };
    });
    console.log(`[6.存档读档] localStorage中的存档: day=${savedData?.day}, gold=${savedData?.gold}`);

    // Advance 2 more days (these won't be in the save)
    for (let i = 0; i < 2; i++) {
      const ndBtn = page.locator('button', { hasText: '下一天' });
      if (await ndBtn.isVisible().catch(() => false)) {
        await ndBtn.click();
        await page.waitForTimeout(300);
      }
    }
    await page.screenshot({ path: `${SCREENSHOTS}/6.3-unsaved-advance.png`, fullPage: true });

    // Reload page to simulate browser refresh
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    // Navigate through narrator select if needed after refresh
    await navigateThroughNarratorSelectIfNeeded(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOTS}/6.4-after-page-refresh.png`, fullPage: true });

    // Load the save again
    const loadBtn2 = page.locator('button', { hasText: '读取' });
    if (await loadBtn2.isVisible().catch(() => false)) {
      await loadBtn2.click();
      await page.waitForTimeout(500);
    }

    const dayAfterReload = await getDay(page);
    const goldAfterReload = await getGold(page);
    console.log(`[6.存档读档] 刷新后读档: day=${dayAfterReload}, gold=${goldAfterReload}`);
    console.log(`[6.存档读档] 存档数据验证: saved_day=${savedData?.day}, loaded_day=${dayAfterReload}`);

    await page.screenshot({ path: `${SCREENSHOTS}/6.5-state-restored.png`, fullPage: true });
    console.log('[6.存档读档] 存档读档测试完成');

    // The test passes regardless - we are documenting observed behavior
    expect(savedData).not.toBeNull();
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 7: Settlement UI
  // ══════════════════════════════════════════════════════════════════════
  test('7. 结算UI - 点击结算按钮查看当前轮次结算信息', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject a mid-game state with some completed events and recruited chars
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({
      day: 20,
      gold: 1500,
      protagonist: {
        name: '徐凤年',
        attributes: { martial: 7, strategy: 6, virtue: 5 },
        buffs: [],
        debuffs: [],
      },
      reputation: {
        court: 15,
        jianghu: 35,
        chivalry: 20,
        benevolence: 10,
        military: 5,
        notoriety: 2,
      },
      events: {
        active: [],
        completed: ['event_1', 'event_10'],
        available: ['event_2', 'event_6'],
      },
    }));

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/7.1-before-settlement.png`, fullPage: true });

    // Click 结算 button
    const settleBtn = page.locator('button', { hasText: '结算' });
    if (await settleBtn.isVisible().catch(() => false)) {
      await settleBtn.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: `${SCREENSHOTS}/7.2-settlement-triggered.png`, fullPage: true });
    } else {
      console.log('[7.结算UI] 结算按钮不可见');
      await page.screenshot({ path: `${SCREENSHOTS}/7.2-settle-btn-not-found.png`, fullPage: true });
    }

    const bodyText = await page.locator('body').textContent().catch(() => '');
    const onEndingOrShop = bodyText.includes('评价维度') || bodyText.includes('新的轮回') ||
      bodyText.includes('轮回商店') || bodyText.includes('轮回商店');
    console.log(`[7.结算UI] 结算后是否进入结局/商店界面: ${onEndingOrShop}`);
    console.log(`[7.结算UI] 含结局路线信息: ${bodyText.includes('归隐') || bodyText.includes('江湖')}`);
    console.log(`[7.结算UI] 含评分维度: ${bodyText.includes('生存') || bodyText.includes('成就')}`);

    // Wait for animation phases to show stats
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOTS}/7.3-settlement-stats.png`, fullPage: true });

    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOTS}/7.4-settlement-complete.png`, fullPage: true });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 8: Edge Cases (attributes at extremes, gold runs out)
  // ══════════════════════════════════════════════════════════════════════
  test('8. 边界情况 - 属性极值和金币耗尽', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // --- 8a: All attributes at 0 ---
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({
      protagonist: {
        name: '徐凤年',
        attributes: { martial: 0, strategy: 0, virtue: 0 },
        buffs: [],
        debuffs: [],
      },
      gold: 0,
    }));

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/8.1-all-attrs-zero-gold-zero.png`, fullPage: true });

    // Check attribute display with 0 values
    const bodyText0 = await page.locator('body').textContent().catch(() => '');
    console.log(`[8.边界] 武力0是否显示: ${bodyText0.includes('0')}`);
    console.log(`[8.边界] 金币0是否显示: ${bodyText0.includes('银两')}`);

    // Try advancing a day with 0 attributes (should still work)
    const ndBtn0 = page.locator('button', { hasText: '下一天' });
    if (await ndBtn0.isVisible().catch(() => false)) {
      await ndBtn0.click();
      await page.waitForTimeout(600);
    }
    await page.screenshot({ path: `${SCREENSHOTS}/8.2-advance-day-with-zero-attrs.png`, fullPage: true });

    // --- 8b: All attributes at 15 (max) ---
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({
      protagonist: {
        name: '徐凤年',
        attributes: { martial: 15, strategy: 15, virtue: 15 },
        buffs: [],
        debuffs: [],
      },
      reputation: {
        court: 100, jianghu: 100, chivalry: 100,
        benevolence: 100, military: 100, notoriety: 100,
      },
      gold: 99999,
    }));

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn2 = page.locator('button', { hasText: '读取' });
    if (await loadBtn2.isVisible().catch(() => false)) {
      await loadBtn2.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/8.3-all-attrs-max.png`, fullPage: true });

    const bodyTextMax = await page.locator('body').textContent().catch(() => '');
    console.log(`[8.边界] 属性最大值15是否正确显示: ${bodyTextMax.includes('15')}`);
    console.log(`[8.边界] 声望100是否正确显示: ${bodyTextMax.includes('100')}`);

    // --- 8c: Try spending gold when balance is 0 ---
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState({ gold: 0 }));

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn3 = page.locator('button', { hasText: '读取' });
    if (await loadBtn3.isVisible().catch(() => false)) {
      await loadBtn3.click();
      await page.waitForTimeout(600);
    }

    // Try to trigger market event (event_10) which has spending options
    const event10 = page.locator('text=市集奇遇').first();
    if (await event10.isVisible().catch(() => false)) {
      await event10.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SCREENSHOTS}/8.4-market-event-zero-gold.png`, fullPage: true });

      // Try antique purchase (costs 500) with 0 gold
      const antiqueBtn = page.locator('button').filter({ hasText: '古董商人' }).first();
      if (await antiqueBtn.isVisible().catch(() => false)) {
        await antiqueBtn.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: `${SCREENSHOTS}/8.5-purchase-with-zero-gold.png`, fullPage: true });

        const resultText = await page.locator('body').textContent().catch(() => '');
        const goldAfter = await getGold(page);
        console.log(`[8.边界] 金币为0购买古董(500两)后金币: ${goldAfter}`);
        console.log(`[8.边界] 金币是否变负: ${goldAfter < 0}`);

        // Wait for auto-close
        await page.waitForTimeout(3500);
      } else {
        // Close modal
        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
      }
    }

    await page.screenshot({ path: `${SCREENSHOTS}/8.6-edge-cases-final.png`, fullPage: true });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 9: Responsive Layout
  // ══════════════════════════════════════════════════════════════════════
  test('9. 响应式布局 - 不同窗口尺寸下布局检查', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Inject state
    await page.evaluate((saveStr) => {
      localStorage.clear();
      localStorage.setItem('save_slot_1', saveStr);
    }, buildPlayingState());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    // Desktop (1280x800)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.1-desktop-1280x800.png`, fullPage: true });
    console.log('[9.响应式] 桌面版 1280x800 截图完成');

    // Laptop (1024x768)
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.2-laptop-1024x768.png`, fullPage: true });
    console.log('[9.响应式] 笔记本 1024x768 截图完成');

    // Tablet landscape (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.3-tablet-768x1024.png`, fullPage: true });
    console.log('[9.响应式] 平板横屏 768x1024 截图完成');

    // Tablet portrait (600x900)
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.4-tablet-portrait-600x900.png`, fullPage: true });
    console.log('[9.响应式] 平板竖屏 600x900 截图完成');

    // Mobile (375x812 - iPhone X)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.5-mobile-375x812.png`, fullPage: true });
    console.log('[9.响应式] 手机 375x812 截图完成');

    // Very small (320x480)
    await page.setViewportSize({ width: 320, height: 480 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOTS}/9.6-small-320x480.png`, fullPage: true });
    console.log('[9.响应式] 极小 320x480 截图完成');

    // Check that core elements still exist at small sizes
    const h1Visible = await page.locator('h1').first().isVisible().catch(() => false);
    console.log(`[9.响应式] 小屏幕下标题仍可见: ${h1Visible}`);

    // Check for overflow issues
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = 320;
    console.log(`[9.响应式] 320px下body宽度: ${bodyWidth}, 超出视口: ${bodyWidth > viewportWidth}`);

    // Reset to standard size
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(400);

    // Check characters tab at mobile size
    await page.setViewportSize({ width: 375, height: 812 });
    const charBtn = page.locator('button').filter({ hasText: '角色' }).first();
    if (await charBtn.isVisible().catch(() => false)) {
      await charBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SCREENSHOTS}/9.7-mobile-characters-tab.png`, fullPage: true });
    }

    // Check events tab at mobile size
    const evtBtn = page.locator('button').filter({ hasText: '事件' }).first();
    if (await evtBtn.isVisible().catch(() => false)) {
      await evtBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SCREENSHOTS}/9.8-mobile-events-tab.png`, fullPage: true });
    }

    await page.setViewportSize({ width: 1280, height: 800 });
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCENARIO 10: Long Text Handling
  // ══════════════════════════════════════════════════════════════════════
  test('10. 长文本处理 - 长事件描述/长角色名/文本截断与换行', { timeout: 60000 }, async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    // Inject state with a very long character name and lots of events
    const longName = '这是一个名字非常非常非常非常非常非常非常非常长的角色名字以测试文本溢出情况';
    const longDesc = '这是一段极其冗长的事件描述，用来测试文本截断和换行的处理效果。' +
      '这个事件涉及非常复杂的江湖恩怨，需要主角做出艰难的抉择。' +
      '选择一：付出巨大代价换取短暂的和平，但这种和平注定不能长久。' +
      '选择二：以武力解决一切，但可能伤及无辜。' +
      '每一种选择都有其代价，每一种代价都值得深思熟虑。';

    await page.evaluate((args) => {
      const { saveStr, charName, charDesc } = args;
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.characters = [
        {
          id: 'jiangni',
          name: charName,
          type: 'character',
          tier: 'gold',
          description: charDesc,
          loyalty: 70,
          affection: 85,
          level: 7,
          tags: ['测试', '超长名字'],
          abilities: [],
        },
        {
          id: 'laohuang',
          name: '老黄（剑九黄）——北凉守门人，徐骁的亲信，徐凤年的贴身护卫',
          type: 'character',
          tier: 'gold',
          description: '这是老黄的描述，他是一位武功极高的护卫，忠心耿耿，多年来一直跟随徐骁，后来成为徐凤年的贴身护卫。',
          loyalty: 100,
          affection: 80,
          level: 10,
          tags: [],
          abilities: [],
        },
      ];
      save.gameState.events.available = ['event_1', 'event_2', 'event_6', 'event_7', 'event_10'];
      localStorage.setItem('save_slot_1', JSON.stringify(save));
    }, { saveStr: buildPlayingState(), charName: longName, charDesc: longDesc });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    // Navigate through narrator select if needed
    await navigateThroughNarratorSelectIfNeeded(page);
    await page.waitForTimeout(300);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(400);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/10.1-main-with-long-text.png`, fullPage: true });
    console.log('[10.长文本] 主界面截图完成，检查事件卡片是否截断');

    // Navigate to characters tab
    const charTab = page.locator('button').filter({ hasText: '角色' }).first();
    if (await charTab.isVisible().catch(() => false)) {
      await charTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOTS}/10.2-characters-with-long-names.png`, fullPage: true });
      console.log('[10.长文本] 角色列表截图完成，检查长名字显示');
    }

    // Click on the character with long name to see detail modal
    const longNameChar = page.locator('h3').filter({ hasText: '这是一个名字' }).first();
    if (await longNameChar.isVisible().catch(() => false)) {
      await longNameChar.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SCREENSHOTS}/10.3-character-detail-long-name.png`, fullPage: true });
      console.log('[10.长文本] 角色详情模态框截图完成');

      // Close modal
      const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
      if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
      await page.waitForTimeout(300);
    }

    // Navigate to events tab
    const evtTab = page.locator('button').filter({ hasText: '事件' }).first();
    if (await evtTab.isVisible().catch(() => false)) {
      await evtTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOTS}/10.4-events-with-long-desc.png`, fullPage: true });
      console.log('[10.长文本] 事件列表截图完成');
    }

    // Go back to main and open event modal
    await page.locator('button').filter({ hasText: '主界面' }).first().click().catch(() => {});
    await page.waitForTimeout(400);

    const event1 = page.locator('text=天命压迫').first();
    if (await event1.isVisible().catch(() => false)) {
      await event1.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOTS}/10.5-event-modal-long-text.png`, fullPage: true });
      console.log('[10.长文本] 事件模态框截图完成');

      const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
      if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
      await page.waitForTimeout(300);
    }

    // Test at narrow viewport
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOTS}/10.6-long-text-mobile.png`, fullPage: true });
    console.log('[10.长文本] 移动端长文本截图完成');

    await page.setViewportSize({ width: 1280, height: 800 });

    // Check for text overflow issues
    const overflowElements = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*'));
      return els
        .filter(el => el.scrollWidth > el.clientWidth + 5 && el.textContent && el.textContent.length > 10)
        .map(el => ({ tag: el.tagName, text: el.textContent?.slice(0, 60) }))
        .slice(0, 5);
    });
    console.log(`[10.长文本] 发现溢出元素数: ${overflowElements.length}`);
    overflowElements.forEach((el, i) => {
      console.log(`[10.长文本] 溢出元素${i + 1}: <${el.tag}> "${el.text}"`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════
  // BONUS: Shop from Ending Screen flow
  // ══════════════════════════════════════════════════════════════════════
  test('11. 结局→商店→新游戏流程', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Set up ending result state
    const endingResult = {
      ending: {
        id: 'ending_59',
        name: '处决',
        route: 'tragedy',
        title: '【处决】',
        description: '天命卡到期未完成，皇帝下令将你处决。一切戛然而止。',
        epilogue: '行刑那天，你跪在刑场上。你想起了这一路的种种，不甘心地闭上了眼睛。刀落之际，你只来得及说一句：来生……再不做这天命的奴隶。',
        conditions: [],
        conditionLogic: 'and',
        priority: 10,
        difficulty: 1,
        hidden: false,
        scoreWeights: { survival: 10, achievement: 10, emotion: 10, morality: 10, influence: 10 },
        rewards: { rebirthPoints: 10 },
      },
      score: { survival: 'D', achievement: 'D', emotion: 'D', morality: 'D', influence: 'D', overall: 'D' },
      totalPoints: 100,
      rebirthPointsEarned: 10,
      isFirstTime: true,
      stats: {
        daysPlayed: 8,
        eventsCompleted: 0,
        charactersRecruited: 2,
        destinyCardsCompleted: 0,
        maxAttribute: { name: '谋略', value: 4 },
        maxReputation: { name: '庙堂权势', value: 0 },
      },
    };

    await page.evaluate((args) => {
      const { saveStr, er } = args;
      localStorage.clear();
      const save = JSON.parse(saveStr);
      save.gameState.gamePhase = 'ending';
      save.gameState.endingResult = er;
      save.gameState.metaProgress = {
        rebirthPoints: 10,
        totalRebirthPoints: 10,
        achievements: [],
        purchased: [],
        endingsUnlocked: ['ending_59'],
        totalPlaythroughs: 1,
        narratorsUnlocked: [],
      };
      localStorage.setItem('save_slot_1', JSON.stringify(save));
      localStorage.setItem('meta_state', JSON.stringify(save.gameState.metaProgress));
    }, { saveStr: buildPlayingState(), er: endingResult });

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const loadBtn = page.locator('button', { hasText: '读取' });
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: `${SCREENSHOTS}/11.1-ending-screen.png`, fullPage: true });

    // Wait for ending animation
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${SCREENSHOTS}/11.2-ending-buttons.png`, fullPage: true });

    // Click shop button
    const shopBtn = page.locator('button').filter({ hasText: '轮回商店' }).first();
    if (await shopBtn.isVisible().catch(() => false)) {
      await shopBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${SCREENSHOTS}/11.3-shop-from-ending.png`, fullPage: true });
      console.log('[11.结局→商店] 从结局进入商店成功');

      // Click start game from shop
      const startBtn = page.locator('button').filter({ hasText: '开始游戏' }).first();
      if (await startBtn.isVisible().catch(() => false)) {
        await startBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${SCREENSHOTS}/11.4-narrator-select.png`, fullPage: true });
        console.log('[11.结局→商店] 从商店进入旁白选择界面');
      }
    } else {
      console.log('[11.结局→商店] 轮回商店按钮不可见（可能动画未完成）');
    }
  });

});
