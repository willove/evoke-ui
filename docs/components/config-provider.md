# ConfigProvider 全局配置

为组件树提供全局默认配置：**尺寸（size）**、**运行时主题色（themeColor）**、**语义色（semantic）**、**密度（density）**、**语言包（locale）**、**平台形态（platform）**、**权限码表（permissions）**。放在应用根组件外层，一次配置全局生效。

> 想先动手试试？[主题定制器](/guide/customizer) 提供主色、语义色、密度与磨砂的实时预览。

## 全局尺寸

`size` 作为所有组件的兜底尺寸：组件自身的 `size` 属性 > Form/FormItem 继承 > ConfigProvider 的 `size` > 默认值。输入类组件经 `useFormItem` 自动接入，Button 亦已接入：

<DemoBlock>
  <eb-config-provider :size="globalSize">
    <div style="display: flex; flex-direction: column; gap: 12px; width: 360px;">
      <div style="display: flex; gap: 8px;">
        <eb-button v-for="s in ['small', 'default', 'large']" :key="s" :type="globalSize === s ? 'primary' : 'default'" @click="globalSize = s">{{ s }}</eb-button>
      </div>
      <eb-input placeholder="继承全局 size 的输入框"></eb-input>
      <div style="display: flex; gap: 12px;">
        <eb-select placeholder="选择器"></eb-select>
        <eb-input-number :min="0" :max="100"></eb-input-number>
      </div>
      <div style="display: flex; gap: 12px;">
        <eb-button type="primary">主操作</eb-button>
        <eb-button>次操作</eb-button>
        <eb-button size="small" text>小字号按钮（显式 size 优先）</eb-button>
      </div>
    </div>
  </eb-config-provider>
</DemoBlock>

## 运行时主题色

`themeColor` 传入任意十六进制色，全库 7 档色阶与图表色板**自动重算**（sRGB 混合生成），无需刷新页面。
梯度**暗色自适应**：`html.dark` 下 light 档自动改为向深底混合（与暗色手调梯度同向），
切换明暗时已注入的主色/语义色会跟随重注入，不会发灰发亮。

`semantic` 可同时动态配置四个语义色（success / warning / danger / info），各自生成完整梯度；
`persist-theme` 开启后主题写入 localStorage，刷新页面仍生效（存档优先于声明式 prop）：

<DemoBlock>
  <eb-config-provider :theme-color="themeColor" :semantic="semanticColors" persist-theme>
    <div style="display: flex; flex-direction: column; gap: 14px;">
      <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
        <span style="font-size: 13px; color: var(--eb-text-color-secondary);">主色</span>
        <button
          v-for="c in colors"
          :key="c"
          type="button"
          :style="{ width: '32px', height: '32px', borderRadius: '8px', background: c, border: themeColor === c ? '2px solid var(--eb-text-color-primary)' : '2px solid transparent', cursor: 'pointer' }"
          @click="themeColor = c"
        ></button>
      </div>
      <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
        <span style="font-size: 13px; color: var(--eb-text-color-secondary);">语义色（点击换色）</span>
        <button
          v-for="(hex, key) in semanticColors"
          :key="key"
          type="button"
          :title="key"
          :style="{ width: '32px', height: '32px', borderRadius: '8px', background: hex, cursor: 'pointer' }"
          @click="cycleSemantic(key)"
        ></button>
        <span style="font-size: 12px; color: var(--eb-text-color-tertiary);">{{ semanticTip }}</span>
      </div>
      <div style="display: flex; gap: 12px; flex-wrap: wrap;">
        <eb-button type="primary">主色按钮</eb-button>
        <eb-button type="success">成功</eb-button>
        <eb-button type="warning">警告</eb-button>
        <eb-button type="danger">危险</eb-button>
        <eb-input placeholder="聚焦看主色"></eb-input>
        <eb-switch v-model="on"></eb-switch>
      </div>
      <p style="margin: 0; font-size: 12px; color: var(--eb-text-color-tertiary);">persist-theme 已开启：刷新页面后主题仍是上次选择。组合式 API 见下方说明。</p>
    </div>
  </eb-config-provider>
</DemoBlock>

## 全局密度

`density` 作用于 `html[data-eb-density]`，compact / loose 两档调整所有控件的默认高度与间距，适合信息密度差异明显的场景（监控大屏 vs 移动端）：

<DemoBlock>
  <eb-config-provider :density="density">
    <div style="display: flex; flex-direction: column; gap: 12px; width: 360px;">
      <div style="display: flex; gap: 8px;">
        <eb-button v-for="d in ['compact', 'default', 'loose']" :key="d" :type="density === d ? 'primary' : 'default'" @click="density = d">{{ d }}</eb-button>
      </div>
      <eb-input placeholder="密度切换看控件高度"></eb-input>
      <eb-button type="primary">提交</eb-button>
    </div>
  </eb-config-provider>
</DemoBlock>

## 全局磨砂

`glass` 打开后，容器类组件（Card / SectionCard / Dialog / Drawer）默认呈现玻璃质感：
半透明底色 + `backdrop-filter` 模糊，弹层与卡片上下叠加时透出下层内容；
组件级 `glass` prop 可单独强制开或关（三态）。浏览器不支持 `backdrop-filter` 时自动回落实底。

<DemoBlock>
  <eb-config-provider :glass="glassOn">
    <div style="display: flex; flex-direction: column; gap: 12px;">
      <eb-switch v-model="glassOn" active-text="全局磨砂"></eb-switch>
      <div style="background: linear-gradient(135deg, #6fb1ff, #a678ff 55%, #ff9ac3); border-radius: 10px; padding: 20px; display: grid; gap: 12px;">
        <eb-card glass>玻璃卡 A：跟随全局开关</eb-card>
        <eb-card :glass="false">实底卡：显式 glass=false 脱离全局</eb-card>
      </div>
    </div>
  </eb-config-provider>
