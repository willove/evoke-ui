# Affix 图钉

将页面元素钉在可视区间：滚动越过后固定在 `offset` 指定的距顶/距底位置，常用于表格工具栏、操作条的常驻。

## 基础用法

`offset` 设置距视口顶部的偏移（避开页面顶部导航栏，这里设为 `108`）；`@change` 回调固钉状态切换。

<DemoBlock>
  <eb-alert type="info" :closable="false" style="margin-bottom: 12px;">
    向下滚动当前页面，工具条会固定在顶栏下方；滚回原位后自动还原。
  </eb-alert>
  <eb-affix :offset="108" @change="(v) => (topFixed = v)">
    <div style="background: var(--eb-bg-color-overlay); border: 1px solid var(--eb-border-color-light); border-radius: var(--eb-radius-md); padding: 10px 16px; display: flex; gap: 8px; align-items: center;">
      <eb-button size="small" type="primary">新建订单</eb-button>
      <eb-button size="small">批量导出</eb-button>
      <span style="font-size: 12px; color: var(--eb-text-color-secondary); margin-left: auto;">
        状态：<eb-tag size="small" :type="topFixed ? 'primary' : 'info'">{{ topFixed ? '已固定（距顶 108px）' : '未固定' }}</eb-tag>
      </span>
    </div>
  </eb-affix>
</DemoBlock>

## 指定作用范围

通过 `target` 指定外层作用容器选择器：页面滚动经过该区块时工具条保持固定，滚出该区块底部后自动脱离、随区块一起离开。

<DemoBlock>
  <div class="affix-demo-target" style="border: 1px dashed var(--eb-border-color); border-radius: var(--eb-radius-md); padding: 16px; background: var(--eb-fill-color-lighter);">
    <eb-affix :offset="168" target=".affix-demo-target" @change="(v) => (targetFixed = v)">
      <div style="background: var(--eb-bg-color-overlay); border: 1px solid var(--eb-border-color-light); border-radius: var(--eb-radius-md); padding: 10px 16px; display: flex; gap: 8px; align-items: center;">
        <strong style="font-size: 13px;">区块操作条（限定在本虚线框内）</strong>
        <eb-tag size="small" :type="targetFixed ? 'success' : 'info'" style="margin-left: auto;">{{ targetFixed ? '固定在区块内' : '随文档流滚动' }}</eb-tag>
      </div>
    </eb-affix>
    <div v-for="i in 8" :key="i" style="margin-top: 12px; padding: 12px 14px; border-radius: var(--eb-radius-sm); background: var(--eb-bg-color); font-size: 13px; color: var(--eb-text-color-secondary);">
      区块内容第 {{ i }} 行 —— 继续向下滚出此虚线框，上方操作条会自动脱离固定态。
    </div>
  </div>
</DemoBlock>

## 底部固钉

`position="bottom"` 将操作条吸在视口底部（常用于长表单底部保存栏），滚到它原本所在位置时自动归位。

<DemoBlock>
  <eb-affix position="bottom" :offset="24" @change="(v) => (bottomFixed = v)">
    <div style="background: var(--eb-bg-color-overlay); border: 1px solid var(--eb-border-color-light); border-radius: var(--eb-radius-md); padding: 10px 16px; display: flex; gap: 8px; align-items: center;">
      <eb-button size="small" type="primary">保存更改</eb-button>
      <eb-button size="small">取消</eb-button>
      <span style="font-size: 12px; color: var(--eb-text-color-secondary); margin-left: auto;">
        <eb-tag size="small" :type="bottomFixed ? 'warning' : 'info'">{{ bottomFixed ? '已吸底（距底 24px）' : '已归位' }}</eb-tag>
      </span>
    </div>
  </eb-affix>
</DemoBlock>

<script setup>
import { ref } from 'vue'
const topFixed = ref(false)
const targetFixed = ref(false)
const bottomFixed = ref(false)
</script>

## Affix API

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| offset | Number | `0` | 距视口顶/底的偏移（px） |
| position | String | `top` | 钉住方向：top / bottom |
| target | String | — | 作用范围容器选择器，滚出该容器后自动脱离固定态 |
| z-index | Number | `100` | 固定态层级 |

事件：`change(affixed)`、`scroll({ scrollTop, fixed })`。
