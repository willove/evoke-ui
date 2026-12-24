# Button 按钮

<script setup>
import { ref } from 'vue'

const fakeLoading = ref(false)

function submitWithLoading() {
  fakeLoading.value = true
  setTimeout(() => {
    fakeLoading.value = false
  }, 2000)
}
</script>


常用的操作按钮：default / primary / success / warning / danger / info 六种语义类型，支持 plain / round / circle / text / link / ghost / loading 等形态，图标颜色自动跟随按钮文字色（primary 按钮内图标呈白色）。disabled 与 loading 状态下点击不触发 click 事件；loading 时前导图标被替换为旋转图标并锁定宽度避免抖动。

## 基础用法

`type` 决定语义色，缺省为 default。

<DemoBlock>
<eb-button>默认按钮</eb-button>
<eb-button type="primary">主要按钮</eb-button>
<eb-button type="success">成功按钮</eb-button>
<eb-button type="warning">警告按钮</eb-button>
<eb-button type="danger">危险按钮</eb-button>
<eb-button type="info">信息按钮</eb-button>
</DemoBlock>

## 柔色与轻描边变体（variant）

支持四种描边与底色层级：需要彩色强调但不希望一排按钮全是高饱和大色块时，使用 `variant` 指定形态，与 `type` 语义色组合：

- `soft`：浅色底 + 深色文字（无边框），悬停只加深一档浅底、不反跳实心，适合卡片底栏「保存偏好 / 确认调拨」、轻量主操作。
- `subtle`：在 `soft` 基础上多一圈浅描边，适合与输入框并排的次级按钮。
- `outline`：白底 + 浅彩色描边，悬停加深为浅底色（与旧 `plain` 悬停反跳实心的风格区分开）。

<DemoBlock>
<div style="display:flex;flex-direction:column;gap:12px;align-items:flex-start">
  <div style="display:flex;flex-wrap:wrap;gap:10px">
    <eb-button variant="soft" type="primary">柔色主按钮</eb-button>
    <eb-button variant="soft" type="success">已同步</eb-button>
    <eb-button variant="soft" type="warning">待核对</eb-button>
    <eb-button variant="soft" type="danger">移除</eb-button>
    <eb-button variant="soft">中性柔色</eb-button>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:10px">
    <eb-button variant="subtle" type="primary">浅环主按钮</eb-button>
    <eb-button variant="outline" type="primary">轻描边主按钮</eb-button>
    <eb-button variant="outline" type="danger">轻描边危险</eb-button>
    <eb-button variant="outline">中性描边</eb-button>
  </div>
</div>
</DemoBlock>

## 朴素 / 圆角 / 圆形

`plain` 朴素底色，`round` 全圆角，`circle` 圆形（常与纯图标搭配）。

<DemoBlock>
<eb-button type="primary" plain>朴素按钮</eb-button>
<eb-button type="primary" round>圆角按钮</eb-button>
<eb-button type="primary" icon="search">搜索</eb-button>
<eb-button type="primary" icon="search" circle />
<eb-button type="danger" plain icon="delete">删除</eb-button>
</DemoBlock>

## 图标

`icon` 传 registry 图标名（或图标组件），图标颜色随按钮文字色自动变化：实心类型内为白色，plain / default 内为主题色或常规色。

<DemoBlock>
<eb-button type="primary" icon="edit">编辑</eb-button>
<eb-button type="primary" plain icon="share">分享</eb-button>
<eb-button type="success" icon="check">保存</eb-button>
<eb-button icon="search" circle />
</DemoBlock>

## 禁用与加载

`disabled` 禁用点击，`loading` 展示旋转图标并同样阻断点击；loading 时插槽内的前导图标会被自动移除，避免双图标并列。

<DemoBlock>
<eb-button type="primary" disabled>禁用</eb-button>
<eb-button type="primary" loading>加载中</eb-button>
<eb-button type="primary" loading icon="edit">加载中</eb-button>
</DemoBlock>

## 点击触发加载

loading 通常由异步请求驱动：点击后置 true，请求结束置 false，期间按钮不可重复点击。

<DemoBlock>
<eb-button type="primary" :loading="fakeLoading" @click="submitWithLoading">提交</eb-button>
</DemoBlock>

## 尺寸

`size` 控制高度与内边距，图标字号随之缩放（large 16px / default 14px / small 12px）。

<DemoBlock>
<eb-button type="primary" size="large">大型按钮</eb-button>
<eb-button type="primary">默认尺寸</eb-button>
<eb-button type="primary" size="small">小型按钮</eb-button>
</DemoBlock>

