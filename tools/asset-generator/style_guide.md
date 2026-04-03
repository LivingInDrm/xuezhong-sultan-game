# 雪中悍刀行：天命之局 — AI 视觉风格指南

## 项目简介

「雪中悍刀行：天命之局」是一款以中国古典水墨画为视觉主题的 Web 策略游戏，
改编自烽火戏诸侯同名小说。游戏以北凉王世子徐凤年的成长与复仇为主线，
融合江湖、庙堂、边塞三条叙事线。

---

## 核心视觉风格

### 风格定位

**"数字水墨·古典重生"**

- 主体风格：中国传统水墨画（Chinese ink-wash painting / 水墨画）
- 时代感：晚唐 / 五代十国 / 宋初混合
- 氛围基调：苍凉壮阔 × 英雄悲歌 × 诗意江湖
- 技法参照：写意山水 + 工笔人物 = 半写意人物画风

### 绝对禁止元素

1. 日式动漫/漫画风格（No anime/manga style）
2. 欧美奇幻风格（No western fantasy）
3. 3D 渲染质感（No 3D CGI look）
4. 现代数字艺术感（No hyper-digital gloss）
5. 过于鲜艳的色彩（No oversaturated colors）

---

## 风格锚定前缀（Style Anchor）— 最终版 v2

**所有 prompt 必须以以下前缀开头，以确保风格一致性：**

> 经过 3 轮迭代验证的稳定版本。关键改进：强调湿墨技法、指定具体画家参考、强化负面约束。

```
A single character portrait in the style of a classical Chinese ink wash painting (水墨画) on aged xuan rice paper.
The painting technique is WET INK ON PAPER: visible ink diffusion, wet-on-wet bleeding edges, and dry-brush 飞白 (flying white) texture on strokes.
Predominantly monochrome — 90% black ink gradations from deep black to pale gray wash, with the off-white paper showing through as highlights.
Only the faintest touch of color: muted earth tones (淡彩) like diluted ochre on skin, pale indigo on cloth, or a single vermillion accent.
Paper background is plain aged rice paper — warm ivory (#f0ead6) with subtle fiber texture, NO printed text, NO calligraphy, NO seal stamps, NO watermarks.
The figure emerges from the paper through ink washes; edges dissolve into mist and blank paper (留白).
Inspired by the figure painting tradition of Liang Kai (梁楷) and Ren Bonian (任伯年) — expressive, loose, scholarly.
```

### 风格锚定 — 关键技术要点

1. **"WET INK ON PAPER"** — 这是区分真正水墨画与铅笔素描/数字绘画的关键词
2. **"90% black ink gradations"** — 强制限制颜色使用，避免过度彩色化
3. **"Liang Kai / Ren Bonian"** — 具体画家参考锚定风格（梁楷的减笔人物 + 任伯年的海派肖像）
4. **"edges dissolve into mist"** — 确保留白效果，避免硬边裁切
5. **"NO text, NO calligraphy"** — DALL-E 3 容易生成乱码汉字，必须明确禁止

### 负面约束（强化版）

```
STRICT: absolutely no anime, no manga, no cartoon, no big eyes, no smooth digital rendering,
no 3D CGI, no western fantasy, no oil painting, no photorealism, no pencil sketch, no charcoal drawing,
no text overlay, no calligraphy text, no seal stamps, no watermarks, no writing of any kind on the image,
no oversaturated colors, no neon glow, no modern digital art gloss
```

### DALL-E 3 参数配置

- **style**: `natural`（而非 `vivid`，后者容易产生过饱和数字感）
- **quality**: `hd`
- **size**: 人物 `1024x1024`，场景/背景 `1792x1024`

### Prompt 迭代记录

| 版本 | 改动 | 效果 |
|------|------|------|
| v1 | 初始 anchor: 通用水墨描述 + vivid style | 风格不一致：部分铅笔素描、部分动漫、部分水墨 |
| v2 | 重写为技法导向 anchor + natural style + 强化负面约束 + 具体画家参考 | 5/5 图统一为水墨画风格，通过所有验收标准 |

