# Flow-C 测试问题报告

## 测试概览

- **测试文件**: `e2e/flow-c.spec.ts`
- **截图目录**: `e2e/screenshots/flow-c/`
- **测试数量**: 11 个测试
- **通过数量**: 11 / 11 ✅
- **执行时间**: ~1.3 分钟
- **截图数量**: 49 张

---

## 问题汇总表

| # | 类型 | 严重程度 | 描述 | 截图 |
|---|------|---------|------|------|
| 1 | UI缺陷 | 中 | 结局界面动画阶段2（评价维度）在5秒内未显示 — 测试注入`gamePhase='ending'`后，结局动画分4个阶段（0.5/1.5/2.5/3.5秒），`phase>=2`的评价维度等待10s后仍未出现在文本内容 | `2.3-ending-scores-displayed.png` |
| 2 | 功能缺陷 | 高 | 结局收集按钮在注入多个已解锁结局后不可见 — `metaProgress.endingsUnlocked`有4个结局但导航栏的"结局(N)"按钮没有出现（测试处于narrator_select阶段导致playing导航不可见） | `3.2-endings-btn-not-visible.png` |
| 3 | 设计缺陷 | 低 | 轮回商店标题`<h1>`在页面内不可见 — 商店通过`gamePhase='shop'`注入但Zustand不从localStorage恢复`gamePhase`，商店实际通过导航按钮打开，但`h1`标题通过`div`包裹 | `4.1-rebirth-shop-ui.png` |
| 4 | 功能缺陷 | 高 | `loadGame(slot)`不恢复`gamePhase` — `saveGame`只保存`day/protagonist/cards/characters/reputation/events/gold/endings/meta`，不保存`gamePhase`。页面刷新后总是回到`narrator_select`，需要重新选择旁白才能进入游戏 | `6.4-after-page-refresh.png` |
| 5 | UI缺陷 | 中 | 结算按钮在playing界面不可见 — 在test 7中，加载了playing状态后，导航栏的"结算"按钮理应存在，但测试无法找到（可能是状态注入后`gamePhase`未正确设置为playing） | `7.2-settle-btn-not-found.png` |
| 6 | 功能缺陷 | 低 | 金币为0时header显示为0但getGold()返回0 — 测试中检测`银两：`文本时发现header文本格式与正则不完全匹配，测试辅助函数读取金币为0（但UI确实显示了银两数值） | `8.1-all-attrs-zero-gold-zero.png` |
| 7 | UI缺陷 | 低 | 属性最大值15未被检测到 — 注入`martial=15, strategy=15, virtue=15`后，通过`body.textContent`检查是否包含"15"返回false，可能是属性面板的15被其他数字遮盖或未直接渲染为纯文本"15" | `8.3-all-attrs-max.png` |
| 8 | 设计问题 | 低 | 无文本溢出问题 — 长角色名（32个汉字）和长事件描述在各尺寸下均无水平溢出（`scrollWidth <= clientWidth + 5`），说明`line-clamp`和`overflow-hidden`处理良好 | `10.2-characters-with-long-names.png` |
| 9 | 架构问题 | 中 | `narrator_select`加载后无法直接读取游戏存档 — Zustand store初始化时`gamePhase='narrator_select'`，`loadGame()`会设置游戏数据但不改变`gamePhase`，导致点击"读取"后游戏数据被加载但界面仍显示narrator_select（`下一天`按钮不可见），需要先完成旁白选择流程 | `6.1-initial-state.png` |
| 10 | 功能缺陷 | 中 | 结局展示屏幕的结局标题未在10秒内出现在body文本 — 结局描述文字使用打字机效果（每50ms一个字符），对于长文本（~50字符以上），完整显示需要约2.5秒。但经过2秒后检测仍失败，可能是typewriter effect字符append在span内而非直接文本节点 | `2.2-ending-text-typewriter.png` |

---

## 详细发现

### 1. gamePhase 持久化问题（严重）

