# 动效与遮罩

浮层族（对话框、抽屉、上下文面板、气泡、命令面板、操作表、消息提示、加载层）共用一套时长、曲线与遮罩约定。目标只有两个：**同类动作看起来是同一个人做的**；**任何盖住内容的东西，都既能看见背后，又是失焦的**。

## 动效令牌

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--eb-motion-duration-fast` | `0.16s` | 小浮层（气泡、下拉、提示） |
| `--eb-motion-duration` | `0.24s` | 入场的统一时长 |
| `--eb-motion-duration-out` | `0.18s` | 出场：比入场快一档 |
| `--eb-motion-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | 入场（减速收尾，像有惯性） |
| `--eb-motion-ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | 出场（加速离开，不拖） |
| `--eb-motion-duration-hover` | `0.12s` | 微动效：悬停、按压、展开这类局部反馈 |
| `--eb-motion-ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | 微动效的状态变化曲线 |

出场永远比入场快：出现要有「从某处来」的过程，消失要干脆。此前各组件自写 `0.28s`、`0.32s`、`ease-out-back`，同一个界面上关闭对话框比关闭抽屉慢半拍，就是割裂感的来源。

需要全局调快/调慢，改这五个令牌即可，不必逐个组件覆盖。

## 微动效（非浮层）

按钮按压、开关滑块、选段指示条、折叠展开、进度增长这类**局部反馈**不走浮层时长：它们比浮层更快，用 `--eb-motion-duration-hover`（`0.12s`）或已有的 `--eb-duration-base`，曲线统一 `--eb-motion-ease-standard`。

这里的核心不是时长，而是**别再用弹跳曲线**：此前按钮按压是 `0.3s + ease-out-back`、开关滑块是 `ease-out-back`、菜单展开是自定义贝塞尔、树节点旋转是 `ease-in-out`。同一个界面里按一下按钮「回弹一下」、拨一下开关「回弹一下」、展开菜单却不回弹，就是那种说不清的割裂。

`out-back` 现在只留给确实需要「弹一下」的地方，组件样式里不再出现自定义曲线——由 `test/mask-motion.test.js` 扫描全部组件 CSS 守住（`transition` 声明只允许 `var(--eb-*)`，数据图形的增长时长单独放行）。

> 覆盖令牌时别写自引用。`--eb-duration-base: var(--eb-duration-base)` 是循环依赖，计算值直接失效，所有用到它的 `transition` 会在不报错的情况下整条消失——这正是此前一批组件「没有动效」的原因：令牌被写成了空值，动效代码写了也白写。同一测试里有一条守卫专门盯这个。

## 遮罩约定

任何遮罩都必须满足两条：

1. **底色半透明**，背后内容还认得出布局。加载层从「纯白 0.9」降到 `rgba(255,255,255,.55)`，就是这条。
2. **挂 `.eb-mask-blurred`**，背后做高斯模糊，强度取 `--eb-mask-blur`（默认 `2px`）。

```css
/* 组件里只需要这样挂：底色仍由组件自己的令牌决定 */
<div class="eb-table__loading-mask eb-mask-blurred" />
```

| 场景 | 底色令牌 | 模糊 |
| --- | --- | --- |
| 对话框 / 消息框 / 抽屉 / 上下文面板 | `--eb-mask-bg` | 2px |
| 气泡（`modal` 打开时） | `--eb-popper-mask-bg`（更浅） | 2px |
| 加载遮罩、表格加载、加载旋转 | `--eb-loading-mask-bg` | 2px |
| 图片查看器 | `--eb-image-mask-bg` | 2px |
| 操作表 / 移动端底部面板 / 移动侧栏 | `--eb-sheet-mask-bg` | 2px |
| 新手引导（Tour） | 纯色外扩 `box-shadow` | **不模糊**（挖洞会连高亮目标一起糊掉） |

单实例调整：`modal-blur="false"` 退回纯色；`modal-blur="6"` / `"8px"` 指定强度；也可以就地覆盖 `--eb-mask-blur`。

## 动效预设

`styles/motion.css` 提供两个通用 `<Transition>` 预设：

```vue
<!-- 只淡入淡出：遮罩、加载层、图片查看器 -->
<Transition name="eb-fade"><div v-if="open" class="mask eb-mask-blurred" /></Transition>

<!-- 遮罩淡入 + 面板轻微放大：居中出现的那类 -->
<Transition name="eb-zoom">
  <div v-if="open" class="layer">
    <div class="eb-zoom-panel">…</div>
  </div>
</Transition>
```

各浮层当前的动作，用来对齐预期：

| 组件 | 入场 | 出场 |
| --- | --- | --- |
| Dialog / MessageBox | 遮罩淡入 + 面板 `scale(.96)` | 同参数，`out` 时长 |
| Drawer | 右缘整块滑入（`100% + 28px`）+ `scale(.985)` | 反向滑出，加速 |
| Inspector | 与抽屉同一套 | 同上 |
| Popper / Popover / Tooltip | 位移 4px + 淡入（快档） | 快档淡出 |
| CommandPalette | 下移 12px + `scale(.98)` | 淡出 |
| ActionSheet | 底部上滑 | 下滑 |
| Message / Notify | 位移 12px + 淡入 | 淡出 |
| Loading / Spin / 表格加载 | 纯淡入 | 纯淡出 |
| ImageViewer | 淡入 | 淡出 |

`prefers-reduced-motion: reduce` 由 `styles/base.css` 全局降到 `0.01ms`，组件不必各写一遍。
