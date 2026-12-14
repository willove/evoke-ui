# Evoke UI — 默认外观规格

> 唯一事实标准（对齐姊妹库 DESIGN.md 惯例）。批 2–5 组件精修与批 8 组件映射章以本章为准。
> 内部调研记录仍在（被 .gitignore 的）DESIGN.md；本文件只承载默认外观规格与对外口径。

## 四、默认外观档 · 语言章

> 2026-12-11 定调：方向 D1「紫灰壳营销变体」经 specimen 出图后用户拍板定为默认外观；
> 其余四个方向（d2-cold 电光蓝 / d2-warm 焦糖 / d3 编辑部级 / d4 暖调亲和）转为**色系组切换预设**，
> 挂进现有运行时换色体系（EvConfigProvider / useThemeConfig）。specimen 与出图存
> docs-web/specs/prototype/（tokens/*.css 为各方向决定性令牌）。

### A.1 基调

淡紫灰画布上的官网语言：紫 primary 做链接/焦点/选中，石墨做 CTA 与主行动，近中性文字三级，
轻边界，粉彩体系保留但整体转紫灰调。承接原语言里验证过的东西：15px 正文 / 1.7 行高 /
细字重展示标题（weight 400 大标题 + 负字距）/ hero 光带结构 / 弹性微交互 / 滚动叙事。

### A.2 决定性令牌（明暗两套，值即 tokens/d1.css）

| 组 | 亮 | 暗 |
| --- | --- | --- |
| primary（链接/焦点/选中） | `#5a5bdc`（ramp light-3→9 与 dark-2、rgb 游标随动） | `#8b8cf0` |
| CTA / 石墨（--ev-color-ink 承载） | `#1c1c1e`（is-dark 按钮即 CTA 形态） | `#eaeaf0` |
| 文字三级 | `#1a1a1c` / `#52525a` / `#95959b` | `#f0f0f4` / `#a5a5b0` / 次级随墨 |
| 画布 | page `#ffffff` · soft `#f2f1f7` · muted `#f7f6fa` · hero 光带紫灰 | `#131316` / `#1a1a20` / `#17171c` |
| 粉彩 | cream/blue/mint/pink/lime 五槽转淡紫灰调 | 暗色五槽成对 |
| 边界三级 | `#ececf1` / `#f2f2f6` / `#d2d5df` | 成对 |

### A.3 色系组切换预设

d2-cold（电光蓝 #2563eb）/ d2-warm（焦糖 #c2410c）/ d3（编辑部级 #c2410c 单点 + 纸感）/
d4（暖调亲和 #b45309 + 圆角整档上调）四组以**氛围预设**进入预设体系：每组含 primary 及 ramp、
语义四色、画布组、粉彩组、边界组；切换经 useThemeConfig / EvConfigProvider（JS 层，随点名表走）。
D4 的圆角整档上调是唯一动设计层令牌的预设。四组预设的取值源 = prototype/tokens/*.css。

### A.4 落地机制（批 1 起）

- 门控写法二：默认外观缺省进 tokens.css 的 `:root` / `html.dark`（加载序在 variables.css 之后）；
  旧外观 `html.ev-old-theme` / `html.ev-old-theme.dark` 恢复；消费方 `:root` 覆盖继续有效
- 组件级覆盖与新令牌用 `:where(html:not(.ev-old-theme))`（特异性 0，实测组件层可行）
- 令牌命名守卫：组件只用 `--ev-*` 前缀，不跨库引用（`scripts/check-token-rule.mjs`）
- 系列八槽：默认外观下图表槽 1 保持回读主色（D1 与紫 primary 同源，全绑与否批 1 按此定）

### A.5 四族成员名单（批 3–6 精修范围）

- **批 2 控件与行动件 17**：button / icon / icon-button / tag / badge / keycap / avatar(+group) /
  input / textarea / select / field / otp-input / switch-comp / slider / tabs / search-box /
  ai-prompt-box
- **批 3 面与容器 16**：container / section / card / bento / comparison-table / pricing-card /
  article-card / profile-card / statistic / hero / feature-grid / faq / footer / nav-bar / navbar /
  logo-cloud
- **批 4 转化件 11**：cta / exec-card / contact-form / newsletter / modal / alert / audio /
  carousel / marquee / quote / border-beam
- **批 5 内容媒体件 11**：article / code-block / markdown / markdown-editor / image-preview /
  image-wall / video / waterfall / timeline / icon-grid / scroll-scene
- **批 6 移动与主题件 6**：action-sheet / tabbar(+item) / pull-refresh / load-more / theme-toggle /
  config-provider

差额说明：注册表 63 导出名中 EvTabbarItem 与 EvAvatarGroup 与宿主组件同目录，不占批次数；
名单按目录名书写（switch-comp 的导出名是 EvSwitch，同理 tabbar→EvTabbar）；
61 目录 = 17+16+11+11+6。

### A.6 组件映射（批 2–7 精修总账）

- **令牌层**：默认外观缺省经 tokens.css 流通全部 61 组件（写法二门控）；暗色块 33 项（primary 全 ramp
  反向 / 边界四件 / fill / 文字三级 / ink 系），消费方 :root 覆盖不受影响
- **门控精修清单**：button 与 icon-button 石墨 CTA hover（亮色 ink 调亮一档、暗色底白字翻深）、
  badge 底色随语义 danger 令牌、comparison-table 暗色色板白内描、modal/carousel/image-preview/
  waterfall/action-sheet 遮罩与图注渐变转石墨调、icon-button 禁用态 hover 与 button 对齐
- **旧观感恢复**：html.ev-old-theme(.dark) 逐令牌恢复 variables.css 取值（守卫①逐令牌相等、
  守卫⑥取值源同步），ink 系恢复经恢复亮块文件序达成；`?old=1` 预览钩子在文档站 Layout
- **保留有据的字面量**：featured 石墨渐变（双观感通用）、mac 红黄绿圆点、mask 亮度遮罩、白字
  固定配对；色板预设六色为切换选项（Azure/Violet/Emerald/Amber/Rose/Ink），值不变名换
- **口径**：61 组件（17+16+11+11+6，见 A.5）；色系组预设 5 档（默认+四 mood）