---

## 色彩系统

### 主色调

| 名称 | 十六进制 | 用途 |
|------|----------|------|
| 墨黑 ink-black | #0a0a0a | 轮廓线、最深阴影 |
| 深墨 ink-deep | #1a1a1a | 大面积墨色 |
| 石墨 ink-gray | #2a2a2a | 次层墨色 |
| 浓烟 stone-gray | #4a4a4a | 中间调 |
| 淡烟 smoke-gray | #6b6b6b | 远景过渡 |
| 云雾 mist-gray | #8a8a8a | 最淡墨色 |
| 宣纸 paper-white | #f8f5f0 | 最亮处、留白 |
| 米纸 paper-cream | #ebe8e0 | 纸本底色 |

### 点缀色

| 名称 | 十六进制 | 传统称谓 | 用途 |
|------|----------|----------|------|
| 朱砂 vermillion | #c73e1d | 朱砂 | 印章、战袍腰带、血迹 |
| 翠竹 jade | #3d5a50 | 石绿 | 山石苔藓、武当服饰 |
| 水墨蓝 indigo | #4a5f6d | 花青 | 天空、水面、文人衣袍 |
| 琥珀 amber | #d4a574 | 赭石 | 皮肤、沙漠、秋叶 |
| 金 gold | #c9a961 | 泥金 | 金阶角色光晕 |
| 银 silver | #b8b8b8 | 银箔 | 银阶角色光晕 |
| 铜 bronze | #cd7f32 | 铜绿 | 铜阶角色光晕 |

### 色彩运用规则

1. **80/20 原则**：80% 墨色（黑白灰），20% 点缀色
2. **金阶角色**：允许更多金色光晕，背景可有淡金渲染
3. **银阶角色**：银灰色调为主，偶有寒蓝点缀
4. **铜阶角色**：暖褐色调，质朴感
5. **点缀色绝不相邻**：朱砂与翠竹不同时大面积出现

---

## 人物立绘规范

### 构图

- **画幅**：正方形 1024×1024px
- **站姿构图**：人物占画面 60-75% 高度
- **视角**：正面偏侧（3/4 侧面），略微仰角增加英雄气概
- **留白**：画面上方和右侧保留充足留白（负空间为水墨精髓）
- **背景**：极简化处理，一两笔意象化山石或竹林，绝不写实背景

### 笔触要求

- **线条**：铁线描为主，人物轮廓线有力、肯定
- **衣纹**：飘带用高古游丝描，铠甲用钉头鼠尾描
- **面部**：工笔细腻，五官精确但留有意境
- **须发**：浓墨飞白，不拘一格

### 武器道具

- **佩剑/刀**：器形简练，墨色深重，可有银色反光线
- **印章**：人物一角可有朱砂印章感的装饰

### 品阶气质对应

| 品阶 | 气质关键词 | 色调倾向 | 背景元素 |
|------|-----------|---------|---------|
| 金（Gold） | 传奇·绝世·史诗感 | 暖金光晕 | 苍松/危崖/烟云 |
| 银（Silver） | 英雄·干练·风流 | 冷银光芒 | 竹林/月光/寒江 |
| 铜（Bronze） | 市井·豪迈·真实 | 暖棕质朴 | 茅舍/山路/野花 |

---

## 角色视觉档案

### 核心角色

#### 老黄（剑九黄）— 金阶·剑客
- **外貌**：六旬老人，须发皆白，沧桑中见神威
- **服饰**：破旧北凉灰布长袍，腰间悬挂古剑
- **气质**：蛰伏的绝世高手，平静如深渊
- **特征**：右手持剑姿势、衣袖破旧
- **色彩重点**：灰白发须、深灰长袍、剑光银线

#### 姜泥 — 金阶·双刀客
- **外貌**：二十岁左右的女子，眼神坚毅含仇恨
- **服饰**：西楚武士装束，双腰悬大凉龙雀刀
- **气质**：亡国公主的决绝，复仇火焰压抑在心
- **特征**：双刀交叉于腰间，发髻精致但不失武者气
- **色彩重点**：深色武士服、刀柄朱砂红

