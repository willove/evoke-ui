# evoke-charts NG 设计

> NG 档让图表在 Evoke Business UI 1.0 的默认外观里不写配置就是对的；离开业务库，一个 `palette: 'ng'` 取到同一套数据色。
>
> 本文是设计方案。颜色与像素的取值以 `packages/evoke-charts/DESIGN.md` 的「NG 档」一章为准，那一章在迁移的第 0 批写入。已经定下的事见 [requirements.md 的 8.1 节](./requirements.md#_8-1-已定-不再讨论)。

下文路径都相对仓库根目录。图表库的源码路径省略前缀 `packages/evoke-charts/`，业务库的源码路径省略前缀 `packages/evoke-business-ui/`。`src/`、`scripts/`、`test/` 开头的路径两个库都有，按所在句子点名的库取。`docs/` 是业务文档站，`docs-charts/` 是图表文档站，`examples/` 是示例工程。

## 1. NG 档的组成

| 项 | 浅色 | 暗色 | 怎么生效 | 状态 |
| --- | --- | --- | --- | --- |
| 数据色 8 槽 | 见 2.1 | 见 2.1 | 业务库 NG 外观下靠变量绑定（第 4 节）；任何宿主下靠 `palette: 'ng'`（第 5 节） | <span style="white-space: nowrap">已实现</span> |
| 网格色 | `#E6E6EC` | `#2D2D32` | 浅色靠绑定；暗色已经由适配层映射到同一档 | <span style="white-space: nowrap">已实现</span> |
| 轴、文字、背景、描边 | 见第 3 节 | 见第 3 节 | 适配层已经映射，不改 | 已有 |
| 常规图的留白、线宽、字号 | 见第 3 节 | 同左 | 现有缺省，不改 | 已有 |
| 挂件图的留白、刻度数、网格样式 | 见第 6 节 | 同左 | `ngWidgetOptions` | <span style="white-space: nowrap">已实现</span> |
| tooltip 的描边、圆角、阴影 | 不描边、8px、面板投影 | 不描边、8px、面板投影 | 图表库加钩子类 `ec-tooltip`，业务库按类名覆写 | <span style="white-space: nowrap">已实现</span> |

## 2. 色板

### 2.1 八槽

| 槽 | 名称 | 浅色 | 暗色 | 色相 | NG 令牌 | 令牌现状 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 紫 | `#5A5BDC` | `#7C7CF2` | 240° | `--eb-ng-chart-1` | 已有，值不变 |
| 2 | 橙 | `#F28A2E` | `#F59A4A` | 28° | `--eb-ng-chart-2` | 已有，值不变 |
| 3 | 青 | `#11A4BC` | `#2FB6CC` | 188° | `--eb-ng-chart-3` | 改值，原为 `#F27822` / `#F59A4A` |
| 4 | 品红 | `#C73CCB` | `#CF5FDF` | 298° | `--eb-ng-chart-4` | 新增 |
| 5 | 蓝 | `#3D8EE0` | `#6AA8EC` | 210° | `--eb-ng-chart-5` | 新增 |
| 6 | 黄绿 | `#7FAE2B` | `#A9D25E` | 82° | `--eb-ng-chart-6` | 新增 |
| 7 | 浅玫粉 | `#EC7FA3` | `#F8A6C0` | 340° | `--eb-ng-chart-7` | 新增 |
| 8 | 石板灰 | `#8A909B` | `#9BA2AE` | 219°，饱和度 8% | `--eb-ng-chart-8` | 新增 |

取值顺序就是槽位顺序。第 8 槽饱和度低于 20%，按 DESIGN.md §2.1 豁免色相差检查。

### 2.2 验收实测

2026-12-09 实算。色相与明暗按 `test/palettes.test.js:7-32` 的算法；色差为 CIELAB ΔE76（D65，sRGB 先解码），对比度按 WCAG 相对亮度：

| 检查 | 结果 |
| --- | --- |
| 相邻色相差 ≥ 30° | 最小 88.1°（第 4 槽到第 5 槽） |
| 暗色同色相，偏差 ≤ 8° | 最大 5.8°（第 4 槽） |
| 暗色比浅色亮 | 8 槽都是，明度提升 7–17 个百分点 |
| 全部两两之间的最小色差（CIELAB ΔE76） | 浅色 30.7，暗色 31.1；现有 7 套的范围是浅色 11.1–29.5、暗色 10.7–31.3 |
| 前 4 个系列之间的最小色差 | 浅色 39.7，暗色 34.1 |
| 浅色对白底的最低对比度 | 2.49:1，在橙槽；现有缺省色板的最低值是 1.72:1 |
| 第 3–8 槽与 NG 成功、警示、危险三色的最小色差 | 浅色 33.7、暗色 37.9 |

### 2.3 与状态色的关系

- 第 2 槽和警示色同色：明色下 CIELAB 色差 6.2，暗色下两者同为 `#F59A4A`（`src/styles/ng-tokens.css:289`、`:295`）。两个都是已发布的取值，不改。文档里写明：橙色系列只表示第 2 个数据系列，不用来表达警示。
- 色板不设纯绿和正红。150° 与 353° 两段留给成功色和危险色（`src/styles/ng-tokens.css:43-48`、`:287-292`）。绿系用 188° 的青和 82° 的黄绿，红系用 298° 的品红和 340° 的浅玫粉。
- 挂件里不超过 3 条序列时，图上只有紫、橙、青三种彩色，符合 NG 的「同屏彩色种类 ≤ 3」（`docs/ng/design.md:68`）。

### 2.4 配色以色系为准

图表的配色取一套色系，不以所在页面其余元素的颜色为约束。类目多的图（比如四段环形图）按槽位顺序取到第 4 槽及以后，会超出 2.3 第三条的彩色数限制，这是允许的。不为迁就页面上的其他颜色手选槽位。

要换一套，有三种写法，优先级从高到低：

- `theme.colors`：逐槽自定。
- `palette`：填一个内置色系的 id，整图固定成该色系，现有 7 套加 `ng` 共 8 套，注册表在 `src/palettes.js`。
- 都不写：跟随宿主。业务库 NG 外观下取到绑定（第 4 节），其他宿主下取内置缺省色板。

### 2.5 为什么是这八个色相

- 紫、橙是 NG 已发布的两个数据色，示例页在读，作为第 1、2 槽不动。
- 150°（成功）、353°（危险）两段不能用，240°、28° 已被占用。剩下的色相里挑彼此拉开、又能覆盖整个色环的五个，再加一个中性槽收尾。
- 试过并被排除的：再放一个绿（贴着成功色的色相段，色差过小）、再放一个玫红（贴着危险色，色差过小）、在末尾再放一个蓝（与石板灰的色相过近，暗色下分不清）。

## 3. 结构色与像素缺省值

下表是 NG 档的缺省值。「怎么生效」一栏里，适配层指业务库 `src/styles/variables.css:318-340` 的映射，它的取值在 NG 外观下由 `src/styles/ng-tokens.css:125-231` 换成 NG 的值。

| 项 | 缺省值 | 代码位置 | 怎么生效 |
| --- | --- | --- | --- |
| 画布底色 | 浅 `#FFFFFF`，暗 `#222124` | `src/renderer/index.js:125-126`、`src/renderer/core.js:544,553` | 适配层 |
| 网格线 | 1px。浅 `#E6E6EC`，暗 `#2D2D32`。常规图是实线；挂件预设里 y 网格是 4/4 虚线 | `src/renderer/core.js:547,556`、`src/renderer/axes.js:89` | 浅色靠绑定，暗色靠适配层 |
| 轴线 | x 基线与 y 轴线各 1px。浅 `#E4E4E9`，暗 `#2D2D32` | `src/renderer/axes.js:28-38,123-131,199-207`、`src/renderer/core.js:548,557` | 适配层；挂件预设关掉 y 轴线 |
| 刻度短横 | y 轴 6px，x 轴 5px，颜色同网格线 | `src/renderer/axes.js:41,114-120` | 现有缺省 |
| 轴文字 | 12px，常规字重。浅 `#6B6B71`，暗 `#A6A7AB`。y 标签右对齐，距绘图区 10px；x 标签在基线下方 10px | `src/renderer/axes.js:80,83,156,196` | 适配层 |
| 标题 | 13px、字重 600，主文字色，浅 `#1A1A1C`、暗 `#F5F5F6`；副标题 11px，次文字色 | `src/renderer/legend.js:12,17` | 适配层 |
| 图例 | 文字 12px、次文字色；图标 12×3px、圆角 1.5px；行高 20px，项间距 12px；缺省在底部 | `src/renderer/legend.js:5-6,205,223,228` | 现有缺省 |
| 线宽 | 折线、面积、迷你图 1.5px，悬浮时线宽不变；数据点描边与悬浮圆环 2px | `src/renderer/charts-basic.js:213,235,253`、`src/renderer/charts-special.js:388,430` | 现有缺省 |
| 柱 | 宽度占组宽的 80%。圆角：分组柱 2px，单系列柱与条形 4px | `src/renderer/charts-basic.js:301,308,396,486` | 现有缺省 |
| 数据点 | 缺省不画；悬浮时画空心圆环，半径 4.5px，环宽 2px | DESIGN.md §3 | 现有缺省 |
| 留白，常规图 | 上 18、右 24、下 46（隐藏 x 轴时 12），左按刻度标签宽度自适应，范围 40–140 | `src/renderer/core.js:478-481` | 现有缺省 |
| 留白，挂件 | 上 8、右 16、下 24、左 28 | 第 6 节 | 挂件预设 |
| 刻度密度，常规图 | 每档至少 24px 高，按绘图区高度自适应，最多 5 档 | `src/renderer/axes.js:56-58` | 现有缺省 |
| 刻度密度，挂件 | y 轴 3 档 | 第 6 节 | 挂件预设 |
| 面积填充 | 渐变，系列色 25% 到 2%；堆叠面积的顶层 33% | `src/renderer/charts-basic.js:195-196` | 现有缺省 |
| 悬浮高亮带与准线 | 高亮带用主色，浅色 6%、暗色 12%；准线用主色，浅色 50%、暗色 55% | `src/renderer/core.js:538-541,549-550,558-559` | 随 `--ev-color-primary-rgb` |
| tooltip | 底色浅 `#FFFFFF`、暗 `#222124`。内边距 9×12px，字号 13px，行高 1.6，标题 12px，离光标 12px。描边、圆角、阴影见第 7 节 | `src/chart.vue:2633-2650`、`src/interactions.js:16-21` | 尺寸与位置是现有缺省；描边、圆角、阴影靠钩子类加业务库覆写 |
| 画布字体 | `Inter, sans-serif` | `src/renderer/axes.js:80` | 现有缺省 |

系列色的令牌值必须是 6 位 hex：渲染器用字符串拼接透明度（`color + "40"`，`src/renderer/charts-basic.js:195-196`），换成 `rgb()` 写法会拼出无效颜色。

## 4. 在业务库 NG 外观下生效：变量绑定

### 4.1 要加的规则

都在 `src/styles/ng-tokens.css` 里。

`:root` 的「数据图形」段（现 `:50-55`）：

```css
  --eb-ng-chart-3: #11a4bc; /* 改值，原 #f27822 */
  --eb-ng-chart-4: #c73ccb;
  --eb-ng-chart-5: #3d8ee0;
  --eb-ng-chart-6: #7fae2b;
  --eb-ng-chart-7: #ec7fa3;
  --eb-ng-chart-8: #8a909b;
```

`html.dark` 段（现 `:271-275`）：

```css
  --eb-ng-chart-3: #2fb6cc; /* 改值，原 #f59a4a */
  --eb-ng-chart-4: #cf5fdf;
  --eb-ng-chart-5: #6aa8ec;
  --eb-ng-chart-6: #a9d25e;
  --eb-ng-chart-7: #f8a6c0;
  --eb-ng-chart-8: #9ba2ae;
```

绑定规则，加在 `html:not(.eb-old-theme)` 主段（`:120-226`）之后：

```css
/* 图表：系列色 8 槽。选择器包在 :where() 里，不带特异性，
   运行时换色注入的规则与内联样式都排在它前面 */
:where(html:not(.eb-old-theme)) {
  --ev-color-series-1: var(--eb-ng-chart-1);
  --ev-color-series-2: var(--eb-ng-chart-2);
  --ev-color-series-3: var(--eb-ng-chart-3);
  --ev-color-series-4: var(--eb-ng-chart-4);
  --ev-color-series-5: var(--eb-ng-chart-5);
  --ev-color-series-6: var(--eb-ng-chart-6);
  --ev-color-series-7: var(--eb-ng-chart-7);
  --ev-color-series-8: var(--eb-ng-chart-8);
}

/* 图表：浅色网格线 */
html:not(.eb-old-theme) {
  --ev-border-color-light: var(--eb-ng-chart-grid);
}
```

业务库里 hex 写小写，与该文件现有写法一致；色系注册表里写大写。两处比相等时不分大小写。

### 4.2 层叠与优先级

- 系列色的绑定包在 `:where()` 里，原因在运行时换色：`applySeriesPalette({ light, dark })` 往 `<head>` 注入一张样式表，浅色写在 `:root` 上（`src/palette.js:89-96`）。绑定如果写成 `html:not(.eb-old-theme)`，特异性高于 `:root`，浅色模式下注入的色板会被绑定盖住。包进 `:where()` 后绑定的特异性是 0，任何直接写在元素上的声明都排在它前面。
- 网格色的绑定要盖过业务库 `src/styles/variables.css:335` 的 `:root` 映射，所以用 `html:not(.eb-old-theme)`。
- 运行时换色的四条路径都在绑定之上。`setSeriesPalette` 与 `applySeriesPalette` 的数组形态写内联样式（`src/utils/theme.ts:199-218`、`src/palette.js:79-87`）；对象形态注入样式表；`<eb-config-provider :series>` 走 `setSeriesPalette`（`src/components/config-provider/index.vue:77-80`）。
- 清除之后回到绑定值，不再是内置色板。`src/utils/theme.ts:220-222` 的注释写的是「回到内置成套色板」，在 NG 外观下这句要改成「回到样式表里的取值」。
- 完整的取值顺序：`series[].color` > `theme.colors` > `palette` > 运行时注入 > 样式表里的槽位（NG 绑定或使用方自己的样式）> 内置缺省槽。

### 4.3 旧外观退出

`<html>` 带 `eb-old-theme` 时，4.1 的两个选择器都不命中：

- 8 个系列色变量没有定义，图表回落内置色板（`src/types.js:64-71`）。
- `--ev-border-color-light` 回到业务库 `src/styles/variables.css:335` 的映射。
- `--eb-ng-chart-3` 到 `--eb-ng-chart-8` 仍然有定义，但旧外观下没有规则读它们。

### 4.4 要满足的现有检查

- 业务库 `scripts/check-token-rule.mjs:70-71`：源码里的 `--ev-*` 只放行单行映射，含 `--ev-color-series-` 的行另行放行（`:51`）。4.1 的每一行都满足。
- 令牌检查按整行文本匹配，不区分注释。注释里出现 `--ev-` 字样又不成映射，会被判违规。4.1 的注释里不写令牌名。
- `test/ng-contract.test.js:158-162`：`ng-tokens.css` 里改写 `--eb-*` 基础令牌的规则只能出现在 `html:not(.eb-old-theme)` 下。新增的规则只声明 `--ev-*`，不受这条约束。
- `scripts/ng/lib.mjs:117-121`：注册表条目引用的令牌必须已经定义。`EbChart` 条目（`ng/components.json:217`）的令牌清单改成 `--eb-ng-chart-1` 到 `--eb-ng-chart-8`、`--eb-ng-chart-grid`、`--eb-ng-text-secondary`。改完跑 `pnpm ng:docs`，重新生成 `docs/ng/generated/components.md`。

## 5. 在任何宿主下生效：色系 ng

### 5.1 注册表条目

追加在 `src/palettes.js` 数组的末尾（`:57` 的 `];` 之前）：

```js
{
  id: "ng",
  name: "NG",
  scene: "Evoke Business UI 1.0 默认外观配套：紫与橙打头，挂件与看板里的图表用",
  light: ["#5A5BDC", "#F28A2E", "#11A4BC", "#C73CCB", "#3D8EE0", "#7FAE2B", "#EC7FA3", "#8A909B"],
  dark: ["#7C7CF2", "#F59A4A", "#2FB6CC", "#CF5FDF", "#6AA8EC", "#A9D25E", "#F8A6C0", "#9BA2AE"],
},
```

- 色系只管系列色。注册表的条目只有 `light`、`dark` 两个数组，`getTheme` 拿到色系后只换系列色（`src/renderer/core.js:534-543`、`:552`），网格、文字、标题仍随宿主。
- schema 不用手改。二维的 `palette` 枚举由注册表派生（`src/schema.js:158`），三维的也是（`src/3d/palette.js:12`、`src/3d/schema.js:66`）。
- 文档站的色系页遍历注册表生成试色按钮与总览（`docs-charts/guide/palette.md:35`、`:51`），新色系自动出现。

### 5.2 独立使用时的接入样式

只用图表库、又想要完整的 NG 档（网格色、文字色一起换）时，把下面这段放进自己的全局样式。它就是 4.1 的绑定加上适配层里对应的几项，取值相同。

```css
:root {
  --ev-color-primary: #5a5bdc;
  --ev-color-primary-rgb: 90, 91, 220;
  --ev-bg-color: #ffffff;
  --ev-bg-color-overlay: #ffffff;
  --ev-text-color-primary: #1a1a1c;
  --ev-text-color-secondary: #6b6b71;
  --ev-border-color: #e4e4e9;
  --ev-border-color-light: #e6e6ec;
  --ev-color-series-1: #5a5bdc;
  --ev-color-series-2: #f28a2e;
  --ev-color-series-3: #11a4bc;
  --ev-color-series-4: #c73ccb;
  --ev-color-series-5: #3d8ee0;
  --ev-color-series-6: #7fae2b;
  --ev-color-series-7: #ec7fa3;
  --ev-color-series-8: #8a909b;
}

html.dark {
  --ev-color-primary: #7c7cf2;
  --ev-color-primary-rgb: 124, 124, 242;
  --ev-bg-color: #222124;
  --ev-bg-color-overlay: #222124;
  --ev-text-color-primary: #f5f5f6;
  --ev-text-color-secondary: #a6a7ab;
  --ev-border-color: #2d2d32;
  --ev-border-color-dark: #2d2d32;
  --ev-color-series-1: #7c7cf2;
  --ev-color-series-2: #f59a4a;
  --ev-color-series-3: #2fb6cc;
  --ev-color-series-4: #cf5fdf;
  --ev-color-series-5: #6aa8ec;
  --ev-color-series-6: #a9d25e;
  --ev-color-series-7: #f8a6c0;
  --ev-color-series-8: #9ba2ae;
}
```

这段直接写在 `:root` 上，不需要 `:where()`：独立使用时没有适配层那组 `:root` 规则要压，运行时注入的样式表排在它之后。暗色段不写 `--ev-border-color-light`，因为图表在暗色下读的网格色是 `--ev-border-color`。

tooltip 的写法见 7.4。

## 6. 挂件预设 ngWidgetOptions

### 6.1 接口

```js
import { ngWidgetOptions } from '@wil-works/evoke-charts'

const options = ngWidgetOptions({
  type: 'line',
  labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  series: [{ name: '成交额', data: [320, 356, 401, 388, 520, 560, 610] }],
})
```

新文件 `src/presets.js`，从 `src/index.js` 导出，放在导出清单里「内置色系」一组之后。

### 6.2 合并规则

1. 返回新对象，入参不被修改。
2. 入参给出的键优先。`padding`、`xAxis`、`yAxis`、`legend`、`theme`、`animation` 六个对象逐字段合并：入参的字段盖过预设，预设的其余字段保留。
3. 预设的内容：

```js
{
  padding: { top: 8, right: 16, bottom: 24, left: 28 },
  legend: { show: false },
  animation: { enabled: false },
  theme: { backgroundColor: 'transparent' },
  yAxis: { ticks: 3, axisLine: { show: false }, grid: { style: 'dashed' } },
}
```

4. `type` 是 `horizontal-bar` 时，`yAxis` 那一项写到 `xAxis` 上。它的数值轴是 x 轴（`src/renderer/index.js:252`），`yAxis` 管不到数值刻度。
5. `type` 为 `sparkline` 时不写 `padding`。迷你图缺省四周 6px（`src/renderer/core.js:364-372`），保持不变。
6. 预设里不写 `xAxis`。折线、柱状这类图的 x 轴网格缺省不画（`src/renderer/axes.js:238`），四处手写配置里的 `xAxis: { show: true, grid: { show: false } }` 可以直接删。
7. 不碰 `series`、`palette`、`tooltip`；不读任何 CSS 变量。同样的入参永远得到同样的输出。
8. `type: 'sparkline'` 且入参自带 `padding` 时不删除，按上一条逐字段合并；`horizontal-bar` 入参自带的 `yAxis`（类目轴配置）原样保留，只有预设的轴设置写到 `xAxis`；`padding` 为数字时视为整体覆写。
9. 生成入口 `hint.profile: 'ng-widget'`：生成器按系列数写的图例让位预设（挂件图例关）；pie / doughnut 无轴，只套图例、动画与底色。

`axisLine` 渲染器早就支持（`src/renderer/axes.js:28-38`），但不在 schema 里。随预设一起把 `axisLine`（`show`、`color`、`width`）与 `axisTick`（`show`、`length`）补进 `xAxis`、`yAxis` 的 schema（`src/schema.js:109-139`）。

### 6.3 取值依据

取自现在四处手写配置里出现最多的值：

| 项 | dashboard | crud-list | approval | 挂件组件页 | 预设 |
| --- | --- | --- | --- | --- | --- |
| 上 | 8 | 8 | 8 | 8 | 8 |
| 右 | 20 | 16 | 26 | 16 | 16 |
| 下 | 24 | 24 | 24 | 22 | 24 |
| 左 | 32 | 28 | 28 | 26 | 28 |
| y 轴刻度 | 3 档 | 3 档 | 3 档 | 3 档 | 3 档 |
| y 轴线 | 不画 | 不画 | 不画 | 不画 | 不画 |
| y 网格 | 虚线 | 虚线 | 虚线 | 虚线 | 虚线 |
| 图例 | 关 | 关 | 关 | 关 | 关 |
| 进场动画 | 关 | 关 | 关 | 关 | 关 |
| 底色 | 透明 | 透明 | 透明 | 不设 | 透明 |

进场动画与底色也收进预设。动画四处都关了；底色三个示例页设成透明，挂件组件页没设，取到的是 NG 的面板底色。收进预设后图自己不铺底色，卡片是什么底，图就是什么底。

预设不设轴文字颜色。轴文字取次文字色 `#6B6B71`，由适配层给出；四处手写配置里有三处把它改成了弱文字 `#95959B`，对白底的对比度只有 2.98:1。改用预设后轴文字统一成次文字色，这是定下的变化。

## 7. tooltip

现状：tooltip 的样式写在组件里，描边、圆角、投影是固定值（`src/chart.vue:2639-2641`，暗色在 `:2836-2841`；三维在 `src/3d/chart3d.vue:1066-1079`、`:1149-1154`）。

NG 对浮层的要求：不描边，靠投影和底色浮在页面上（业务库 `src/styles/ng-base.css:430-448`）；圆角跟面板一档，8px，紧凑密度下 6px（`src/styles/ng-tokens.css:80`、`:358`）；投影用面板一级（`:117`、`:307`）。

### 7.1 图表库：钩子类

二维与三维的 tooltip 根元素各加一个固定类 `ec-tooltip`，原有的类名都不动：

- `src/chart.vue:67`：`class="ev-chart__tooltip ec-tooltip"`
- `src/3d/chart3d.vue:69`：`class="ev-chart3d__tooltip ec-tooltip"`

`ec-` 是 tooltip 独用的前缀，现在没有任何包在用（各包的类名前缀是 `eb-` 与 `ev-`）。图表库的令牌检查现在只拦 `ec-chart` / `EcChart`（`scripts/check-token-rule.mjs:52-57`），第 3 批已补全拦截、仅放行 `ec-tooltip`：

- 注释写明：`ev` 是本库唯一命名空间，`ec-tooltip` 是给宿主主题覆写用的钩子类。
- 拦截条件改成：出现 `EcChart`，或出现 `ec-` 开头的类名而它不是 `ec-tooltip`，都判违规。`--ec-*` 令牌照旧拦截。

图表库自己的样式一行不改，不新增 CSS 变量。不写覆写的宿主看到的 tooltip 与 0.7.0 逐项相同。

### 7.2 业务库：覆写规则

加在业务库 `src/styles/ng-base.css` 的浮层一节（现 `:430-448`）：

```css
/* 图表 tooltip：钩子类由图表库提供，不占 ev-* 命名 */
html:not(.eb-old-theme) .ec-tooltip.ec-tooltip {
  border-color: transparent;
  border-radius: var(--eb-ng-radius-panel);
  box-shadow: var(--eb-ng-shadow-panel);
}
```

类名写两遍是为了压过图表库自己的规则，而且不依赖样式表的加载顺序。2026-12-09 在图表文档站上实测（用同特异性的选择器代替钩子类）：

| 选择器 | 特异性 | 结果 |
| --- | --- | --- |
| 图表库浅色规则，scoped：`.ev-chart__tooltip[data-v-…]` | 0,2,0 | 基准：投影 `0 6px 20px rgba(15, 23, 42, 0.12)`，描边取 `--ev-border-color` |
| 图表库暗色规则：`html.dark .ev-chart__tooltip` | 0,2,1 | 压过浅色规则。暗色下投影是 `0 4px 12px rgba(0, 0, 0, 0.3)`，描边取 `--ev-border-color-dark` |
| 覆写只写一遍类名：`html:not(.…) .tooltip` | 0,2,1 | 与暗色规则打平。排在图表样式之前时，暗色下描边与投影被图表自己的规则盖回去 |
| 覆写把类名写两遍：`html:not(.…) .tooltip.tooltip` | 0,3,1 | 明暗都生效，排在图表样式之前也生效 |

`ng-base.css` 里其他覆写规则也是把类名写两遍（`:434-446`），照这个写法。覆写规则天然排在图表库规则之前，暗色下只写一遍类名会被图表库的暗色规则盖回——写两遍是必需，不只是防御（批 3 评审实测：同一张样式表第 148 条对第 2421、2444 条）。

紧凑密度下 `--eb-ng-radius-panel` 已经是 6px（`src/styles/ng-tokens.css:358`），tooltip 的圆角随之变化，不用另写规则。加 `eb-old-theme` 后规则不命中。

### 7.3 这条规则要满足的现有检查

- 业务库令牌检查：规则里没有 `--ev-*`，也没有 `ev-*` 类名（`scripts/check-token-rule.mjs:71`、`:74`）。`var(--eb-ng-radius-panel)` 与 `var(--eb-ng-shadow-panel)` 不带回退值，两个令牌在库内有定义（同文件的规则 5）。
- `test/ng-contract.test.js:153-156`：`ng-base.css` 的每条规则都挂在 `html:not(.eb-old-theme)` 下。

### 7.4 独立使用时

只用图表库、要同样的 tooltip，把 7.2 的规则去掉前缀，令牌换成取值：

```css
.ec-tooltip.ec-tooltip {
  border-color: transparent;
  border-radius: 8px;
  box-shadow: 0 16px 40px rgba(26, 22, 44, 0.14), 0 2px 8px rgba(26, 22, 44, 0.06);
}
html.dark .ec-tooltip.ec-tooltip {
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.32);
}
```

两个投影值取自业务库的面板投影（`src/styles/ng-tokens.css:117`、`:307`）。

### 7.5 不动的部分

内边距 9×12px、字号 13px、行高 1.6、标题 12px、离光标 12px、位置过渡 0.25s、淡入 0.18s（`src/chart.vue:2637-2643`、`:2672-2674`、`src/interactions.js:16-21`）。

## 8. 三维

### 8.1 取色

- 系列色与二维共用一份读取（`src/3d/types.js:9`、`:42-44`）。变量绑定对三维同样生效；`palette: 'ng'` 也自动进三维的枚举。
- 结构色不绑。三维的网格读 `--ev-border-color-lighter`（`src/3d/types.js:121`），业务库适配层没有这个变量，取内置的半透明值；墙面、棱线相同。三维的线叠在有远近深浅的面上，半透明比实色合适（DESIGN.md「三维篇章」§3.2）。

### 8.2 暗色下取错色系的修法

`src/3d/chart3d.vue:196-198` 与 `src/3d/renderer/index.js:145` 取色系时把明暗参数写死成 `undefined` 与 `false`，暗色下拿到的是浅色那一套。实算 `resolveChartPalette('aurora', undefined)`，返回的首槽是 `#3B82F6`，暗色应为 `#60A5FA`。

改法：两处都改成传当前的明暗状态（`isDarkMode()`，来自 `src/3d/core/color.js:232-238`，读的是 `html.dark`）。组件已经在监听明暗切换，`src/3d/chart3d.vue:791-800` 的 MutationObserver 发现 `dark` 类变化后重绘，重绘时重新取色，不用另加触发。

现有测试只覆盖了「给定色值数组时的优先级」（`test/3d-schema-palette.test.js:145-153`），没有覆盖组件在暗色下取哪一套，要补一条。三维文档页里只有 `docs-charts/3d/theme.md:33` 的演示设了色系，该页不在视觉基线里，14 张基线不受影响。

这一处与色系配置在同一批修。

### 8.3 色带

曲面与色标散点的色带缺省取 `classic`（`src/3d/renderer/charts/surface3d.js:36-37`、`scatter3d.js:47-48`），不随色系切换。用 `palette: 'ng'` 画曲面，出现的是蓝色色带。

随色系配置加一条 `ng` 色带，缺省行为不变，要同色系时显式指定：曲面写 `surface: { ramp: 'ng' }`，色标散点写 `scatter: { colorScale: 'ng' }`（两个字段在 `src/3d/schema.js:153`、`:144`）。取值（未经视觉校准）：浅色 `['#EEECFB', '#BCBDF4', '#7F80E6', '#5A5BDC', '#3A3BB8']`，暗色 `['#232358', '#4D4DBD', '#7C7CF2', '#A3A3F6', '#D0D0FB']`，浅色前三档取自 NG 主色色阶的 light-9/7/3，暗色只有第三档取自色阶（`src/styles/ng-tokens.css:126-131`、`:311-317`）。

`src/3d/palette.js:25` 的注释写的是「未指定时随色系联动」，与实现不符，同一批改掉。

## 9. 内容方向一：现代统计图型

### 9.1 清单与取舍

| 图型 | 结论 | 理由 |
| --- | --- | --- |
| 排名变化图 `bump` | 做 | 看板里「排行随时间怎么变」没有对应的图型。数据写法与折线图相同，是三个里成本最低的 |
| 河流图 `streamgraph` | 做 | 看多个系列的构成怎么随时间此消彼长。现有的堆叠面积以 0 为基线，每一层的起伏混在总量变化里 |
| 小提琴图 `violin` | 做 | 箱线图只有五个数，看不出双峰这类形状。它要原始样本，使用面比前两个窄 |
| 山峦图 | 不做 | 信息与小提琴图重复，多层叠压后单层读不准 |
| 蜂群图 | 不做 | 样本一多就挤成实块，布局要两两比较 |
| 平行坐标 | 缓 | 要另一套「每个字段一根轴」的布局和刷选交互，需求还没有验证 |
| 哑铃图 | 不做 | 「两期对比」由排名变化图在两个时期时的形态承担 |
| 帕累托图 | 不做新图型 | 混合图（柱加累计线）已经能表达 |
| 马赛克图、地图、词云 | 不做 | 要外部数据或另一套布局，与看板任务关系小 |

做的先后：排名变化图、河流图、三维堆叠柱林与尺寸通道、小提琴图、三维漏斗。

### 9.2 排名变化图 bump

数据：`labels` 是两个或更多的时期，`series` 每项一条线，`data` 是各时期的指标值。写法与折线图相同。

计算：

- 每个时期按值从大到小排名，值最大的是第 1 名。并列取同一名次（1、2、2、4）。
- 缺失值在那一列没有名次。
- `bump.maxRank` 缺省等于系列数。名次大于它的点不画，线在那里断开。

视觉：

- 线 1.5px，系列色，圆帽圆角，只用直线段。点画实心圆，半径 3px。
- 名次轴在左侧，标签是名次数字，12px、次文字色，第 1 名在最上。每个名次有一条横向网格线。
- x 轴的类目标签与折线图相同。
- `labels` 恰好是 2 个时，在左右两端的点旁标系列名：11px、主文字色，名字左侧一个系列色的圆点。放不下的做 14px 步进下移避让（带上限），仍然放不下就不标；圆点画在点的内侧、文字跟在圆点旁（名侧文字上移 9px、末期侧下移 9px 避开自身线）。`bump.endLabels` 缺省仅两期画，`true` 恒画首末两点，`false` 不画。

交互：悬浮出竖向准线、该列各系列的空心圆环，tooltip 当前行给系列名与数值（名次行随后补）。图例隐藏的系列不重排名次。图例点选、图例悬浮、`emphasis`、键盘巡历都与折线图相同。

不做：平滑曲线（名次是整数位）、面积、多条线的错峰入场。

### 9.3 河流图 streamgraph

数据：`labels` 加 `series`，写法与面积图相同，值应当不小于 0。负值与缺失一样处理：那一层在该处断开，开发模式下在控制台提示一次。

布局：每一列各层自下而上按系列声明的顺序叠放；整列以中线上下对齐，列合计的一半在基线上方、一半在下方。列合计为 0 时该列高度为 0。

视觉：

- 各层填充系列色，浅色下不透明度 80%，暗色下 85%。层间不留缝，不描边。
- `smooth: true` 时用与折线图相同的单调三次插值。
- 只画 x 轴的类目标签，不画数值轴，不画横向网格。
- 留白：上 18、右 24、下 46、左 16。

交互：悬浮出竖向准线；指针所在的那一层保持原样，其余层降到 22%。tooltip 列出该列全部可见系列的数值与占比，占比是该值除以该列合计，保留一位小数。

不做：层序重排（各列的层序会变，层与层会交叉）、负值。

### 9.4 小提琴图 violin

数据：`violinData: [{ label, values }]`，每个类目一组样本。配置 `violin: { box, bandwidth }`，`box` 缺省为 `true`。

计算：

- 每个类目用高斯核估计密度。带宽缺省是 `1.06 × 标准差 × n^(−1/5)`，`bandwidth` 可以覆写。
- 每个类目取 64 个采样点，范围截到该组样本的最小值与最大值。
- 所有类目共用一个宽度比例：密度最大处等于类目槽宽的 40%。

视觉：

- 外形填充系列色 25%，描边 1px 系列色。每个类目占一个色槽。
- 内嵌箱线：箱体从 Q1 到 Q3，宽 12px，填充系列色；中位数是 2px 的主文字色横线；须到最小值与最大值，1px。
- x 轴是类目标签，y 轴是数值轴，都与折线图相同。

退化：样本数少于 3，或标准差为 0 时，不画密度外形，只画箱线。

交互：悬浮命中某个类目时，该外形的描边升到 2px；tooltip 给样本数、中位数、均值、Q1、Q3。

不做：离群点、分组并排、横向形态。

### 9.5 代码落点

- 新文件 `src/renderer/charts-stat.js`，三个图型的布局计算、渲染、命中放在里面，与 `charts-gantt.js` 一个图型一个文件的做法对应。`charts-basic.js` 已经 1432 行，不再往里加。
- `src/renderer/index.js`：导入三个渲染函数，在 `switch`（`:158-384`）里各加一个分支。渲染函数返回与折线图同形的点数组，准线沿用。悬浮高亮带现在只认 `line` 与 `area`（`:389-391`），条件里加上 `bump` 与 `streamgraph`。
- 悬浮时数据点上的空心圆环由各渲染函数自己画，折线图的做法在 `src/renderer/charts-basic.js:246-253`（半径 4.5px，线宽 2px）。
- `src/chart.vue` 的四处：
  - 空态判定（`:170-226`）各加一个分支。
  - 键盘巡历的类型名单 `KEYNAV_TYPES`（`:2033`）加上 `bump` 与 `streamgraph`。
  - 悬浮命中：`bump` 与 `streamgraph` 都是 `labels` 加 `series`，走默认的直角系分支（`:1463-1482`），不用新增。`violin` 没有顶层 `series`，默认分支拿不到系列（`:1467-1468`），要加一个按类目列命中的分支。
  - 图例不用改，走通用分支（`src/renderer/legend.js:114-119`）。
- `violin` 的键盘巡历不在本批次：它的类目来自 `violinData[].label`，巡历现在只读顶层 `labels`（`:2042`）。
- `src/schema.js`：`CHART_TYPES`（`:7-13`）加三个类型，加上 `bump`、`violinData`、`violin` 三个字段。
- `test/type-coverage.test.js` 的 `CASES`（`:60` 起）各加一条。

## 10. 内容方向二：看板配套件

### 10.1 四个配套件

| 配套件 | 内容 | 图形 | 壳 |
| --- | --- | --- | --- |
| KPI 指标卡 | 一个数值、名称、同比或环比，可选一条迷你图 | `sparkline` | `EbStatCard`（`src/components/stat-card/index.vue:59-74`） |
| 排行榜 | 有序列表：名次、名称、数值、涨跌 | `horizontal-bar`，要比较长度时用 | 列表或 `EbDataTable` |
| 进度环 | 一个百分比 | 不用图表 | `EbProgress` 的 `circle` 或 `dashboard` 形态（`src/components/progress/index.vue:59,74`） |
| 迷你趋势卡 | 标题、一个数值、一条走势 | `ngWidgetOptions` 包装的 `line`、`bar` 或 `sparkline` | `EbWidget`，`flush` 让绘图区贴到卡片底缘（`src/components/widget/index.vue:67-68`） |

空态：KPI 指标卡显示「—」，不画迷你图；排行榜给一句说明；迷你趋势卡沿用图表的空态。

### 10.2 两个包的分工

charts 产出：

- 图形本身：迷你趋势图、条形、折线、柱状、面积、排名变化图，以及它们的 tooltip 与键盘巡历。
- 图形在挂件里的缺省，即 `ngWidgetOptions`。

business-ui 产出：

- 卡片壳（`EbWidget`）、数值与涨跌的排版（`EbStatCard`、`EbStatistic`）、进度环（`EbProgress`）、密度与叠纸边。
- 把上面拼起来的配方，放 `ng/recipes/`。

charts 不做带 HTML 排版的指标卡、排行榜列表、进度环组件。business-ui 不做另一套 Canvas 图形。

### 10.3 理由

- 图表组件的模板只有画布、tooltip、空态、加载、错误五块（`src/chart.vue:1-80`），没有卡片排版的职责。做卡片就要带进字体、间距、密度的处理。
- 指标卡的数值翻动在 `useDigitRoll`（`src/components/stat-card/index.vue:55,88-93`），进度环在 `EbProgress`，两者都依赖业务库的变量和组件。图表库的构建禁止引入其他组件库（`packages/evoke-charts/scripts/check-token-rule.mjs:9`）。
- 两个包各做一张指标卡，取值和交互会各走各的。
- 进度环不用 `gauge`。仪表盘的圆心下移 20px、半径留 20px 边距（`src/renderer/charts-advanced.js:187-188`），是为底部开口的表盘准备的，放进 96–128px 的小环里绘图区所剩无几。

## 11. 内容方向三：三维扩展

### 11.1 清单与取舍

| 候选 | 结论 | 理由 |
| --- | --- | --- |
| 堆叠柱林 `bar.stack: true` | 做 | 「类目 × 系列的构成」在三维里没有对应。现在系列只能沿进深并排（`src/3d/renderer/charts/bar3d.js:38-41`） |
| 散点尺寸通道 | 做 | 三维散点现在只有位置和颜色两个通道（`src/3d/renderer/charts/scatter3d.js:36,45-49`） |
| 三维漏斗 `funnel3d` | 做 | 环带的几何在饼图里已经有（`src/3d/renderer/charts/pie3d.js:83,111`），新增图型里它最省 |
| 三维带状面积 | 不做 | 折线图的幕帘已经覆盖（`src/3d/renderer/charts/line3d.js:81-96`） |
| 三维热力瓦片 | 不做 | 曲面图压平后着色即可；三维里本来就不适合精确读数（`docs-charts/3d/index.md:17-20`） |
| 地球、三维地图 | 不做 | 要地理数据，面数超出 Canvas 2D 按深度排序能承受的范围 |
| 三维关系网络 | 不做 | 三维里边的布局、遮挡、拾取成本都高，需求没有验证 |
| 三维 K 线、瀑布 | 不做 | 要精确读数的图不适合三维 |

### 11.2 堆叠柱林

- 配置 `bar: { stack: true }`。
- 同一类目的各可见系列自下而上按声明顺序叠放。进深轴不再按系列分层，柱体占满进深带。
- 层间不留缝。每一层单独可拾取，tooltip 给该层的数值与累计值。
- z 轴量程按各列合计的最大值。进深轴不画系列刻度。
- 入场按类目整根柱生长，同一类目的各层同步。图例仍按系列。

### 11.3 散点尺寸通道

- `scatterData` 的点可以带 `size`。
- `scatter: { sizeRange: [4, 12] }`，单位是像素，这是缺省值。`size` 在它的最小值与最大值之间线性映射到半径。
- 没有 `size` 的点取下限。
- tooltip 带出 `size` 的值。
- 不做尺寸图例；`labels` 加 `series` 的写法不支持尺寸。

### 11.4 三维漏斗

- 数据 `funnelData: [{ label, value }]`，与二维漏斗的字段相同。
- 逐层圆盘自上而下叠放，半径按值等比，层厚相同，层间留 2px。
- 颜色一色到底，按层向背景方向提亮，与二维漏斗同一条规矩（DESIGN.md §3.3）。
- 层名与百分比标在盘沿外侧。
- 悬浮时该层上浮，与三维饼图的上浮相同（DESIGN.md §3.5）。
- 代码落点：`src/3d/types.js:72` 的类型清单、`src/3d/renderer/index.js:26-32` 的建景器表、新文件 `src/3d/renderer/charts/funnel3d.js`、`src/3d/schema.js` 的类型枚举与 `funnelData`。

## 12. AI 面与 MCP 同步清单

| 能力 | schema | 规则 | 示例 | 生成器 | 渲染自检 | 文档导航 |
| --- | --- | --- | --- | --- | --- | --- |
| 色系 `ng` | 自动，由注册表派生 | 不改 | 不加 | 不改 | 不改 | 色系页自动列出，改「七套」的文案 |
| `ng` 色带 | 不改（字段类型是字符串） | 不改 | 不加 | 不改 | 不改 | `/3d/theme.md` 的 id 清单加 `ng` |
| tooltip 钩子类 | 不改 | 不改 | 不加 | 不改 | 不改 | `/ng/` 首页与 `/guide/theme.md` 各一句 |
| 挂件预设 | `xAxis`、`yAxis` 补 `axisLine`、`axisTick` | `SPEC_RULES` 加一条 | 加一条 | 接受 `profile: 'ng-widget'` | 挂件规格下按 320×120 做无头渲染 | `/ng/` 首页 |
| `bump` | 类型枚举，加 `bump` 对象 | 加一条 | 加一条 | 需求带「排名变化」「名次变化」「排行变化」时产出 | 系列超过 12 条时提示 | 「指标与目标」组加一页 |
| `streamgraph` | 类型枚举 | 加一条 | 加一条 | 需求带「河流」时产出 | 有负值时提示 | 「折线与面积」组加一页 |
| `violin` | 类型枚举，加 `violinData`、`violin` | 加一条 | 加一条 | 需求带「小提琴」时产出 | 某组样本少于 3 个时提示 | 「分布与关系」组加一页 |
| 堆叠柱林 | `bar.stack` | `SPEC_RULES_3D` 加一条 | `SPEC_EXAMPLES_3D` 加一条 | 显式三维加堆叠意图时产出 | 走三维 schema 校验 | `/3d/bar3d` 补示例 |
| 尺寸通道 | `scatter.sizeRange`，`scatterData[].size` | `SPEC_RULES_3D` 加一条 | 不加 | 不改 | 不改 | `/3d/scatter3d` 补示例 |
| `funnel3d` | 类型枚举，加 `funnelData` | `SPEC_RULES_3D` 加一条 | `SPEC_EXAMPLES_3D` 加一条 | 显式三维加「漏斗」「转化」时产出 | 走三维 schema 校验 | 三维导航加一页 |

- 生成器的新分支只在需求或提示里出现明确的图型词时触发。不带这些词时，选型与现在一致。
- 每条新示例都要过示例库自一致测试（`test/ai.test.js:195`、`:589`）。
- 规则在 `src/ai/spec.js:249-267` 与 `src/ai/threed.js:176-186`，示例在 `src/ai/examples.js:5-173`。

MCP 在仓库之外。它在 2026-12-06 整包下线（提交 `02e456c`）。下线前的形态是：目录生成器读本仓导航里的 `CHART_NAV`、`GUIDE_NAV`、`EXAMPLES_NAV`、`THREED_NAV`，生成 `data/catalog.json`；各工具从 `@wil-works/evoke-charts/ai` 与 `/3d` 取 schema、校验、生成器，读的是图表包的构建产物。

本仓要做两件事：新页面全部登记进 `docs-charts/.vitepress/theme/meta.js`，并加一条导航覆盖测试保证没有漏网的页面；库外重跑目录生成器（要读 `NG_NAV`）、把对图表包的依赖升到 1.0.0。后一件由用户执行，见迁移计划第 13 批。

## 13. DESIGN.md 改动清单

| 位置 | 改动 | 何时 |
| --- | --- | --- |
| §2.1 内置色系表（`DESIGN.md:55-63`） | 加 `ng` 一行，先标 🔜；`:65-66` 的说明补一句「NG 八槽与业务库的图表令牌逐槽相等」 | 第 0 批写入，第 1 批改成已实现 |
| 文末 | 新增一级章节「NG 档」，小节 NG.1 到 NG.7，内容取自本文第 1 到 8 节。写法照「三维篇章」：一级标题，下面 `##` 小节 | 第 0 批 |
| §3.12 之后 | 加 §3.13 排名变化图、§3.14 河流图、§3.15 小提琴图，内容取自本文 9.2 到 9.4 | 第 7、8、10 批，先于代码 |
| 三维篇章 §3.5 之后 | 加堆叠柱林、尺寸通道、三维漏斗三条细则，内容取自本文 11.2 到 11.4 | 第 9、11 批，先于代码 |
| §14 路线图（`DESIGN.md:528-545`） | 现在最后一行是第 16 行。追加第 17 到 25 行，只列图表库自己的视觉项：17 NG 档标准、18 色系与色带 `ng`、19 tooltip 钩子类、20 挂件预设、21 排名变化图、22 河流图、23 三维堆叠柱林与尺寸通道、24 小提琴图、25 三维漏斗。先标 🔜，做完改 ✅ | 第 0 批起 |
| `docs-charts/guide/design.md`、`docs-charts/3d/design.md` | 站点上的两页设计规范是面向使用方的节选。前者在第 6 批加「NG 档」一小节并链到 `/ng/`；后者随第 9、11 批补细则 | 第 6、9、11 批 |

`:65-66` 现有的写法是「新增或调整色系先改实现表再回填本节」。`ng` 的顺序是先在第 0 批写入并标 🔜，第 1 批实现后核对色值，终态与这句话的要求相同。
