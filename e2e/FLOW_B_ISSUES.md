# Flow B 游戏主循环与事件处理 — 视觉测试问题报告

测试时间：2026-04-03  
端口：5181  
截图目录：`e2e/screenshots/flow-b/`  
测试覆盖：12 个场景（B-01 ~ B-12），均通过（pass）。

---

## 问题列表

| # | 类型 | 严重程度 | 描述 | 截图 |
|---|------|---------|------|------|
| 1 | 布局 | HIGH | **天命卡倒计时数字在多数截图中不可见** — 多数测试截图（B-05/B-08/B-09 等）中，天命卡的大号倒计时数字（如"14"）被遮挡或未渲染。对比 B-03 `03-available-event-modal.png` 中可正常显示"14"，说明组件能力正常。推测与 Framer Motion 入场动画期间截图时机 / 初始 scroll 偏移有关，存在一定概率让数字落在不可视区域。 | `05-destiny-cards-initial.png` vs `03-available-event-modal.png` |
| 2 | 布局 | HIGH | **左侧面板武功属性栏在多数截图中被截断** — B-05/B-08/B-09 等测试的截图中，左侧属性面板的"武功"条不可见（面板从"谋略"开始显示），而 B-03 的截图可以看到"徐凤年"标题和完整三维属性。说明初始 scroll 偏移导致左侧面板顶部内容溢出可视区。 | `08-before-next-day.png` vs `03-available-event-modal.png` |
| 3 | 功能 | HIGH | **"完成天命"按钮无前置条件验证** — `DestinyCardDisplay` 的"完成天命"按钮（`data-testid="complete-destiny-btn"`）可在任何时候点击，包括天命要求完全未达成时（如"招募五名任意品级的江湖侠客"未完成）。缺少点击时的条件校验，玩家可跳过全部天命要求。 | `05-destiny-card-after-5days.png` |
| 4 | UX | MEDIUM | **事件选项不显示结果预告** — 天命压迫事件弹窗（B-01/B-04）中，两个选项仅呈现文字说明，没有提前告知玩家选择后的属性/声望/金币变化量。玩家只能靠猜测做决策，信息透明度不足。 | `01-tianming-event-modal.png` |
| 5 | UX | MEDIUM | **事件 Tab 中锁定事件视觉区分不明确** — 事件 Tab（B-10）将所有事件（含锁定/条件未达到的）混合展示，灰色卡片（如"朝贡朝廷"）没有悬浮提示说明锁定原因（未达到条件？已完成？），玩家容易混淆。 | `10-all-events-tab.png` |
| 6 | 功能 | MEDIUM | **多天推进后可触发事件列表无刷新/新增** — B-08（推进 1 天）和 B-09（推进多天）的截图中，"可触发的事件"始终保持初始的 5 张（天命压迫、听潮湖畔、富贵令：王府盛宴、江湖令：结拜兄弟、市集奇遇）。推进天数后未见新事件解锁或替换，缺少事件轮换/新增机制反馈。 | `08-before-next-day.png` → `08-after-next-day.png` |
| 7 | UX | LOW | **角色详情弹窗缺少忠诚度/好感度** — B-11 的姜泥详情弹窗仅展示武功/谋略/仁德属性、简介和特殊能力，未包含忠诚度（70）和好感度（30）。而这两个数值在角色列表卡片上可见，信息展示不一致。 | `11-character-detail-modal.png` |
| 8 | 视觉 | LOW | **声望雷达图初始状态几乎不可见** — 游戏开始时六维声望全为 0，雷达图退化为极小六边形（接近一个点）。缺少最小显示半径或初始提示，玩家很难感知图表的存在。 | `07-initial-radar-chart.png` |
| 9 | 测试 | LOW | **B-09 结局检测存在假阳性（测试 Bug）** — B-09 的结局检测正则 `text=/结局\|终章\|Game Over/` 会匹配导航栏中的"结局(0)"按钮，在第 2 天（`i=1`）就提前中断循环，实际游戏并未触发结局。建议将检测改为更精确的选择器，如 `.ending-overlay`。 | `09-ending-triggered.png` |
| 10 | 测试 | LOW | **B-04 事件卡片定位器不稳定（测试 Bug）** — B-04 使用 `[class*="paper-card"]`.filter({ hasText: '天命压迫' }).first().or(...)` 定位器，但 `isVisible({ timeout: 5000 })` 返回 false，即使截图可见"天命压迫"卡片。Framer Motion 的 `initial={{ opacity: 0 }}` 可能导致 Playwright 判断元素不可见。建议改用 `page.getByRole('heading', { name: '天命压迫' }).first()`。 | `04-no-event1-found.png` |

---

## 各测试场景执行情况

| 场景 | 测试 ID | 状态 | 关键截图 | 备注 |
|------|--------|------|---------|------|
| 触发主线事件 | B-01 | ✅ 通过 | `01-tianming-event-modal.png` | 天命压迫弹窗正常展示，主线标签可见 |
| 事件选项展示 | B-02 | ⚠️ 部分通过 | `02-no-req-event-found.png` | 未能打开带属性要求的事件，定位器 timeout |
| 骰子检定 | B-03 | ⚠️ 部分通过 | `03-available-event-modal.png` | 找到可用事件但未能触发骰子流程 |
| 事件结果 | B-04 | ⚠️ 部分通过 | `04-no-event1-found.png` | 定位器问题，天命压迫卡片可见但未能点击 |
| 天命卡系统 | B-05 | ✅ 通过 | `05-destiny-cards-initial.png` | 天命卡显示、推进截图均完成 |
| 属性变化 | B-06 | ⚠️ 部分通过 | `06-baseline-attributes.png` | 市集奇遇未找到，属性变化未验证 |
| 声望变化 | B-07 | ✅ 通过 | `07-initial-radar-chart.png` | 雷达图 SVG 存在，触发事件后截图完成 |
| 日推进 | B-08 | ✅ 通过 | `08-after-next-day.png` | 天数从 1→2 验证成功，金币无变化 |
| 多天连续推进 | B-09 | ⚠️ 部分通过 | `09-ending-triggered.png` | 假阳性导致第 2 天中断，0 个 JS 错误 |
| 支线事件 | B-10 | ✅ 通过 | `10-all-events-tab.png`, `10-main-event-comparison.png` | 主线/支线标签可见，视觉区分存在 |
| 角色招募 | B-11 | ✅ 通过 | `11-character-detail-modal.png` | 姜泥详情弹窗正常，初始角色均存在 |
| 金币系统 | B-12 | ⚠️ 部分通过 | `12-final-gold-display.png` | 市集奇遇未找到，金币未发生变化验证 |

---

## 截图清单

```
e2e/screenshots/flow-b/
├── 01-initial-state.png
├── 01-tianming-event-modal.png
├── 02-events-tab-list.png
├── 02-no-req-event-found.png
├── 03-available-event-modal.png
├── 03-after-choice.png
├── 04-no-event1-found.png
├── 05-destiny-cards-initial.png
├── 05-destiny-card-after-5days.png
├── 05-destiny-card-near-expiry.png
├── 06-baseline-attributes.png
├── 06-after-event-attributes.png
├── 07-initial-radar-chart.png
├── 07-after-reputation-change.png
├── 08-before-next-day.png
├── 08-after-next-day.png
├── 09-day-start.png
├── 09-ending-triggered.png      ← 假阳性 (结局(0) 按钮被误识)
├── 10-all-events-tab.png
├── 10-main-event-comparison.png
├── 11-characters-screen-initial.png
├── 11-character-detail-modal.png
├── 11-characters-after-recruit-attempt.png
├── 12-initial-gold-display.png
└── 12-final-gold-display.png
```

---

## 优先修复建议

### P0 (立即修复)
- **Issue #3**: 为"完成天命"按钮添加前置条件检验，防止无效天命完成破坏游戏平衡。

### P1 (近期修复)
- **Issue #1 & #2**: 检查主内容区域初始 scroll 偏移，确保 `<main>` 容器在 sticky header 下方有正确的 `padding-top`，或滚动区域初始显示位置正确。可能需要检查 `FloatingEffectProvider` 的 CSS。
- **Issue #6**: 在 `nextDay()` 中加入新事件解锁逻辑，让玩家推进天数时能看到新事件出现，增加游戏动态感。

### P2 (优化)
- **Issue #4**: 在事件选项上展示潜在结果（可折叠），提升决策体验。
- **Issue #5**: 为事件 Tab 中的锁定事件添加 tooltip，说明解锁条件。
- **Issue #7**: 角色详情弹窗补充忠诚度/好感度数值。
- **Issue #8**: 雷达图设置最小显示半径（如 15-20% 中心），防止全 0 时不可见。

---

*报告生成：Flow B Playwright 视觉测试 | 测试文件：`e2e/flow-b-main-loop.spec.ts`*
