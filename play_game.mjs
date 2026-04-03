// Game playthrough script - Fixed version
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const SCREENSHOT_DIR = '/Users/xiaochunliu/VerdentProject/xuezhong-sultan-game/e2e/screenshots/player-journey';
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const log = [];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 1280, height: 800 });

async function screenshot(name, description) {
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}.png`, fullPage: false });
  log.push({ screenshot: name, description });
  console.log(`Screenshot: ${name} - ${description}`);
}

// Helper: check if a REAL modal is open (one with buttons, not empty overlays)
async function isModalOpen() {
  const overlays = await page.locator('div.fixed.inset-0').all();
  for (const overlay of overlays) {
    if (await overlay.isVisible().catch(() => false)) {
      const btnCount = await overlay.locator('button').count();
      if (btnCount > 0) return true;
    }
  }
  return false;
}

// Helper: dismiss any blocking modal
async function dismissModal() {
  if (!await isModalOpen()) return;
  
  console.log('Real modal detected, closing...');
  const modalBtns = await page.locator('div.fixed.inset-0 button').all();
  console.log(`  ${modalBtns.length} buttons found`);
  
  // Find close/confirm button (last one or × button)
  for (const btn of modalBtns) {
    const text = await btn.textContent().catch(() => '');
    if (text?.includes('×') || text?.includes('关闭') || text?.includes('确认')) {
      await btn.click();
      await page.waitForTimeout(400);
      return;
    }
  }
  // Fallback: click last button
  if (modalBtns.length > 0) {
    await modalBtns[modalBtns.length - 1].click();
    await page.waitForTimeout(400);
  }
}

// Helper: click a nav button (not blocked by modals since we dismiss first)
async function clickTab(tabText) {
  await dismissModal();
  // Wait for the button to be clickable
  const btn = page.locator('button').filter({ hasText: tabText });
  await btn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  await btn.click();
  await page.waitForTimeout(500);
}

// Helper: handle an open modal - screenshot, read content, make a choice
async function handleModal(screenshotName, description, choiceIndex = 0) {
  if (!await isModalOpen()) {
    console.log('No modal to handle');
    return null;
  }
  
  await screenshot(screenshotName, description);
  
  const content = await page.evaluate(() => {
    const overlay = document.querySelector('.fixed.inset-0');
    return overlay ? overlay.innerText.substring(0, 1500) : '';
  });
  console.log(`Modal content (${description}):\n`, content);
  
  const modalBtns = await page.locator('div.fixed.inset-0 button').all();
  const btnTexts = [];
  const btnEnabled = [];
  for (const b of modalBtns) {
    const t = await b.textContent().catch(() => '');
    const disabled = await b.isDisabled().catch(() => false);
    btnTexts.push(t?.trim() || '');
    btnEnabled.push(!disabled);
    console.log(`  btn[${btnTexts.length-1}] ${disabled ? '[DISABLED]' : '[enabled]'}: "${t?.trim()?.substring(0, 60)}"`);
  }
  
  // Build list of enabled non-× buttons
  const enabledIndices = btnTexts.map((t, i) => ({ t, i, enabled: btnEnabled[i] }))
    .filter(x => x.enabled && x.t !== '×')
    .map(x => x.i);
  
  // Skip × button (index 0 if it's close), choose actual choice
  let targetIdx;
  if (choiceIndex === -1) {
    // last enabled non-× button
    targetIdx = enabledIndices.length > 0 ? enabledIndices[enabledIndices.length - 1] : modalBtns.length - 1;
  } else {
    // try to get Nth enabled non-× button (0-based)
    targetIdx = enabledIndices[choiceIndex] ?? enabledIndices[0] ?? 0;
  }
  // Clamp to valid range
  if (targetIdx >= modalBtns.length) targetIdx = modalBtns.length - 1;
  if (targetIdx < 0) targetIdx = 0;
  
  const choiceText = btnTexts[targetIdx];
  console.log(`  Choosing [${targetIdx}]: "${choiceText?.substring(0, 60)}"`);
  
  // Force click even if needed (some buttons might look disabled but are not truly)
  await modalBtns[targetIdx].click({ force: false }).catch(async () => {
    console.log('  Normal click failed, trying force click');
    await modalBtns[targetIdx].click({ force: true });
  });
  await page.waitForTimeout(800);
  
  return { content, choice: choiceText };
}

// ========= START GAME =========

// 1. Open game
await page.goto('http://localhost:5195');
await page.waitForLoadState('networkidle');
await screenshot('01-narrator-selection', '说书人选择界面');

// 2. Read narrator descriptions
const narrators = await page.evaluate(() => {
  const cards = document.querySelectorAll('h3');
  return Array.from(cards).map(h3 => ({
    name: h3.textContent,
    desc: h3.parentElement?.textContent?.substring(0, 150)
  }));
});
console.log('Narrators found:', JSON.stringify(narrators, null, 2));

// 3. Select 老黄
await page.locator('h3').filter({ hasText: '老黄' }).first().click();
await page.waitForTimeout(500);
await screenshot('02-narrator-selected-laohuang', '选择老黄说书人');

// 4. Start game
await page.locator('button').filter({ hasText: '开始游戏' }).click();
await page.waitForTimeout(1000);
await screenshot('03-game-started', '游戏开始主界面');

// 5. Read initial state
const initialState = await page.evaluate(() => document.body.innerText.substring(0, 2000));
console.log('Initial game state:', initialState);
await screenshot('04-main-interface-full', '主界面全貌');

// 6. Explore Characters panel
await clickTab('角色');
await screenshot('05-characters-panel', '角色面板');

// Dump HTML to understand structure
const charHTML = await page.evaluate(() => document.body.innerHTML.substring(0, 3000));
console.log('Characters panel HTML (first 3000):\n', charHTML);

// 7. Go to Events tab - explore the structure
await clickTab('事件');
await screenshot('07-events-panel', '事件面板');

// Get the HTML of event cards to understand how to click them
const eventHTML = await page.evaluate(() => {
  // Find all divs with h3 children
  const evtDivs = Array.from(document.querySelectorAll('div')).filter(d => 
    d.querySelector('h3') && d.classList.length > 0
  );
  return evtDivs.slice(0, 5).map(d => ({
    classes: d.className.substring(0, 100),
    text: d.innerText?.substring(0, 80),
    clickable: d.style.cursor === 'pointer' || d.className.includes('cursor')
  }));
});
console.log('Event card structures:', JSON.stringify(eventHTML, null, 2));

// Try clicking 天命压迫 event card using JS click
const clicked1 = await page.evaluate(() => {
  const h3s = Array.from(document.querySelectorAll('h3'));
  const target = h3s.find(h => h.textContent?.includes('天命压迫'));
  if (!target) return 'h3 not found';
  
  // Walk up to find clickable parent
  let el = target;
  for (let i = 0; i < 5; i++) {
    el = el.parentElement;
    if (!el) break;
    if (el.className?.includes('cursor') || el.onclick) {
      el.click();
      return `Clicked: ${el.className?.substring(0, 80)}`;
    }
  }
  // Click h3 itself
  target.click();
  return 'Clicked h3 directly';
});
console.log('Click 天命压迫 result:', clicked1);
await page.waitForTimeout(1000);

const modal1Open = await isModalOpen();
console.log('Modal open after 天命压迫 click:', modal1Open);

if (modal1Open) {
  const result1 = await handleModal('08-event-tianming', '天命压迫事件', 1);
  // Handle result modal
  if (await isModalOpen()) {
    await handleModal('09-tianming-result', '天命压迫-选择结果', -1);
  }
} else {
  // Take screenshot of current state for debugging  
  await screenshot('08-event-tianming-debug', '天命压迫事件调试');
  console.log('Current page state:', await page.evaluate(() => document.body.innerText.substring(0, 500)));
}
await dismissModal();

// 10. Try 听潮湖畔 event
await clickTab('事件');
const clicked2 = await page.evaluate(() => {
  const h3s = Array.from(document.querySelectorAll('h3'));
  const target = h3s.find(h => h.textContent?.includes('听潮湖畔'));
  if (!target) return 'h3 not found';
  let el = target;
  for (let i = 0; i < 5; i++) {
    el = el.parentElement;
    if (!el) break;
    if (el.className?.includes('cursor') || el.onclick) {
      el.click();
      return `Clicked parent: ${el.className?.substring(0, 80)}`;
    }
  }
  target.click();
  return 'Clicked h3 directly';
});
console.log('Click 听潮湖畔 result:', clicked2);
await page.waitForTimeout(1000);

if (await isModalOpen()) {
  await screenshot('10-event-tingtao', '听潮湖畔事件');
  const r = await handleModal('10-tingtao-choice', '听潮湖畔-选择', 2); // 谋略选项
  if (await isModalOpen()) {
    await handleModal('10b-tingtao-result', '听潮湖畔-结果', -1);
  }
}
await dismissModal();

// 11. Try 市集奇遇 event
await clickTab('事件');
const clicked3 = await page.evaluate(() => {
  const h3s = Array.from(document.querySelectorAll('h3'));
  const target = h3s.find(h => h.textContent?.includes('市集奇遇'));
  if (!target) return 'not found';
  let el = target;
  for (let i = 0; i < 5; i++) {
    el = el.parentElement;
    if (!el) break;
    if (el.className?.includes('cursor') || el.onclick) {
      el.click();
      return `Clicked: ${el.className?.substring(0, 80)}`;
    }
  }
  target.click();
  return 'Clicked h3';
});
console.log('Click 市集奇遇 result:', clicked3);
await page.waitForTimeout(1000);

if (await isModalOpen()) {
  await screenshot('11-event-market', '市集奇遇事件');
  await handleModal('11-market-choice', '市集奇遇-选择', 3); // 书摊：购买武学秘籍
  if (await isModalOpen()) {
    await handleModal('11b-market-result', '市集奇遇-结果', -1);
  }
}
await dismissModal();

// 12. Try 血刃令：诛杀叛徒 event  
await clickTab('事件');
const clicked4 = await page.evaluate(() => {
  const h3s = Array.from(document.querySelectorAll('h3'));
  const target = h3s.find(h => h.textContent?.includes('血刃令'));
  if (!target) return 'not found';
  let el = target;
  for (let i = 0; i < 5; i++) {
    el = el.parentElement;
    if (!el) break;
    if (el.className?.includes('cursor')) {
      el.click();
      return `Clicked: ${el.className?.substring(0, 80)}`;
    }
  }
  target.click();
  return 'Clicked h3';
});
console.log('Click 血刃令 result:', clicked4);
await page.waitForTimeout(1000);

if (await isModalOpen()) {
  await screenshot('12-event-xuelei', '血刃令事件');
  await handleModal('12-xuelei-choice', '血刃令-选择', 1);
  if (await isModalOpen()) {
    await handleModal('12b-xuelei-result', '血刃令-结果', -1);
  }
}
await dismissModal();

// 13. Go to main and advance days
await clickTab('主界面');
await screenshot('13-before-advancing', '开始推进天数前状态');

// Read current day
const currentDay = await page.evaluate(() => {
  const m = document.body.innerText.match(/第(\d+)天/);
  return m ? parseInt(m[1]) : 1;
});
console.log('Current day before advancing:', currentDay);

// Advance 20 days, handling any modals
for (let i = 0; i < 20; i++) {
  // Make sure we're on main interface
  await dismissModal();
  
  const nextBtn = page.locator('button').filter({ hasText: /下一天/ });
  if (await nextBtn.count() === 0) {
    console.log(`No "下一天" button at iteration ${i}, checking state...`);
    const state = await page.evaluate(() => document.body.innerText.substring(0, 300));
    console.log('State:', state);
    
    // Maybe we're on a different tab
    const mainBtn = page.locator('button').filter({ hasText: '主界面' });
    if (await mainBtn.count() > 0) {
      await mainBtn.click();
      await page.waitForTimeout(500);
    } else {
      console.log('Cannot navigate to main, stopping day advancement');
      break;
    }
    continue;
  }
  
  await nextBtn.click();
  await page.waitForTimeout(800);
  
  const dayNow = await page.evaluate(() => {
    const m = document.body.innerText.match(/第(\d+)天/);
    return m ? parseInt(m[1]) : '?';
  });
  console.log(`Day is now: ${dayNow}`);
  
  // Handle any modals that appeared
  let attempts = 0;
  while (await isModalOpen() && attempts < 3) {
    attempts++;
    await screenshot(`14-day${dayNow}-modal${attempts}`, `第${dayNow}天事件${attempts}`);
    
    const modalContent = await page.evaluate(() => 
      document.querySelector('.fixed.inset-0')?.innerText?.substring(0, 600) || '');
    console.log(`Day ${dayNow} modal ${attempts}:\n`, modalContent);
    
    const modalBtns = await page.locator('div.fixed.inset-0 button').all();
    const btnTextsDay = [];
    const btnEnabledDay = [];
    for (const b of modalBtns) {
      const t = await b.textContent().catch(() => '');
      const disabled = await b.isDisabled().catch(() => false);
      btnTextsDay.push(t?.trim() || '');
      btnEnabledDay.push(!disabled);
      console.log(`    btn ${disabled ? '[X]' : '[OK]'}: "${t?.trim()?.substring(0, 60)}"`);
    }
    // Choose first enabled non-× button
    let chosenIdx = -1;
    for (let bi = 0; bi < btnTextsDay.length; bi++) {
      if (btnEnabledDay[bi] && btnTextsDay[bi] !== '×') {
        chosenIdx = bi;
        break;
      }
    }
    if (chosenIdx === -1 && modalBtns.length > 0) chosenIdx = 0; // fallback
    
    if (chosenIdx >= 0) {
      const choiceText = btnTextsDay[chosenIdx];
      console.log(`  Choosing [${chosenIdx}]: "${choiceText?.substring(0, 50)}"`);
      await modalBtns[chosenIdx]?.click({ force: false }).catch(async () => {
        await modalBtns[chosenIdx]?.click({ force: true });
      });
      await page.waitForTimeout(700);
    }
  }
  
  // Take milestone screenshots
  if (dayNow === 5) await screenshot('15-day5', '第5天状态');
  if (dayNow === 8) await screenshot('16-day8', '第8天状态');
  if (dayNow === 10) await screenshot('17-day10', '第10天状态');
  if (dayNow === 14) await screenshot('18-day14', '第14天状态');
  if (dayNow === 15) await screenshot('19-day15', '第15天状态');
  if (dayNow === 20) {
    await screenshot('20-day20', '第20天状态');
    break;
  }
  
  // Stop if we've been stuck at day 14+
  if (typeof dayNow === 'number' && dayNow >= 20) break;
}

// 14. Final checks
await dismissModal();

// Characters panel
const mainBtnExists = await page.locator('button').filter({ hasText: '主界面' }).count() > 0;
if (mainBtnExists) {
  await clickTab('角色');
  await screenshot('21-characters-final', '最终角色面板');
  
  // Endings panel
  const endingBtn = page.locator('button').filter({ hasText: /结局/ });
  if (await endingBtn.count() > 0) {
    await endingBtn.click();
    await page.waitForTimeout(500);
    await screenshot('22-endings-panel', '结局面板');
  }
  
  // Settlement panel
  await dismissModal();
  const settlBtn = page.locator('button').filter({ hasText: '结算' });
  if (await settlBtn.count() > 0) {
    await settlBtn.click();
    await page.waitForTimeout(500);
    await screenshot('23-settlement', '结算面板');
    await dismissModal();
  }
  
  // Save game
  await dismissModal();
  const saveBtn = page.locator('button').filter({ hasText: '保存' });
  if (await saveBtn.count() > 0) {
    await saveBtn.click();
    await page.waitForTimeout(500);
    await screenshot('24-save-dialog', '保存对话框');
    await dismissModal();
  }
  
  // Final main interface
  await clickTab('主界面');
  const finalState = await page.evaluate(() => document.body.innerText.substring(0, 3000));
  console.log('Final game state:\n', finalState);
  await screenshot('25-final-state', '最终游戏状态');
}

// Full page screenshot
await page.screenshot({ path: `${SCREENSHOT_DIR}/26-fullpage.png`, fullPage: true });
log.push({ screenshot: '26-fullpage', description: '完整页面截图' });
console.log('Screenshot: 26-fullpage - 完整页面截图');

await browser.close();
console.log('\n=== Game playthrough completed! ===');
console.log('Total screenshots:', log.length);
console.log('\nScreenshot log:');
console.log(JSON.stringify(log, null, 2));