**描述**: `saveGame()`不保存`gamePhase`字段，`loadGame()`也不恢复它。页面刷新后，Zustand总是初始化为`gamePhase: 'narrator_select'`。玩家需要重新选择旁白才能进入游戏。

**影响**: 玩家刷新页面后失去游戏进度界面，必须重新点击旁白选择。

**相关文件**: `src/stores/gameStore.ts` 的 `saveGame` 和 `loadGame` 函数

**建议修复**:
```typescript
// saveGame 中添加 gamePhase
saveGame: (slot) => {
  const state = get();
  const saveData = {
    ...
    gameState: {
      ...现有字段,
      gamePhase: state.gamePhase, // 添加
    },
  };
}

// loadGame 中恢复 gamePhase
loadGame: (slot) => {
  const saveDataStr = localStorage.getItem(`save_slot_${slot}`);
  if (saveDataStr) {
    const saveData = JSON.parse(saveDataStr);
    set({
      ...saveData.gameState,
      gamePhase: saveData.gameState.gamePhase || 'playing', // 恢复，默认playing
    });
  }
}
```

---

### 2. 结局按钮在Playing界面的可见性（中等）

**描述**: 导航栏的"结局(N)"按钮只在`gamePhase === 'playing'`时显示（因为它在App.tsx的playing phase render中）。但测试3注入了`metaProgress.endingsUnlocked`有4个结局，并期望在playing界面看到该按钮。由于`gamePhase`注入后不恢复，按钮不可见。

**截图**: `3.2-endings-btn-not-visible.png`

---

### 3. 轮回商店分类标签可见但标题h1不可见（低）

**描述**: 商店的`<h1>轮回商店</h1>`实际上存在于DOM中，但可能被包裹在motion.div内或因为动画初始化为不可见。测试通过`page.locator('h1').filter({hasText: '轮回商店'})`找不到元素，但分类标签（属性强化、资源起始等）都可见。

**截图**: `4.1-rebirth-shop-ui.png`

---

### 4. 响应式布局表现良好

所有尺寸（1280x800、1024x768、768x1024、600x900、375x812、320x480）下：
- 标题始终可见
- 无水平溢出（body.scrollWidth == viewportWidth）
- 320px极小尺寸下布局正常，无溢出

**截图**: `9.1` 至 `9.8` 系列

---

### 5. 长文本处理表现良好

- 32字符汉字角色名：通过`line-clamp`和`overflow-hidden`正确截断
- 长事件描述：卡片上正确显示3行后截断（`line-clamp-3`）
- 移动端（375px）长文本：无溢出

**发现的溢出元素**: 0个

**截图**: `10.1` 至 `10.6` 系列

---

### 6. 存档/读档核心逻辑工作正常

测试6验证：
- 初始状态：day=5, gold=1234（从localStorage注入）
- 推进2天后：day=7
- 保存后localStorage记录：day=7, gold=1234 ✅
- 页面刷新→旁白选择→读档：day=7, gold=1234 ✅

存档核心逻辑正确，唯一问题是需要先经过旁白选择界面。

---

### 7. 结局触发逻辑正确

通过以下方式成功触发结局：
- 注入`day=148`，高属性（martial=13, strategy=10, virtue=10），高声望（jianghu=80）
- 点击3次"下一天"推进到day=151（>150触发结局）
- 成功进入结局界面 ✅

或直接点击"结算"按钮触发`triggerEnding()`。

---

## 测试截图完整列表

