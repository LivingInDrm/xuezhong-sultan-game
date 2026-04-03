import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots', 'explore-a');
const BASE_URL = 'http://localhost:5177';

// Helper: take a named screenshot
async function screenshot(page: Page, name: string) {
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}.png`), fullPage: true });
}

// Helper: get current day number
async function getCurrentDay(page: Page): Promise<number> {
  const dayEl = page.locator('span.text-2xl.font-bold.text-gold').first();
  const text = await dayEl.textContent({ timeout: 5000 });
  return parseInt(text || '1', 10);
}

// Helper: get current gold
async function getCurrentGold(page: Page): Promise<number> {
  const goldEl = page.locator('span.text-xl.font-bold.text-gold').first();
  const text = await goldEl.textContent({ timeout: 5000 });
  return parseInt(text || '0', 10);
}

// Helper: click "下一天" and wait
async function advanceDay(page: Page) {
  await page.locator('button', { hasText: '下一天' }).click();
  await page.waitForTimeout(300);
}

// Helper: advance multiple days
async function advanceDays(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    await advanceDay(page);
  }
}

// =============================================================================
// Exploration Tests
// =============================================================================

test.describe('路径A：主线剧情 + 天命卡系统探索测试', () => {
  test.setTimeout(300_000); // 5 minutes max for long exploration

  test.describe('A1: 游戏启动与主界面检查', () => {
    test('A1.1 主界面所有元素正常渲染', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 游戏标题
      const title = page.locator('h1').first();
      await expect(title).toBeVisible();
      await expect(title).toContainText('雪中悍刀行');
      await screenshot(page, '01-main-screen');

      // 顶部状态栏：天数
      await expect(page.locator('text=第')).toBeVisible();
      const day = await getCurrentDay(page);
      expect(day).toBe(1);

      // 顶部状态栏：银两
      await expect(page.locator('text=银两')).toBeVisible();
      const gold = await getCurrentGold(page);
      expect(gold).toBe(500);

      // 下一天按钮
      await expect(page.locator('button', { hasText: '下一天' })).toBeVisible();

      // 导航按钮
      await expect(page.locator('button', { hasText: '主界面' })).toBeVisible();
      await expect(page.locator('button', { hasText: '角色' })).toBeVisible();
      await expect(page.locator('button', { hasText: '事件' })).toBeVisible();

      // 存档按钮
      await expect(page.locator('button', { hasText: '保存' })).toBeVisible();
      await expect(page.locator('button', { hasText: '读取' })).toBeVisible();

      // 属性面板
      await expect(page.locator('text=徐凤年')).toBeVisible();
      await expect(page.locator('text=武功')).toBeVisible();
      await expect(page.locator('text=谋略')).toBeVisible();
      await expect(page.locator('text=仁德')).toBeVisible();

      // 声望面板
      await expect(page.locator('text=庙堂权势')).toBeVisible();
      await expect(page.locator('text=江湖声望')).toBeVisible();
      await expect(page.locator('text=侠名')).toBeVisible();
      await expect(page.locator('text=民间善名')).toBeVisible();
      await expect(page.locator('text=军中威望')).toBeVisible();
      await expect(page.locator('text=凶名')).toBeVisible();

      // 天命卡区域
      await expect(page.getByRole('heading', { name: '天命卡' })).toBeVisible();

      // 事件区域
      await expect(page.getByRole('heading', { name: '进行中的事件' })).toBeVisible();
      await expect(page.getByRole('heading', { name: '可触发的事件' })).toBeVisible();
    });

    test('A1.2 属性面板初始值正确', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 检查属性值显示 - 武功 3/15, 谋略 4/15, 仁德 3/15
      await expect(page.locator('text=3/15').first()).toBeVisible();
      await expect(page.locator('text=4/15')).toBeVisible();
      await screenshot(page, '02-attributes-panel');
    });

    test('A1.3 初始可触发事件列表', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 初始事件: event_1, event_2, event_6, event_7, event_10
      const events = [
        '天命压迫',
        '听潮湖畔',
        '富贵令：王府盛宴',
        '江湖令：结拜兄弟',
        '市集奇遇',
      ];

      for (const eventName of events) {
        const eventEl = page.locator(`text=${eventName}`).first();
        const visible = await eventEl.isVisible().catch(() => false);
        if (visible) {
          console.log(`  [OK] 事件可见: ${eventName}`);
        } else {
          console.log(`  [MISSING] 事件不可见: ${eventName}`);
        }
      }

      await screenshot(page, '03-initial-events');
    });
  });

  test.describe('A2: 天命卡系统', () => {
    test('A2.1 初始天命卡显示与 7 天倒计时', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 检查天命卡是否自动生成
      const destinyCardSection = page.locator('text=天命卡').first();
      await expect(destinyCardSection).toBeVisible();

      // 检查天命卡类型文字（江湖令/富贵令/武功令/血刃令）
      const cardTypeLabels = ['江湖令', '富贵令', '武功令', '血刃令'];
      let foundCardType = false;
      for (const label of cardTypeLabels) {
        if (await page.locator(`text=${label}`).first().isVisible().catch(() => false)) {
          foundCardType = true;
          console.log(`  [OK] 初始天命卡类型: ${label}`);
          break;
        }
      }

      // 检查 "天后到期" 文字
      const expiryText = page.locator('text=天后到期').first();
      const hasExpiryText = await expiryText.isVisible().catch(() => false);
      console.log(`  天后到期文字可见: ${hasExpiryText}`);

      // 检查倒计时数字 (初始应为 7)
      const countdownEl = page.locator('.text-4xl.font-bold').first();
      if (await countdownEl.isVisible().catch(() => false)) {
        const countdownText = await countdownEl.textContent();
        console.log(`  天命卡初始倒计时: ${countdownText}`);
      }

      // 检查 "要求" 部分
      const requirementLabel = page.locator('text=要求').first();
      const hasRequirement = await requirementLabel.isVisible().catch(() => false);
      console.log(`  天命卡要求区域可见: ${hasRequirement}`);

      await screenshot(page, '04-destiny-card-initial');
    });

    test('A2.2 天命卡倒计时每天减少', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 获取初始倒计时
      const countdownEl = page.locator('.text-4xl.font-bold').first();
      let initialCountdown = 7;
      if (await countdownEl.isVisible().catch(() => false)) {
        const text = await countdownEl.textContent();
        initialCountdown = parseInt(text || '7', 10);
        console.log(`  初始倒计时: ${initialCountdown}`);
      }

      // 推进一天
      await advanceDay(page);
      await page.waitForTimeout(500);

      // 检查倒计时减少
      if (await countdownEl.isVisible().catch(() => false)) {
        const text = await countdownEl.textContent();
        const newCountdown = parseInt(text || '0', 10);
        console.log(`  推进1天后倒计时: ${newCountdown}`);
        expect(newCountdown).toBe(initialCountdown - 1);
      }

      await screenshot(page, '05-destiny-countdown-after-1-day');

      // 推进更多天，观察倒计时
      for (let i = 0; i < 3; i++) {
        await advanceDay(page);
        await page.waitForTimeout(200);
      }
      await screenshot(page, '06-destiny-countdown-after-4-days');

      // 检查紧急状态 (<=2 天时应该变色)
      if (await countdownEl.isVisible().catch(() => false)) {
        const text = await countdownEl.textContent();
        const remaining = parseInt(text || '0', 10);
        console.log(`  推进4天后倒计时: ${remaining}`);

        if (remaining <= 2) {
          // 检查是否有 text-gold 或 text-vermillion 的紧急样式
          const classes = await countdownEl.getAttribute('class');
          const isUrgent = classes?.includes('text-vermillion') || classes?.includes('text-gold');
          console.log(`  紧急状态样式: ${isUrgent} (classes: ${classes})`);
        }
      }
    });

    test('A2.3 天命卡到期失败 — Game Over 处理', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 获取初始倒计时
      const countdownEl = page.locator('.text-4xl.font-bold').first();
      let countdown = 7;
      if (await countdownEl.isVisible().catch(() => false)) {
        const text = await countdownEl.textContent();
        countdown = parseInt(text || '7', 10);
      }

      console.log(`  开始推进天数，初始倒计时: ${countdown}`);

      // 推进天数直到天命卡到期
      for (let i = 0; i < countdown + 1; i++) {
        await advanceDay(page);
        await page.waitForTimeout(200);

        if (await countdownEl.isVisible().catch(() => false)) {
          const text = await countdownEl.textContent();
          const remaining = parseInt(text || '0', 10);
          console.log(`  第${i + 2}天，倒计时: ${remaining}`);
        }
      }

      await screenshot(page, '07-destiny-card-expired');

      // 检查是否触发了 Game Over
      const gameOverText = page.locator('text=Game Over').or(page.locator('text=游戏结束'));
      const hasGameOver = await gameOverText.first().isVisible({ timeout: 3000 }).catch(() => false);
      console.log(`  Game Over 界面出现: ${hasGameOver}`);

      // 检查控制台日志
      const consoleLogs: string[] = [];
      page.on('console', msg => {
        if (msg.text().includes('Game Over')) {
          consoleLogs.push(msg.text());
        }
      });

      // 再推进一天触发检查
      await advanceDay(page);
      await page.waitForTimeout(500);

      console.log(`  控制台中的Game Over日志: ${consoleLogs.length > 0 ? consoleLogs.join('; ') : '无'}`);

      // 检查页面是否仍可操作（如果没有 Game Over 界面，这是一个 bug）
      const nextDayBtn = page.locator('button', { hasText: '下一天' });
      const stillClickable = await nextDayBtn.isVisible().catch(() => false);
      console.log(`  天命卡到期后"下一天"按钮仍可点击: ${stillClickable} (应该不可以)`);

      await screenshot(page, '08-after-destiny-expired');
    });

    test('A2.4 每 7 天生成新天命卡', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 记录初始天命卡数量
      const cardTypeLabels = ['江湖令', '富贵令', '武功令', '血刃令'];
      const countCards = async () => {
        let count = 0;
        for (const label of cardTypeLabels) {
          count += await page.locator(`text=${label}`).count();
        }
        return count;
      };

      const initialCards = await countCards();
      console.log(`  初始天命卡数量: ${initialCards}`);

      // 推进6天（到第7天时应该生成新卡）
      // 注意: handleNextDay 中条件是 (day + 1) % 7 === 0，即 day=6 时触发
      for (let d = 1; d <= 6; d++) {
        await advanceDay(page);
        await page.waitForTimeout(200);
      }

      const day = await getCurrentDay(page);
      console.log(`  当前天数: ${day}`);

      const cardsAfter6 = await countCards();
      console.log(`  推进到第${day}天后天命卡数量: ${cardsAfter6}`);

      await screenshot(page, '09-after-6-days-destiny-cards');

      // 再推进到第7天
      await advanceDay(page);
      await page.waitForTimeout(500);

      const cardsAfter7 = await countCards();
      const day7 = await getCurrentDay(page);
      console.log(`  推进到第${day7}天后天命卡数量: ${cardsAfter7}`);

      await screenshot(page, '10-day7-new-destiny-card');
    });
  });

  test.describe('A3: 事件系统与主线剧情', () => {
    test('A3.1 触发 "天命压迫" 主线事件', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 查找并点击天命压迫事件
      const eventCard = page.locator('text=天命压迫').first();
      await expect(eventCard).toBeVisible();
      await eventCard.click();
      await page.waitForTimeout(1000);

      await screenshot(page, '11-event-tianming-oppression');

      // 检查事件模态框
      const modal = page.locator('.fixed.inset-0');
      await expect(modal).toBeVisible();

      // 检查事件名称在模态框中
      await expect(page.locator('h2', { hasText: '天命压迫' })).toBeVisible();

      // 检查事件描述
      await expect(page.locator('text=离阳皇帝的密使').first()).toBeVisible();

      // 检查选择按钮
      await expect(page.locator('text=接受天命卡（继续游戏）')).toBeVisible();
      await expect(page.locator('text=拒绝天命（勇气可嘉结局）')).toBeVisible();

      // 选择接受天命
      await page.locator('text=接受天命卡（继续游戏）').click();
      await page.waitForTimeout(3500);

      await screenshot(page, '12-event-tianming-accepted');
    });

    test('A3.2 触发 "天命压迫" 拒绝选项 — 勇气可嘉结局', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const eventCard = page.locator('text=天命压迫').first();
      if (await eventCard.isVisible().catch(() => false)) {
        await eventCard.click();
        await page.waitForTimeout(1000);

        // 选择拒绝
        const refuseBtn = page.locator('text=拒绝天命（勇气可嘉结局）');
        if (await refuseBtn.isVisible().catch(() => false)) {
          await refuseBtn.click();
          await page.waitForTimeout(3500);

          // 检查是否显示结局信息
          const resultText = page.locator('text=Game Over').or(page.locator('text=勇气可嘉'));
          const hasResult = await resultText.first().isVisible({ timeout: 5000 }).catch(() => false);
          console.log(`  拒绝天命后结局显示: ${hasResult}`);

          await screenshot(page, '13-event-tianming-refused');
        }
      }
    });

    test('A3.3 触发 "市集奇遇" 随机事件（多选择分支）', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const eventCard = page.locator('text=市集奇遇').first();
      if (await eventCard.isVisible().catch(() => false)) {
        await eventCard.click();
        await page.waitForTimeout(1000);

        await screenshot(page, '14-event-market-encounter');

        // 检查 4 个选择
        const choices = [
          '古董商人',
          '江湖乞丐',
          '书摊',
          '离开市集',
        ];

        for (const choice of choices) {
          const choiceEl = page.locator(`text=${choice}`).first();
          const visible = await choiceEl.isVisible().catch(() => false);
          console.log(`  选择"${choice}"可见: ${visible}`);
        }

        // 选择书摊：花费100两，武功+1
        const bookChoice = page.locator('text=书摊').first();
        if (await bookChoice.isVisible().catch(() => false)) {
          await bookChoice.click();
          await page.waitForTimeout(3500);
          await screenshot(page, '15-event-market-book-result');
        }
      }
    });

    test('A3.4 触发 "听潮湖畔" 事件（有属性要求）', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const eventCard = page.locator('text=听潮湖畔').first();
      if (await eventCard.isVisible().catch(() => false)) {
        await eventCard.click();
        await page.waitForTimeout(1000);

        await screenshot(page, '16-event-tinchao-lake');

        // 检查选择按钮和属性要求
        const virtueChoice = page.locator('text=仁德选项').first();
        const martialChoice = page.locator('text=武功选项').first();
        const strategyChoice = page.locator('text=谋略选项').first();

        console.log(`  仁德选项可见: ${await virtueChoice.isVisible().catch(() => false)}`);
        console.log(`  武功选项可见: ${await martialChoice.isVisible().catch(() => false)}`);
        console.log(`  谋略选项可见: ${await strategyChoice.isVisible().catch(() => false)}`);

        // 检查哪些选项因属性不足而被禁用
        const buttons = page.locator('button.w-full');
        const buttonCount = await buttons.count();
        for (let i = 0; i < buttonCount; i++) {
          const btn = buttons.nth(i);
          const disabled = await btn.isDisabled();
          const text = await btn.textContent();
          console.log(`  按钮 "${text?.substring(0, 20)}..." 禁用: ${disabled}`);
        }

        // 尝试点击仁德选项（需要 virtue >= 5，初始 3，可能不够）
        if (await virtueChoice.isVisible().catch(() => false)) {
          const parentBtn = page.locator('button', { hasText: '仁德选项' }).first();
          const isDisabled = await parentBtn.isDisabled().catch(() => true);
          console.log(`  仁德选项按钮禁用: ${isDisabled}`);

          if (!isDisabled) {
            await parentBtn.click();
            await page.waitForTimeout(2000);
            await screenshot(page, '17-event-tinchao-virtue-choice');
          }
        }

        // 关闭模态框
        const closeBtn = page.locator('button', { hasText: '×' }).first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click();
        }
      }
    });

    test('A3.5 事件带骰子判定的完整流程', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 先触发市集奇遇中带骰子的事件 (或其他事件)
      // event_12 "比武招亲" 在事件列表里但不在 available 中
      // 让我们在事件界面寻找有骰子判定的事件
      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(800);

      await screenshot(page, '18-events-list');

      // 找到有骰子判定的事件
      const eventsWithDice = ['比武招亲', '剑冢试炼', '剿灭山贼', '江湖大会'];
      for (const eventName of eventsWithDice) {
        const eventEl = page.locator(`text=${eventName}`).first();
        if (await eventEl.isVisible().catch(() => false)) {
          console.log(`  [FOUND] 事件: ${eventName}`);
          await eventEl.click();
          await page.waitForTimeout(1000);

          await screenshot(page, `19-event-${eventName}-modal`);

          // 检查骰子判定提示
          const diceText = page.locator('text=骰子判定').first();
          const hasDiceHint = await diceText.isVisible().catch(() => false);
          console.log(`  骰子判定提示: ${hasDiceHint}`);

          // 关闭模态框
          const closeBtn = page.locator('button', { hasText: '×' }).first();
          if (await closeBtn.isVisible().catch(() => false)) {
            await closeBtn.click();
            await page.waitForTimeout(500);
          }
          break;
        }
      }
    });
  });

  test.describe('A4: 日期推进与长期游戏', () => {
    test('A4.1 连续推进 30 天观察游戏状态变化', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const statLog: { day: number; gold: number; destinyCardCount: number }[] = [];

      for (let i = 0; i < 30; i++) {
        await advanceDay(page);
        await page.waitForTimeout(100);

        const day = await getCurrentDay(page);
        const gold = await getCurrentGold(page);

        // Count destiny cards
        const cardTypeLabels = ['江湖令', '富贵令', '武功令', '血刃令'];
        let cardCount = 0;
        for (const label of cardTypeLabels) {
          cardCount += await page.locator(`text=${label}`).count();
        }

        statLog.push({ day, gold, destinyCardCount: cardCount });

        if (day % 7 === 0 || day === 30) {
          console.log(`  第${day}天 | 银两:${gold} | 天命卡:${cardCount}`);
        }
      }

      await screenshot(page, '20-after-30-days');

      // 验证天数确实在增加
      expect(statLog[statLog.length - 1].day).toBeGreaterThanOrEqual(30);

      // 检查天命卡数量是否随时间增加
      const maxCards = Math.max(...statLog.map(s => s.destinyCardCount));
      console.log(`  30天内最大天命卡数量: ${maxCards}`);
    });

    test('A4.2 推进至北莽入侵事件 (day 30+)', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 快速推进到第30天
      for (let i = 0; i < 30; i++) {
        await advanceDay(page);
        await page.waitForTimeout(50);
      }

      const day = await getCurrentDay(page);
      console.log(`  当前天数: ${day}`);

      // 检查北莽入侵事件是否出现在可触发列表中
      const beimangEvent = page.locator('text=北莽入侵').first();
      const visible = await beimangEvent.isVisible({ timeout: 3000 }).catch(() => false);
      console.log(`  "北莽入侵"事件可见: ${visible}`);

      // 也检查事件列表页面
      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(800);

      const beimangInList = page.locator('text=北莽入侵').first();
      const inList = await beimangInList.isVisible().catch(() => false);
      console.log(`  事件列表中"北莽入侵"可见: ${inList}`);

      await screenshot(page, '21-day30-beimang-invasion');
    });

    test('A4.3 推进至杀母真相事件 (day 50+)', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 快速推进到第50天
      for (let i = 0; i < 50; i++) {
        await advanceDay(page);
        await page.waitForTimeout(50);
      }

      const day = await getCurrentDay(page);
      console.log(`  当前天数: ${day}`);

      // 检查杀母仇人复仇事件
      await page.locator('button', { hasText: '主界面' }).click();
      await page.waitForTimeout(500);

      const revengeEvent = page.locator('text=杀母仇人复仇').first();
      const visible = await revengeEvent.isVisible({ timeout: 3000 }).catch(() => false);
      console.log(`  "杀母仇人复仇"事件可见: ${visible}`);

      await screenshot(page, '22-day50-revenge-event');
    });

    test('A4.4 推进至游戏后期 (day 90+) 检查高级事件', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 快速推进到第90天
      for (let i = 0; i < 90; i++) {
        await advanceDay(page);
        await page.waitForTimeout(30);
      }

      const day = await getCurrentDay(page);
      console.log(`  当前天数: ${day}`);

      await screenshot(page, '23-day90-late-game');

      // 检查后期主线事件
      const lateEvents = ['天下第一战', '老黄之死', '皇帝召见'];
      for (const eventName of lateEvents) {
        const eventEl = page.locator(`text=${eventName}`).first();
        const visible = await eventEl.isVisible().catch(() => false);
        console.log(`  "${eventName}"事件可见: ${visible}`);
      }

      // 检查天命卡累积情况
      const allCards = page.locator('.text-4xl.font-bold');
      const cardCount = await allCards.count();
      console.log(`  当前天命卡倒计时元素数量: ${cardCount}`);

      await screenshot(page, '24-day90-events-check');
    });
  });

  test.describe('A5: 存档与读档系统', () => {
    test('A5.1 保存并读取游戏存档', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 记录初始状态
      const initialDay = await getCurrentDay(page);
      const initialGold = await getCurrentGold(page);
      console.log(`  初始状态 - 天数:${initialDay}, 银两:${initialGold}`);

      // 推进3天
      await advanceDays(page, 3);
      const dayBefore = await getCurrentDay(page);
      const goldBefore = await getCurrentGold(page);
      console.log(`  推进3天后 - 天数:${dayBefore}, 银两:${goldBefore}`);

      // 保存游戏
      await page.locator('button', { hasText: '保存' }).click();
      await page.waitForTimeout(500);

      // 验证 localStorage 中有存档
      const hasSave = await page.evaluate(() => {
        return localStorage.getItem('save_slot_1') !== null;
      });
      console.log(`  localStorage 存档存在: ${hasSave}`);
      expect(hasSave).toBeTruthy();

      // 验证存档数据结构
      const saveData = await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        if (data) {
          const parsed = JSON.parse(data);
          return {
            version: parsed.version,
            hasGameState: !!parsed.gameState,
            day: parsed.gameState?.day,
            gold: parsed.gameState?.gold,
          };
        }
        return null;
      });
      console.log(`  存档数据: ${JSON.stringify(saveData)}`);

      await screenshot(page, '25-after-save');

      // 再推进5天改变状态
      await advanceDays(page, 5);
      const dayAfterMore = await getCurrentDay(page);
      console.log(`  再推进5天后 - 天数:${dayAfterMore}`);

      // 读取存档
      await page.locator('button', { hasText: '读取' }).click();
      await page.waitForTimeout(1000);

      const dayAfterLoad = await getCurrentDay(page);
      const goldAfterLoad = await getCurrentGold(page);
      console.log(`  读档后 - 天数:${dayAfterLoad}, 银两:${goldAfterLoad}`);

      // 验证状态恢复
      expect(dayAfterLoad).toBe(dayBefore);

      await screenshot(page, '26-after-load');
    });

    test('A5.2 读取不存在的存档', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 清除存档
      await page.evaluate(() => {
        localStorage.removeItem('save_slot_1');
      });

      const initialDay = await getCurrentDay(page);

      // 尝试读取
      await page.locator('button', { hasText: '读取' }).click();
      await page.waitForTimeout(1000);

      // 游戏不应该崩溃
      const dayAfter = await getCurrentDay(page);
      const titleVisible = await page.locator('h1').first().isVisible();
      console.log(`  读取空存档后天数: ${dayAfter}, 页面正常: ${titleVisible}`);
      expect(titleVisible).toBeTruthy();

      await screenshot(page, '27-load-empty-save');
    });

    test('A5.3 多次保存覆盖存档', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 第一次保存
      await page.locator('button', { hasText: '保存' }).click();
      await page.waitForTimeout(300);

      const save1 = await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        return data ? JSON.parse(data).gameState.day : null;
      });

      // 推进5天
      await advanceDays(page, 5);

      // 第二次保存
      await page.locator('button', { hasText: '保存' }).click();
      await page.waitForTimeout(300);

      const save2 = await page.evaluate(() => {
        const data = localStorage.getItem('save_slot_1');
        return data ? JSON.parse(data).gameState.day : null;
      });

      console.log(`  第一次存档天数: ${save1}, 第二次存档天数: ${save2}`);
      expect(save2).toBe(save1 + 5);

      await screenshot(page, '28-save-overwrite');
    });
  });

  test.describe('A6: 边界情况与压力测试', () => {
    test('A6.1 快速连续点击"下一天"', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const initialDay = await getCurrentDay(page);

      // 快速连续点击20次，不等待
      const btn = page.locator('button', { hasText: '下一天' });
      const promises = [];
      for (let i = 0; i < 20; i++) {
        promises.push(btn.click());
      }
      await Promise.all(promises);
      await page.waitForTimeout(1000);

      const finalDay = await getCurrentDay(page);
      console.log(`  快速点击20次后天数: ${finalDay} (预期约 ${initialDay + 20})`);

      // 检查页面是否正常
      const titleVisible = await page.locator('h1').first().isVisible();
      expect(titleVisible).toBeTruthy();

      await screenshot(page, '29-rapid-click-next-day');
    });

    test('A6.2 反复切换页面tab', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      for (let i = 0; i < 10; i++) {
        await page.locator('button', { hasText: '角色' }).click();
        await page.waitForTimeout(100);
        await page.locator('button', { hasText: '事件' }).click();
        await page.waitForTimeout(100);
        await page.locator('button', { hasText: '主界面' }).click();
        await page.waitForTimeout(100);
      }

      // 页面应该仍然正常
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.getByRole('heading', { name: '天命卡' })).toBeVisible();

      await screenshot(page, '30-rapid-tab-switch');
    });

    test('A6.3 事件模态框反复打开关闭', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      const eventCard = page.locator('text=市集奇遇').first();
      if (await eventCard.isVisible().catch(() => false)) {
        for (let i = 0; i < 5; i++) {
          await eventCard.click();
          await page.waitForTimeout(300);

          // 点击背景关闭
          const modal = page.locator('.fixed.inset-0').first();
          if (await modal.isVisible().catch(() => false)) {
            // 点击关闭按钮
            const closeBtn = page.locator('button', { hasText: '×' }).first();
            if (await closeBtn.isVisible().catch(() => false)) {
              await closeBtn.click();
              await page.waitForTimeout(300);
            }
          }
        }

        // 页面正常
        await expect(page.locator('h1').first()).toBeVisible();
        await screenshot(page, '31-modal-open-close-stress');
      }
    });

    test('A6.4 背景点击关闭事件模态框', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 打开事件模态框
      const eventCard = page.locator('text=天命压迫').first();
      if (await eventCard.isVisible().catch(() => false)) {
        await eventCard.click();
        await page.waitForTimeout(800);

        // 确认模态框可见
        const modal = page.locator('.fixed.inset-0');
        const isOpen = await modal.isVisible().catch(() => false);
        console.log(`  模态框打开: ${isOpen}`);

        if (isOpen) {
          // 点击模态框背景区域来关闭
          await page.mouse.click(10, 10);
          await page.waitForTimeout(500);

          // 检查模态框是否关闭
          // 由于事件可能被 startEvent 加到 active 列表，检查选择按钮是否消失
          const choicesVisible = await page.locator('text=选择你的行动').isVisible().catch(() => false);
          console.log(`  背景点击后选择界面: ${choicesVisible}`);

          await screenshot(page, '32-modal-bg-click-close');
        }
      }
    });

    test('A6.5 反复保存读取不崩溃', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      for (let i = 0; i < 10; i++) {
        await page.locator('button', { hasText: '保存' }).click();
        await page.waitForTimeout(100);
        await advanceDay(page);
        await page.locator('button', { hasText: '读取' }).click();
        await page.waitForTimeout(200);
      }

      // 页面正常
      await expect(page.locator('h1').first()).toBeVisible();
      await screenshot(page, '33-save-load-stress');
    });
  });

  test.describe('A7: 角色系统交互', () => {
    test('A7.1 查看角色列表和详情', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 切换到角色页面
      await page.locator('button', { hasText: '角色' }).click();
      await page.waitForTimeout(800);

      // 检查初始角色（姜泥和老黄）
      const jiangni = page.locator('text=姜泥').first();
      const laohuang = page.locator('text=老黄').first();
      const jiangniVisible = await jiangni.isVisible().catch(() => false);
      const laohuangVisible = await laohuang.isVisible().catch(() => false);
      console.log(`  姜泥可见: ${jiangniVisible}, 老黄可见: ${laohuangVisible}`);

      await screenshot(page, '34-characters-list');

      // 点击查看角色详情
      if (laohuangVisible) {
        await laohuang.click();
        await page.waitForTimeout(800);

        // 检查详情面板
        await expect(page.locator('text=简介').first()).toBeVisible();
        await expect(page.locator('text=属性').first()).toBeVisible();
        await expect(page.locator('text=特殊能力').first()).toBeVisible();

        await screenshot(page, '35-character-detail-laohuang');

        // 关闭详情
        const closeBtn = page.locator('button', { hasText: '×' }).first();
        await closeBtn.click();
        await page.waitForTimeout(500);
      }

      // 查看姜泥详情
      if (jiangniVisible) {
        await jiangni.click();
        await page.waitForTimeout(800);

        await screenshot(page, '36-character-detail-jiangni');

        // 关闭
        const closeBtn = page.locator('button', { hasText: '×' }).first();
        await closeBtn.click();
      }
    });

    test('A7.2 角色数量显示', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      await page.locator('button', { hasText: '角色' }).click();
      await page.waitForTimeout(800);

      // 检查角色数量标题 "角色 (2)"
      const characterTitle = page.locator('text=/角色.*\\(\\d+\\)/').first();
      const visible = await characterTitle.isVisible().catch(() => false);
      if (visible) {
        const titleText = await characterTitle.textContent();
        console.log(`  角色标题: ${titleText}`);
      }

      await screenshot(page, '37-character-count');
    });
  });

  test.describe('A8: 事件列表页面', () => {
    test('A8.1 查看所有事件列表', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(800);

      // 检查 "所有事件" 标题
      await expect(page.locator('text=所有事件')).toBeVisible();

      // 统计事件数量
      const eventCards = page.locator('.paper-card').filter({ has: page.locator('h3') });
      const eventCount = await eventCards.count();
      console.log(`  事件列表中事件总数: ${eventCount}`);

      // 检查事件类型标签
      const typeLabels = ['主线', '支线', '天命', '随机'];
      for (const label of typeLabels) {
        const count = await page.locator(`text=${label}`).count();
        console.log(`  "${label}"类型事件数量: ${count}`);
      }

      await screenshot(page, '38-all-events-list');
    });

    test('A8.2 从事件列表打开事件详情', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(800);

      // 点击第一个事件
      const firstEvent = page.locator('.paper-card h3').first();
      if (await firstEvent.isVisible().catch(() => false)) {
        const eventName = await firstEvent.textContent();
        console.log(`  点击事件: ${eventName}`);

        await firstEvent.click();
        await page.waitForTimeout(1000);

        // 检查模态框
        const modalVisible = await page.locator('.fixed.inset-0').isVisible().catch(() => false);
        console.log(`  模态框打开: ${modalVisible}`);

        await screenshot(page, '39-event-detail-from-list');

        // 关闭
        const closeBtn = page.locator('button', { hasText: '×' }).first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click();
        }
      }
    });
  });

  test.describe('A9: 综合探索 — 完整游戏流程', () => {
    test('A9.1 完整游戏回合模拟 (触发事件 + 推进天数)', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      console.log('=== 开始完整游戏流程模拟 ===');

      // Day 1: 触发天命压迫，接受
      console.log('\n--- Day 1: 触发天命压迫 ---');
      const tianmingEvent = page.locator('text=天命压迫').first();
      if (await tianmingEvent.isVisible().catch(() => false)) {
        await tianmingEvent.click();
        await page.waitForTimeout(800);

        const acceptBtn = page.locator('text=接受天命卡（继续游戏）');
        if (await acceptBtn.isVisible().catch(() => false)) {
          await acceptBtn.click();
          await page.waitForTimeout(3500);
          console.log('  天命压迫已接受');
        }
      }
      await screenshot(page, '40-full-game-day1');

      // Day 2-3: 触发市集奇遇
      console.log('\n--- Day 2: 触发市集奇遇 ---');
      await advanceDay(page);

      const marketEvent = page.locator('text=市集奇遇').first();
      if (await marketEvent.isVisible().catch(() => false)) {
        await marketEvent.click();
        await page.waitForTimeout(800);

        // 选择书摊
        const bookBtn = page.locator('text=书摊').first();
        if (await bookBtn.isVisible().catch(() => false)) {
          await bookBtn.click();
          await page.waitForTimeout(3500);
          console.log('  市集奇遇完成（买书）');
        }
      }

      // 推进到第7天，检查新天命卡
      console.log('\n--- 推进到第7天 ---');
      const currentDay = await getCurrentDay(page);
      const daysToAdvance = 7 - currentDay;
      if (daysToAdvance > 0) {
        await advanceDays(page, daysToAdvance);
      }

      const day7 = await getCurrentDay(page);
      const gold7 = await getCurrentGold(page);
      console.log(`  第${day7}天, 银两: ${gold7}`);
      await screenshot(page, '41-full-game-day7');

      // 推进到第14天
      console.log('\n--- 推进到第14天 ---');
      await advanceDays(page, 7);

      const day14 = await getCurrentDay(page);
      console.log(`  第${day14}天`);
      await screenshot(page, '42-full-game-day14');

      // 推进到第30天检查北莽入侵
      console.log('\n--- 推进到第30天 ---');
      const currentDay2 = await getCurrentDay(page);
      await advanceDays(page, 30 - currentDay2);

      const beimangVisible = await page.locator('text=北莽入侵').first().isVisible().catch(() => false);
      console.log(`  北莽入侵事件可见: ${beimangVisible}`);
      await screenshot(page, '43-full-game-day30');

      // 继续推进到第50天检查杀母真相
      console.log('\n--- 推进到第50天 ---');
      const currentDay3 = await getCurrentDay(page);
      await advanceDays(page, 50 - currentDay3);

      const revengeVisible = await page.locator('text=杀母仇人复仇').first().isVisible().catch(() => false);
      console.log(`  杀母仇人复仇事件可见: ${revengeVisible}`);
      await screenshot(page, '44-full-game-day50');

      // 最终状态
      const finalDay = await getCurrentDay(page);
      const finalGold = await getCurrentGold(page);
      console.log(`\n=== 最终状态: 第${finalDay}天, 银两${finalGold} ===`);
      await screenshot(page, '45-full-game-final');
    });
  });

  test.describe('A10: 视觉与UX检查', () => {
    test('A10.1 移动端响应式布局', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 检查页面不会溢出
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('button', { hasText: '下一天' })).toBeVisible();

      await screenshot(page, '46-mobile-viewport');

      // 检查天命卡在移动端是否可见
      const destinyCardVisible = await page.locator('text=天命卡').isVisible().catch(() => false);
      console.log(`  移动端天命卡区域可见: ${destinyCardVisible}`);

      // 切换到角色页面
      await page.locator('button', { hasText: '角色' }).click();
      await page.waitForTimeout(800);
      await screenshot(page, '47-mobile-characters');

      // 切换到事件页面
      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(800);
      await screenshot(page, '48-mobile-events');
    });

    test('A10.2 大屏幕布局 (1920x1080)', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      await screenshot(page, '49-desktop-full');

      // 检查布局使用了多列
      const grid = page.locator('.grid.grid-cols-1.lg\\:grid-cols-4');
      const hasGrid = await grid.isVisible().catch(() => false);
      console.log(`  桌面端多列布局: ${hasGrid}`);
    });

    test('A10.3 检查动画效果', async ({ page }) => {
      await page.goto(BASE_URL);
      await page.waitForTimeout(2000);

      // 检查 framer-motion 动画元素
      const motionElements = page.locator('[style*="opacity"]');
      const count = await motionElements.count();
      console.log(`  含动画样式的元素数量: ${count}`);

      await screenshot(page, '50-animation-check');
    });

    test('A10.4 console 错误检查', async ({ page }) => {
      const consoleErrors: string[] = [];
      const consoleWarnings: string[] = [];

      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
        if (msg.type() === 'warning') {
          consoleWarnings.push(msg.text());
        }
      });

      await page.goto(BASE_URL);
      await page.waitForTimeout(3000);

      // 执行基本操作
      await advanceDays(page, 5);
      await page.locator('button', { hasText: '角色' }).click();
      await page.waitForTimeout(500);
      await page.locator('button', { hasText: '事件' }).click();
      await page.waitForTimeout(500);
      await page.locator('button', { hasText: '主界面' }).click();
      await page.waitForTimeout(500);

      console.log(`  控制台错误数量: ${consoleErrors.length}`);
      for (const err of consoleErrors) {
        console.log(`    [ERROR] ${err.substring(0, 200)}`);
      }
      console.log(`  控制台警告数量: ${consoleWarnings.length}`);
      for (const warn of consoleWarnings.slice(0, 5)) {
        console.log(`    [WARN] ${warn.substring(0, 200)}`);
      }

      await screenshot(page, '51-console-check');
    });
  });
});
