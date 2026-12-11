# Evoke UI — NG（1.0 默认外观）规格

> 唯一事实标准（对齐姊妹库 DESIGN.md 惯例）。批 2–5 组件精修与批 8 组件映射章以本章为准。
> 内部调研记录仍在（被 .gitignore 的）DESIGN.md；本文件只承载 NG 规格与对外口径。

## 四、NG 档（1.0 默认外观）· 语言章

> 2026-12-12 定调：方向 D1「紫灰壳营销变体」经 specimen 出图后用户拍板定为 NG 默认；
> 其余四个方向（d2-cold 电光蓝 / d2-warm 焦糖 / d3 编辑部级 / d4 暖调亲和）转为**色系组切换预设**，
> 挂进现有运行时换色体系（EvConfigProvider / useThemeConfig）。specimen 与出图存
> docs-web/ng/prototype/（tokens/*.css 为各方向决定性令牌）。

### NG.1 基调

淡紫灰画布上的官网语言：紫 primary 做链接/焦点/选中，石墨做 CTA 与主行动，近中性文字三级，
轻边界，粉彩体系保留但整体转紫灰调。承接原语言里验证过的东西：15px 正文 / 1.7 行高 /
细字重展示标题（weight 400 大标题 + 负字距）/ hero 光带结构 / 弹性微交互 / 滚动叙事。

### NG.2 决定性令牌（明暗两套，值即 tokens/d1.css）

| 组 | 亮 | 暗 |
| --- | --- | --- |
| primary（链接/焦点/选中） | `#5a5bdc`（ramp light-3→9 与 dark-2、rgb 游标随动） | `#8b8cf0` |
| CTA / 石墨（--ev-color-ink 承载） | `#1c1c1e`（is-dark 按钮即 CTA 形态） | `#eaeaf0` |
| 文字三级 | `#1a1a1c` / `#52525a` / `#95959b` | `#f0f0f4` / `#a5a5b0` / 次级随墨 |
| 画布 | page `#ffffff` · soft `#f2f1f7` · muted `#f7f6fa` · hero 光带紫灰 | `#131316` / `#1a1a20` / `#17171c` |
| 粉彩 | cream/blue/mint/pink/lime 五槽转淡紫灰调 | 暗色五槽成对 |
| 边界三级 | `#ececf1` / `#f2f2f6` / `#d2d5df` | 成对 |

### NG.3 色系组切换预设

d2-cold（电光蓝 #2563eb）/ d2-warm（焦糖 #c2410c）/ d3（编辑部级 #c2410c 单点 + 纸感）/
d4（暖调亲和 #b45309 + 圆角整档上调）四组以**氛围预设**进入预设体系：每组含 primary 及 ramp、
语义四色、画布组、粉彩组、边界组；切换经 useThemeConfig / EvConfigProvider（JS 层，随点名表走）。
D4 的圆角整档上调是唯一动设计层令牌的预设。四组预设的取值源 = prototype/tokens/*.css。

### NG.4 落地机制（批 1 起）

- 门控写法二：NG 缺省进 ng-tokens.css 的 `:root` / `html.dark`（加载序在 variables.css 之后）；
  旧外观 `html.ev-old-theme` / `html.ev-old-theme.dark` 恢复；消费方 `:root` 覆盖继续有效
- 组件级覆盖与新令牌用 `:where(html:not(.ev-old-theme))`（特异性 0，实测组件层可行）
- 旧值逐令牌相等校验守卫；组件不直引 --ev-ng-* 守卫
- 系列八槽：NG 下图表槽 1 保持回读主色（D1 与紫 primary 同源，全绑与否批 1 按此定）

### NG.5 四族成员名单（批 3–6 精修范围）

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