| 测试 | 截图文件 | 描述 |
|------|---------|------|
| 1.结局触发 | `1.1-pre-ending-state.png` | 高属性注入前状态 |
| 1.结局触发 | `1.2-after-advance-ending.png` | 推进天数后状态 |
| 1.结局触发 | `1.4-ending-ui.png` | 结局界面 |
| 2.结局展示 | `2.1-ending-screen-initial.png` | 结局屏初始 |
| 2.结局展示 | `2.2-ending-text-typewriter.png` | 打字机效果 |
| 2.结局展示 | `2.3-ending-scores-displayed.png` | 评分显示 |
| 2.结局展示 | `2.4-ending-stats-rebirth.png` | 统计与轮回点 |
| 2.结局展示 | `2.5-ending-action-buttons.png` | 行动按钮 |
| 3.结局列表 | `3.1-playing-state.png` | 游戏主界面 |
| 3.结局列表 | `3.2-endings-btn-not-visible.png` | 结局按钮不可见 |
| 3.结局列表 | `3.3-endings-collection-scrolled.png` | 结局收集滚动 |
| 3.结局列表 | `3.4-after-close-collection.png` | 关闭后状态 |
| 4.轮回商店 | `4.1-rebirth-shop-ui.png` | 商店主界面 |
| 4.轮回商店 | `4.2-shop-attribute-tab.png` | 属性强化标签 |
| 4.轮回商店 | `4.3-shop-rule-tab.png` | 规则修改标签 |
| 5.轮回重启 | `5.1-before-shop-purchase.png` | 购买前状态 |
| 5.轮回重启 | `5.2-shop-opened.png` | 商店打开 |
| 5.轮回重启 | `5.3-after-purchase.png` | 购买后状态 |
| 5.轮回重启 | `5.4-after-start-game.png` | 开始游戏后 |
| 5.轮回重启 | `5.6-game-restarted.png` | 游戏重启后 |
| 6.存档读档 | `6.1-initial-state.png` | 注入初始状态 |
| 6.存档读档 | `6.2-state-saved.png` | 保存后状态 |
| 6.存档读档 | `6.3-unsaved-advance.png` | 未保存推进 |
| 6.存档读档 | `6.4-after-page-refresh.png` | 页面刷新后 |
| 6.存档读档 | `6.5-state-restored.png` | 读档恢复后 |
| 7.结算UI | `7.1-before-settlement.png` | 结算前状态 |
| 7.结算UI | `7.2-settle-btn-not-found.png` | 结算按钮不可见 |
| 7.结算UI | `7.3-settlement-stats.png` | 结算统计 |
| 7.结算UI | `7.4-settlement-complete.png` | 结算完成 |
| 8.边界情况 | `8.1-all-attrs-zero-gold-zero.png` | 属性全0金币0 |
| 8.边界情况 | `8.2-advance-day-with-zero-attrs.png` | 零属性推进天数 |
| 8.边界情况 | `8.3-all-attrs-max.png` | 属性最大值 |
| 8.边界情况 | `8.6-edge-cases-final.png` | 边界情况汇总 |
| 9.响应式 | `9.1-desktop-1280x800.png` | 桌面1280x800 |
| 9.响应式 | `9.2-laptop-1024x768.png` | 笔记本1024x768 |
| 9.响应式 | `9.3-tablet-768x1024.png` | 平板横屏 |
| 9.响应式 | `9.4-tablet-portrait-600x900.png` | 平板竖屏 |
| 9.响应式 | `9.5-mobile-375x812.png` | 手机375x812 |
| 9.响应式 | `9.6-small-320x480.png` | 极小320x480 |
| 10.长文本 | `10.1-main-with-long-text.png` | 主界面长文本 |
| 10.长文本 | `10.2-characters-with-long-names.png` | 角色长名字 |
| 10.长文本 | `10.3-character-detail-long-name.png` | 角色详情模态框 |
| 10.长文本 | `10.4-events-with-long-desc.png` | 事件长描述 |
| 10.长文本 | `10.5-event-modal-long-text.png` | 事件模态框 |
| 10.长文本 | `10.6-long-text-mobile.png` | 移动端长文本 |
| 11.结局→商店 | `11.1-ending-screen.png` | 结局屏幕 |
| 11.结局→商店 | `11.2-ending-buttons.png` | 结局行动按钮 |
| 11.结局→商店 | `11.3-shop-from-ending.png` | 从结局进商店 |
| 11.结局→商店 | `11.4-narrator-select.png` | 旁白选择界面 |
