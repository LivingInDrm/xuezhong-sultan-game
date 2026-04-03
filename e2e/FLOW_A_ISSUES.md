# Flow A — 游戏启动与说书人/角色选择流程 视觉测试报告

**测试时间**: 2026-04-03  
**测试端口**: 5180  
**测试工具**: Playwright (Chromium, Desktop)  
**截图路径**: `e2e/screenshots/flow-a/`  
**测试结果**: 11/11 通过（1次修复后）

---

## 问题汇总

| # | 类型 | 严重程度 | 描述 | 截图 |
|---|------|---------|------|------|
| 1 | Bug / 内容错误 | **高** | 说书人特殊规则（specialRules）和推荐路线（recommendedRoutes）显示原始英文代码字符串，未翻译为中文。例如：`combat_success_bonus_20`、`virtue_dice_check_minus_1`、`guaranteed_blood_destiny_cards_3`；路线标签显示 `wulin_leader`、`beiliang_king`、`xishu_restore` 等原始 key | `02-narrator-select-full.png` |
| 2 | 布局 | **中** | 主界面全页截图中，页面顶部存在约 100px 的空白区域，且属性面板（AttributesPanel）内容显示于 sticky header 上方。原因：main content 区域顶部 padding 不足，未预留两层 sticky 元素（header ≈60px + nav ≈48px = ~108px）的空间，导致初始视图有内容被遮挡 | `04-game-initial-state-day1.png`, `08a-main-active-events-empty-state.png` |
| 3 | 视觉 | **中** | 说书人选择界面卡片整体呈深色调，说书人大名（如「平凡说书人」）在暗背景下可见性不佳。卡片背景色 `from-paper-cream to-amber-50` 与页面深色背景（`from-ink-deep via-stone-900`）对比后整体偏暗，名字文字 `text-ink-deep` 显示模糊 | `01-initial-load.png`, `02-narrator-select-full.png` |
| 4 | 交互 | **中** | 锁定说书人卡片（李淳罡、离阳皇帝）的锁定遮罩层（`absolute inset-0`）完全拦截鼠标事件，使得用户实际无法触发任何反馈（光标显示 `cursor-not-allowed`），但页面没有 hover tooltip 或视觉提示说明"为什么无法点击"。测试中需要使用 `force: true` 才能触发点击 | `03c-locked-narrator-click.png` |
| 5 | 视觉 | **低** | 事件列表（「所有事件」标签）中，最后几行事件卡片（如「地下擂台」、「朝朝倒旦」）以灰色半透明样式显示，但界面没有任何说明文字告知玩家这些事件为何不可用（可能是前置条件未满足），造成困惑 | `08b-events-tab-all-events.png` |
| 6 | 视觉 | **低** | 角色面板初始只有 2 个角色（姜泥、老黄），在 3 列网格布局中右侧 1/3 完全空白，视觉上较为空旷。可考虑在空格处显示「招募更多角色」引导提示 | `05-characters-panel-initial.png`, `07-characters-layout.png` |
| 7 | 视觉 | **低** | 角色详情弹窗（姜泥）底部内容显示不完整：弹窗只展示了属性数值、简介、特殊能力，忠诚度/好感度进度条及标签列表被截断在弹窗下方（需下滑才可见）。弹窗已设置 `max-h-[90vh] overflow-y-auto`，但滚动条提示不明显 | `06b-jiangni-detail-modal.png` |
| 8 | 视觉 | **低** | 主界面侧边栏「三维修为」雷达图区域在初始状态下只显示为空白轮廓线，没有填充颜色/渐变，在早期属性值为 3/4 的情况下雷达图几乎不可见，视觉提示很弱 | `04-game-initial-state-day1.png` |

---

## 场景截图说明

| 截图文件 | 测试场景 | 状态 |
|---------|---------|------|
| `01-initial-load.png` | 首屏加载，说书人选择界面初始状态 | ✅ 正常渲染 |
| `02-narrator-select-full.png` | 完整说书人列表，包含锁定/解锁状态 | ⚠️ 含问题#1,#3 |
| `03a-narrator-default-selected.png` | 选中「平凡说书人」后的选中状态（金色边框+✓标记） | ✅ 选中效果正常 |
| `03b-narrator-laohuang-selected.png` | 选中「老黄」后的状态，与平凡说书人对比 | ✅ 选中效果正常 |
| `03c-locked-narrator-click.png` | 点击锁定说书人「李淳罡」后的状态 | ⚠️ 含问题#4 |
| `04-game-initial-state-day1.png` | 游戏开始后第1天主界面 | ⚠️ 含问题#2,#8 |
| `05-characters-panel-initial.png` | 角色面板，初始2个角色（姜泥+老黄） | ⚠️ 含问题#6 |
| `06a-characters-before-click.png` | 点击角色前的角色列表 | ✅ 正常 |
| `06b-jiangni-detail-modal.png` | 姜泥角色详情弹窗，显示水墨立绘+属性 | ⚠️ 含问题#7 |
| `07-characters-layout.png` | 角色网格布局整体视图 | ⚠️ 含问题#6 |
| `08a-main-active-events-empty-state.png` | 主界面「进行中的事件」空状态 | ⚠️ 含问题#2 |
| `08b-events-tab-all-events.png` | 事件标签页，所有事件列表 | ⚠️ 含问题#5 |
| `08c-main-after-tab-switch.png` | 切换标签页后的主界面状态 | ✅ 正常 |
| `09-laohuang-narrator-game.png` | 使用「老黄」说书人进入游戏，天命卡显示「武功令」 | ✅ 说书人差异生效 |

---

## 关键发现

### P0 (需立即修复)
**问题#1 — 原始代码字符串外露**：`narrator.rules.specialRules` 数组存储的是代码 key（如 `combat_success_bonus_20`），直接渲染到界面。需要在 `NarratorSelect.tsx` 的 `formatEffect()` 函数中增加对 `specialRules` 的中文映射，同样地，`recommendedRoutes` 也需要一份 key→中文标签的字典。

### P1 (较高优先级)
**问题#2 — 主界面内容被遮挡**：在 `App.tsx` 的 `<main>` 元素上增加足够的 `padding-top`（至少 `pt-[108px]` 或等效值）来为两层 sticky 元素（header ~60px + nav ~48px）留出空间。当前 `py-6` 可能不足。

**问题#3 — 卡片视觉对比度**：考虑给说书人名称 `<h3>` 添加文字阴影或使用更高对比度配色，使名字在深色环境下更突出。

### P2 (一般优先级)
- **问题#4**：锁定卡片可添加 hover 时的 tooltip 说明解锁条件（已有文字但需考虑 hover 放大或动效提示）
- **问题#5**：灰色事件卡片需要添加 "（需前置条件）" 或 tooltip 说明
- **问题#6**：角色面板空格可添加招募引导 CTA
- **问题#7**：角色详情弹窗可加滚动指示器
- **问题#8**：雷达图在低属性值时可设置最小显示半径

---

*报告由 Playwright 截图视觉测试自动生成 + 人工分析*