#### 徐脂虎 — 银阶·谋士
- **外貌**：三十岁左右，端庄干练的北凉女性
- **服饰**：简洁北凉官服，发型整齐
- **气质**：果决精明，管家气质，胸有成竹
- **特征**：双手交叠姿势，衣领北凉样式
- **色彩重点**：深蓝北凉官服，银阶光晕

#### 李淳罡 — 金阶·剑仙
- **外貌**：仙风道骨的中年男子，飘飘欲仙
- **服饰**：两袖青衫，腰悬两把青蛇剑
- **气质**：天下第一剑客，漫不经心却压迫感十足
- **特征**：两袖飘动、剑仙风范、淡淡笑意
- **色彩重点**：青色衣袍（翠竹色）、双剑银光

#### 温华 — 铜阶·游侠
- **外貌**：二十岁出头的普通青年，相貌平凡但眼神真诚
- **服饰**：江湖游侠普通布衣，略显寒酸
- **气质**：义气少年，真挚友情
- **特征**：短刀别腰，普通布衣
- **色彩重点**：棕褐布衣，铜阶质朴光

---

## 场景插图规范

### 事件插图（Event Scene）
- **画幅**：横向 1792×1024px（DALL-E 3 landscape 模式）
- **构图**：三分法，主体位于左侧或中间三分之一
- **氛围**：配合事件情节，可以更写实但仍保持水墨基调
- **元素**：可包含建筑、人物侧影、自然景观

### 背景图（Background）
- **画幅**：横向 1792×1024px
- **风格**：纯粹水墨山水，无人物
- **层次**：近景/中景/远景三层，大量留白
- **场景库**：北凉边塞、中原庙堂、江南水乡、西蜀险峰、北莽草原

---

## Prompt 工程最佳实践

### DALL-E 3 风格一致性策略

1. **固定风格锚定**：每个 prompt 以相同的 Style Anchor 开头
2. **负面提示内化**：在描述中明确排除（"avoid anime style, no 3D rendering"）
3. **参照大师指定**：中国北宋山水画、《清明上河图》局部、吴昌硕、任伯年人物
4. **细节堆叠**：越具体越好，包括材质、光线、笔触特征
5. **构图指令**：明确指出人物位置、视角、留白方向

### Prompt 质量检查清单

- [ ] 包含 Style Anchor 前缀
- [ ] 指定角色具体外貌特征（年龄、发型、表情）
- [ ] 指定服饰和武器细节
- [ ] 指定品阶对应气质关键词
- [ ] 包含构图指令（视角、留白方向）
- [ ] 包含负面约束（避免日漫、3D等）
- [ ] 指定色彩重点

### 常用 Prompt 片段库

**笔触技法描述**：
- "executed in 铁线描 (iron wire brushwork) with 飞白 (flying white) ink strokes"
- "visible paper texture with ink bleeding at edges (洇墨效果)"
- "bold ink wash background transitioning to fine line work on the figure"

**光线描述**：
- "backlit by soft diffused light through rice paper screen"
- "golden hour side lighting casting ink-black shadow"
- "moonlight on snow giving silver luminescence"

**背景处理**：
- "minimal 留白 (negative space) background, suggesting rather than stating the landscape"
- "misty mountain silhouette as abstract ink wash forms in background"

---

## 生成质量标准

### 必须达到的标准

1. 明确的水墨画质感（笔触、渗墨、宣纸纹理）
2. 东方人物造型（非西方化面孔）
3. 符合角色描述的服饰和武器
4. 适当的品阶气质差异
5. 色调一致性（墨色主调+品阶点缀）

### 重新生成的触发条件

1. 出现明显日漫风格
2. 人物面孔明显西化
3. 色彩过于鲜艳失去水墨气质
4. 构图比例严重失调
5. 重要特征缺失（如老黄的白发、姜泥的双刀）