</DemoBlock>

## 权限码表下发

`permissions` 是 `v-permission` 指令 / `EbAuth` 组件 / `usePermission` 的判定来源。权限在登录后一次性传入，组件树内全部自动响应（切换按钮模拟不同角色的码表）：

<DemoBlock>
  <eb-config-provider :permissions="role === 'admin' ? ['order:view', 'order:delete', 'order:export'] : ['order:view']">
    <div style="display: flex; flex-direction: column; gap: 12px;">
      <div style="display: flex; gap: 8px;">
        <eb-button :type="role === 'admin' ? 'primary' : 'default'" @click="role = 'admin'">管理员</eb-button>
        <eb-button :type="role === 'guest' ? 'primary' : 'default'" @click="role = 'guest'">普通用户</eb-button>
      </div>
      <div style="display: flex; gap: 12px;">
        <eb-button>查看订单（所有人可见）</eb-button>
        <eb-auth has="order:delete">
          <eb-button type="danger">删除订单（需 order:delete）</eb-button>
        </eb-auth>
        <eb-button v-permission="'order:export'">导出（指令控制）</eb-button>
      </div>
    </div>
  </eb-config-provider>
</DemoBlock>

<script setup>
import { ref } from 'vue'

const globalSize = ref('default')
const themeColor = ref('#175DFF')
const colors = ['#175DFF', '#0FA968', '#F5222D', '#7B2FF2', '#111827']
const on = ref(true)
const glassOn = ref(true)
const semanticPalette = {
  success: ['#16a34a', '#0d9488', '#65a30d'],
  warning: ['#d97706', '#f08c00', '#ca8a04'],
  danger: ['#dc2626', '#e64980', '#c2410c'],
  info: ['#175DFF', '#7b2ff2', '#0e7490'],
}
const semanticColors = ref({ success: '#16a34a', warning: '#d97706', danger: '#dc2626', info: '#175DFF' })
const semanticTip = ref('')
function cycleSemantic(key) {
  const list = semanticPalette[key]
  const next = list[(list.indexOf(semanticColors.value[key]) + 1) % list.length]
  semanticColors.value = { ...semanticColors.value, [key]: next }
  semanticTip.value = Object.entries(semanticColors.value).map(([k, v]) => `${k}: ${v}`).join(' · ')
}
const density = ref('default')
const role = ref('admin')
</script>

## ConfigProvider API

### Props

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| size | String | `'default'` | 全局组件尺寸 `small` / `default` / `large` |
| locale | Object | `zhCN` | 语言包对象，内建 `zhCN` / `en` / `ja` / `zhTW` / `ko` / `es` / `pt`（见 `locale/`） |
| namespace | String | `'eb'` | 类名前缀（保留扩展位） |
| zIndex | Number | `2000` | 弹层 z-index 基准（保留扩展位） |
| platform | String | `'auto'` | 容器环境 `auto` / `desktop` / `mobile`；移动端下 Select、DatePicker 呈底部弹出形态 |
| themeColor | String | — | 运行时主色（十六进制）；注入后色阶自动跟随；卸载或清空 prop 时回退到外层 Provider 或宿主色 |
| density | String | — | 全局密度 `compact` / `default` / `loose`，作用于 `html[data-eb-density]`；未传时继承外层或宿主密度 |
| glass | Boolean | —（继承外层/宿主，最终默认关） | 全局磨砂，作用于 `html[data-eb-glass]`；容器组件级 glass prop 可单独覆盖 |
| semantic | Object | — | 运行时语义色 `{ success, warning, danger, info }`（十六进制），各生成完整梯度 |
| persistTheme | Boolean | `false` | 持久化主题到 localStorage（`eb-theme-config`）；挂载时存档优先于声明式 prop，变更自动保存 |
| permissions | Array | — | 权限码表；`v-permission` / `EbAuth` / `usePermission` 的判定来源 |

### 编程式用法

脱离组件树也可直接调用主题工具（见 [工具类 · 主题与颜色](/utils/theme-color)）：

```js
import { setPrimaryColor, setDensity } from '@wil-works/evoke-business-ui'

setPrimaryColor('#0FA968') // 全库主色 + 色阶 + 图表色板即时重算
setDensity('compact')      // 全局密度
```

### 接入说明

- **size**：输入类组件（Input / Select / InputNumber / DatePicker / Cascader / Checkbox / Radio 等）经 `useFormItem` 自动继承；Button 同样支持。组件显式传入的 `size`（包括显式 `default`）始终优先；嵌套 Provider 未声明 `size` 时继承外层。
- **主题层栈（themeColor / semantic / series / density / glass）**：作用于 `documentElement`（全局 CSS 变量语义，因此同屏同时可见区域共享当前生效层，并非 DOM 局部作用域）。多个 Provider 同时存在时，后挂载层对**自己显式给出的字段**优先；某字段未给出或动态清空时继承外层，内层卸载不影响外层。全部卸载后恢复宿主预先调用 `setPrimaryColor()` / `setDensity()` / `setGlass()` 的基础值，不再全局清空宿主主题。
- **权限与预留位**：`permissions` 未提供时回退到 `setPermissions()` 的全局码表；`namespace` 与 `zIndex` 当前仅通过 context 下发，尚未改变类名前缀或弹层 z-index 基准（预留能力）。
