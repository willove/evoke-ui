# 主题与暗色模式

改令牌即改主题。

## 主色

1.0 起默认强调主色为靛蓝 `#5a5bdc`（暗色 `#7c7cf2`），主按钮采用石墨黑；`--eb-color-primary` 附带 5 档浅色与 1 档深色梯度。0.x 的旧版蓝色外观已在 1.1 下线，**没有回退开关**；要恢复旧观感只能改令牌取值。

```css
html {
  --eb-color-primary:         #5a5bdc;
  --eb-color-primary-light-3: #7f80e6;
  --eb-color-primary-light-5: #9d9dee;
  --eb-color-primary-light-7: #bcbdf4;
  --eb-color-primary-light-8: #cdcdf8;
  --eb-color-primary-light-9: #eeecfb;
  --eb-color-primary-dark-2:  #4a4bd0;
}
```

### 方式一：运行时换主色（推荐）

> 交互式预览见[主题定制器](/guide/customizer)：主色 / 语义色 / 密度 / 磨砂即改即见，并生成等效配置代码。

`setPrimaryColor` 一条语句注入全部 7 档梯度 + rgb 三元组；默认外观下图表配色以色系为准，不随主色变化，业务组件跟随重绘：

```js
import { setPrimaryColor } from '@wil-works/evoke-business-ui'

setPrimaryColor('#16a34a')   // 财务绿，其余梯度自动派生
```

**语义色同样可动态配置**——只更新传入的键，其余保持不变：

```js
import { setSemanticColors, EB_THEME_PRESETS } from '@wil-works/evoke-business-ui'

setSemanticColors({ success: '#16a34a', danger: '#dc2626' })
EB_THEME_PRESETS             // 常用预设色板 [{ name, value }]，可直接生成换色选项
```

**暗色自适应**：暗色模式下梯度自动反向派生（light 档向深底混合，与暗色手调梯度同向），
且运行时注入过主题后，`html.dark` 切换会跟随重注入，明暗来回切换不发灰。相关 API：

```js
import {
  resetTheme,        // 移除全部注入的内联令牌，回到样式表默认
  getPrimaryColor,   // 当前运行时主色（未注入返回 null）
  saveThemeConfig,   // 持久化：localStorage 存取 { primary, semantic }
  loadThemeConfig,
  clearThemeConfig,
} from '@wil-works/evoke-business-ui'
```

也可通过 `EbConfigProvider` 声明式配置（卸载时自动恢复默认）；`persist-theme` 开启后
主题跨刷新生效，存档优先于声明式 prop：

```vue
<eb-config-provider theme-color="#16a34a" :semantic="semantic" persist-theme>
  <router-view />
</eb-config-provider>
```

### 方式二：CSS 覆盖

在业务项目全局样式中覆盖梯度变量（hover / active / 浅底等状态色取自梯度档位，需要一并覆盖）：

```css
:root {
  --eb-color-primary: #16a34a;
  --eb-color-primary-light-3: #52ba78;
  /* ... 其余档位 */
}
```

梯度派生算法与默认主题一致（sRGB 线性插值：light-N = 向白混 N×10%，dark-2 = 向黑混 20%），需要自行生成时可用导出的 `generateColorRamp(hex)`。

## 语义色与扩展分类色

四个功能色（success / warning / danger / info）各自带完整梯度与 `-rgb` 三元组；另有 8 个扩展分类色用于标签、徽标与图表多系列：

```css
--eb-color-ext-cyan / teal / violet / magenta / indigo / lime / amber / slate
/* 浅底档自动派生（color-mix）：--eb-color-ext-cyan-light 等 */
```

规范：`-light-3/5` 等浅档只作底色不作前景文字（对比度不足）。

## 设计令牌

`--eb-*` 设计层暴露动效、间距、字号、阴影、焦点环等基础令牌：

| 令牌 | 示例 | 用途 |
| --- | --- | --- |
| `--eb-ease-out` | `cubic-bezier(0.215, 0.61, 0.355, 1)` | 动效缓动 |
| `--eb-duration-base` | `0.2s` | 动效时长 |
| `--eb-space-1` ~ `--eb-space-12` | `4px` ~ `48px` | 间距梯度（4px 网格） |
| `--eb-font-size-xs` ~ `--eb-font-size-3xl` | `12px` ~ `40px` | 字号刻度 |
| `--eb-radius-xs` ~ `--eb-radius-full` | `2px` ~ `9999px` | 圆角刻度 |
| `--eb-shadow-1` ~ `--eb-shadow-5` | 分层阴影 | 浮层 / 卡片投影 |
| `--eb-focus-ring` | `0 0 0 2px ...` | 键盘焦点环 |

### 应用壳侧栏配色