## 文字与链接按钮

`text` 无底色文字按钮（适合表格操作列），`link` 链接样式按钮；两者均可叠加 type 语义色与 icon。

<DemoBlock>
<eb-button type="primary" text>文字按钮</eb-button>
<eb-button type="primary" link>链接按钮</eb-button>
<eb-button text icon="plus">新增</eb-button>
<eb-button link type="danger">删除</eb-button>
</DemoBlock>

## 幽灵与危险实心

`ghost` 幽灵按钮透明底（适合深色背景），`danger-solid` 让 danger 按钮红色更实，用于强危险操作。

<DemoBlock>
<eb-button type="primary" ghost>幽灵按钮</eb-button>
<eb-button type="danger" ghost icon="delete">幽灵删除</eb-button>
<eb-button type="danger">危险按钮</eb-button>
<eb-button type="danger" danger-solid>危险实心</eb-button>
</DemoBlock>

## 按钮组

`eb-button-group` 包裹的按钮连为一个整体（相邻边框合并、圆角只保留首尾）。成对出现的操作（如上一页 / 下一页）建议图标朝外：默认 `icon-position="left"`，第二枚按钮传 `icon-position="right"` 让图标落到文本右侧。

<DemoBlock>
<eb-button-group style="margin-right: 16px;">
  <eb-button type="primary" icon="arrow-left">上一页</eb-button>
  <eb-button type="primary" icon="arrow-right" icon-position="right">下一页</eb-button>
</eb-button-group>
<eb-button-group>
  <eb-button icon="d-arrow-left">回退</eb-button>
  <eb-button icon="d-arrow-right" icon-position="right">前进</eb-button>
</eb-button-group>
</DemoBlock>

## API

<ApiTable title="Button Props" :rows="[
  { name: 'type', desc: '按钮类型', type: 'default | primary | success | warning | danger | info', default: 'default' },
  { name: 'size', desc: '尺寸（未传时继承 ConfigProvider；显式传 default 可覆盖全局 small/large）', type: 'small | default | large', default: 'default（继承全局）' },
  { name: 'plain', desc: '朴素按钮（沿用经典 plain 悬停填色；需要柔色浅底深字请用 variant=soft）', type: 'boolean', default: 'false' },
  { name: 'variant', desc: '变体写法（与 type 组合）：soft 浅底深字 / subtle 浅底浅环 / outline 白底浅环浅底悬停 / solid 实心 / ghost / link；不传沿用原有 props', type: 'string', default: '空字符串' },
  { name: 'round / circle', desc: '圆角 / 圆形', type: 'boolean', default: 'false' },
  { name: 'text / link', desc: '文字按钮 / 链接按钮', type: 'boolean', default: 'false' },
  { name: 'ghost', desc: '幽灵按钮（透明底）', type: 'boolean', default: 'false' },
  { name: 'disabled / loading', desc: '禁用 / 加载（两者均阻断 click）', type: 'boolean', default: 'false' },
  { name: 'icon', desc: '图标名（registry）或图标组件，颜色随按钮文字色', type: 'string | Component', default: '—' },
  { name: 'iconPosition', desc: '图标位置：left 文本左侧（默认）/ right 文本右侧（如「下一页 →」）', type: 'left | right', default: 'left' },
  { name: 'nativeType', desc: '原生 type 属性', type: 'button | submit | reset', default: 'button' },
  { name: 'autofocus', desc: '自动聚焦', type: 'boolean', default: 'false' },
  { name: 'dangerSolid', desc: '危险实心（danger 时红色更实）', type: 'boolean', default: 'false' },
]" />

<ApiTable title="Button Events" :rows="[
  { name: 'click', desc: '点击触发（disabled / loading 时不触发）', type: '(e: MouseEvent) => void', default: '—' },
]" />

<ApiTable title="Button Slots" :rows="[
  { name: 'default', desc: '按钮内容；loading 时前导图标会被替换为旋转图标', type: '—', default: '—' },
]" />

<ApiTable title="Button Methods" :rows="[
  { name: 'ref', desc: '原生 button 元素引用（可透传 focus / blur 等）', type: 'HTMLElement', default: '—' },
  { name: 'focus', desc: '聚焦按钮', type: '() => void', default: '—' },
  { name: 'blur', desc: '失焦按钮', type: '() => void', default: '—' },
]" />

<ApiTable title="ButtonGroup API" :rows="[
  { name: 'default（slot）', desc: '包裹 eb-button 子按钮，相邻按钮边框合并、仅首尾保留圆角', type: '—', default: '—' },
]" />
