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

## 带遮罩（详情面板）

**默认不套遮罩**——筛选、挂件、列设置这类浮层是页面的旁支，隔断背景反而打断操作。只有「查看详情」这种需要在浮层里读完一段信息、并且不希望用户同时操作背后内容的场景，才加 `modal`：打开时锁定页面滚动，点遮罩即关闭。与 [Drawer](/components/drawer)、[Dialog](/components/dialog) 的 `modal` 语义一致，强度按浮层调轻。

`modal-blur` 决定遮罩形态——`false` 只要半透明底色；默认 `true` 走浮层那一档（2px，抽屉/对话框是 4px）；也可以给数字或 `'8px'` 指定强度。有遮罩时浮层自己抬高一档阴影并从触发方向放大入场，避免白卡片落在被糊掉的浅底上没有边界。

<DemoBlock>
  <eb-space size="middle">
    <eb-popover modal title="订单详情" :width="272">
      <eb-button>查看详情</eb-button>
      <template #content>
        <div class="popover-detail">
          <p><span>订单号</span><b>SO-20261214-0042</b></p>
          <p><span>客户</span><b>杭州云栖科技</b></p>
          <p><span>金额</span><b>¥ 12,480.00</b></p>
          <p><span>状态</span><eb-tag size="small" type="success">已履约</eb-tag></p>
        </div>
      </template>
    </eb-popover>
    <eb-popover modal :modal-blur="false" title="同样隔断，不做模糊" :width="248">
      <eb-button>纯色遮罩</eb-button>
      <template #content>
        <p style="margin: 0; font-size: 13px">背景只压一层灰，适合浮层下面还有需要对照的表格。</p>
      </template>
    </eb-popover>
  </eb-space>
</DemoBlock>

<style scoped>
.popover-detail p {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 6px;
  font-size: 13px;
}
.popover-detail p:last-child {
  margin-bottom: 0;
}
.popover-detail span {
  color: var(--eb-text-color-secondary);
}
.popover-detail b {
  font-weight: var(--eb-font-weight-medium);
  color: var(--eb-text-color-primary);
}
</style>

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
| modal | Boolean | `false` | 遮罩：锁定页面滚动、点遮罩关闭。默认关，只有详情面板这类专注场景才开 |
| modal-blur | Boolean / Number / String | `true` | 遮罩形态：`false` 纯色；`true` 走浮层档 2px；数字或 `'8px'` 指定强度 |

事件：`show`、`hide`；插槽：`reference` 触发元素、`default` 自定义内容。