左侧菜单栏的底色、文字、悬停、选中态与边线都由语义令牌集中控制（`styles/tokens.css` 的 `html:root` 浅色与 `html.dark` 暗色分开维护）。`EbAppShell`、`EbAppLayout` 与场景模板默认都吃这组令牌，不在组件根覆盖它们，因此在 `:root` 或任意容器上覆盖即可生效。浅色默认采用「白底侧栏灰突出」：侧栏与顶栏同为白壳，中间只留一条极浅分隔线围住浅灰主画布，选中项用灰底块 + 深色加粗字，不引入第三种底色。

| 令牌 | 浅色默认值 | 暗色默认值 | 用途 |
| --- | --- | --- | --- |
| `--eb-sidebar` / `--eb-sidebar-bg` | `#ffffff`（与顶栏 `--eb-topbar` 同为白壳） | `#212023` | 侧栏容器底色 |
| `--eb-sidebar-text` / `-hover` | `var(--eb-text-secondary)` / `var(--eb-text)` | 自动取暗色文字令牌 | 未选中菜单项文字与悬停文字 |
| `--eb-sidebar-text-active` | `var(--eb-text)`（深色加粗字） | `var(--eb-color-primary)` | 选中项文字与图标 |
| `--eb-sidebar-hover-bg` | `var(--eb-surface-subtle)`（`#f4f5f7` 浅灰 hover） | `var(--eb-surface-hover)` | 未选中项悬停底色 |
| `--eb-sidebar-active-bg` | `var(--eb-surface-active)`（`#ececef` 灰色突出块） | `var(--eb-primary-soft)` | 选中项胶囊底色 |
| `--eb-sidebar-active-shadow` | `none`（平涂灰块） | `none` | 选中块投影 |
| `--eb-sidebar-border` | `var(--eb-border)`（极浅右分隔线，与顶栏底线衔接） | `transparent` | 侧栏右分隔线（纯明度分隔可改回 `transparent`） |

例如想换成「白底侧栏 + 主色柔底紫选中」，在全局样式（于组件库样式之后引入）里写。注意 `--eb-sidebar-active-bg` 等映射令牌定义在 `html:root` 块（权重高于普通 `:root`），覆盖时选择器请同样使用 `html:root`；只改 `--eb-sidebar` 容器底色用普通 `:root` 即可：

```css
html:root {
  --eb-sidebar-active-bg: var(--eb-primary-soft);
  --eb-sidebar-text-active: var(--eb-color-primary);
}
```

分段选择器 `EbSegmented` 的轨道底色由 `--eb-segmented-bg` 控制：浅色默认取 `var(--eb-surface-active)`（`#ececef`），比白卡片与浅灰画布都深一档，避免轨道融进背景只剩白滑块；暗色取 `var(--eb-surface-subtle)`。需要换轨道深浅时同样用 `html:root` 覆盖 `--eb-segmented-bg`。

## 密度切换

数据应用密度三档，作用于控件高度与组件尺寸令牌：

```js
import { setDensity } from '@wil-works/evoke-business-ui'

setDensity('compact')   // compact | default | loose
```

或声明式：

```vue
<eb-config-provider density="compact">
  <router-view />
</eb-config-provider>
```

也可直接在 `html` 上设置 `data-eb-density="compact"`。

## 暗色模式

在 `<html>` 上切换 `dark` class 即可，全部令牌自动重映射，组件无需逐个处理：

```js
import { useDarkMode } from '@wil-works/evoke-business-ui'

const { isDark, toggleDark, setDark } = useDarkMode()
```

初始值按「`localStorage` 记忆 → 宿主预置的 `html.dark` → 系统偏好 → 浅色」取；`toggleDark` / `setDark` 视为用户显式选择，切换即写入 `localStorage`（默认键 `eb-theme`），刷新后保留，此后不再被系统偏好覆盖。从未选择过时跟随系统 `prefers-color-scheme`，并在系统主题变化时实时切换。

```js
// 自定义记忆键 / 关闭跟随系统
useDarkMode({ storageKey: 'my-app-theme', followSystem: false })
// 不落盘（仅当前会话）
useDarkMode({ storageKey: null })
// 想在挂载前应用（选项只在首次初始化生效）
import { initDarkMode } from '@wil-works/evoke-business-ui'
initDarkMode()
```

暗色下 `--eb-color-primary` 重映射为 `#4d8bff`，阴影与浅色梯度同步加深，保证对比度。图表监听暗色变更自动重绘。

## 图表跟随主题

默认外观下图表的系列色来自配套色板（配色以色系为准），不随主色变化；暗色切换与运行时换肤仍自动重绘。要换图表配色用 `palette` 指定内置色系或 `setSeriesPalette` 注入。

## 样式覆盖

组件根节点统一使用 `eb-*` 前缀类名，可按标准选择器或覆写 `--eb-*` 令牌定制样式：

```css
.eb-button {
  border-radius: 999px;
}
```
