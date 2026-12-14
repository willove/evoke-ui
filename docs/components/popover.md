# Popover 气泡卡片

点击 / 悬停触发的富内容浮层，比 Tooltip 更适合承载标题、表单、操作列表等结构化内容；12 个方位自适应翻转，箭头自动锚定。

## 基础用法

<DemoBlock>
  <eb-space size="middle">
    <eb-popover title="操作确认" content="将把选中记录移入回收站，可在 30 天内恢复。" width="280">
      <eb-button>点击展示</eb-button>
    </eb-popover>
    <eb-popover content="悬停触发的气泡" trigger="hover" placement="top">
      <eb-button>悬停展示</eb-button>
    </eb-popover>
    <eb-popover content="聚焦时出现" trigger="focus" placement="right">
      <eb-button>聚焦展示</eb-button>
    </eb-popover>
  </eb-space>
</DemoBlock>

## 自定义内容

<DemoBlock>
  <eb-popover width="260" placement="bottom">
    <template #reference>
      <eb-button type="primary">自定义内容</eb-button>
    </template>
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <eb-text strong>快捷操作</eb-text>
      <eb-button size="small" style="justify-content: flex-start;">导出 Excel</eb-button>
      <eb-button size="small" style="justify-content: flex-start;">导出 PDF</eb-button>
    </div>
  </eb-popover>
</DemoBlock>

## 方位（placement）

12 个方位自动适应空间，空间不足时自动翻转：

<DemoBlock>
  <eb-space size="middle" style="flex-wrap: wrap">
    <eb-popover v-for="p in placements" :key="p" :content="`placement: ${p}`" :placement="p" trigger="hover">
      <eb-button size="small">{{ p }}</eb-button>
    </eb-popover>
  </eb-space>
</DemoBlock>

<script setup>
const placements = ['top','top-start','top-end','bottom','bottom-start','bottom-end','left','left-start','left-end','right','right-start','right-end']
</script>

## 带遮罩（modal）

给需要专心的面板加遮罩：打开时锁定页面滚动，点遮罩即关闭。与 [Drawer](/components/drawer)、[Dialog](/components/dialog) 的 `modal` 语义一致。

`modal-blur` 决定遮罩形态——`false` 只要半透明底色；默认 `true` 走令牌里的「较少」强度（4px）；也可以给数字或 `'8px'` 指定强度。

<DemoBlock>
  <eb-space size="middle">
    <eb-popover modal title="筛选条件" :width="248">
      <eb-button>模糊遮罩</eb-button>
      <template #content>
        <p style="margin: 0 0 8px; font-size: 13px">页面已锁定滚动，点遮罩关闭。</p>
        <eb-checkbox-group :model-value="['online']">
          <eb-checkbox label="online">只看在线</eb-checkbox>
          <eb-checkbox label="vip">只看 VIP</eb-checkbox>
        </eb-checkbox-group>
      </template>
    </eb-popover>
    <eb-popover modal :modal-blur="false" title="纯色遮罩" :width="248">
      <eb-button>纯色遮罩</eb-button>
      <template #content>
        <p style="margin: 0; font-size: 13px">同样的隔断，但不做模糊。</p>
      </template>
    </eb-popover>
  </eb-space>
</DemoBlock>

> hover 型浮层（`trigger="hover"`，如 Tooltip）不套遮罩——鼠标移开就关，遮罩只会让画面闪。

## Popover API

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| title | String | — | 标题 |
| content | String | — | 内容（默认插槽优先） |
| placement | String | `bottom` | 12 个方位 |
| width | String / Number | — | 浮层宽度 |
| trigger | String | `click` | click / hover / focus / manual |
| show-arrow | Boolean | `true` | 显示箭头 |
| modal | Boolean | `false` | 遮罩：锁定页面滚动、点遮罩关闭 |
| modal-blur | Boolean / Number / String | `true` | 遮罩形态：`false` 纯色；`true` 默认 4px 模糊；数字或 `'8px'` 指定强度 |

事件：`show`、`hide`；插槽：`reference` 触发元素、`default` 自定义内容。
