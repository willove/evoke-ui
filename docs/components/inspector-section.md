# InspectorSection 面板分区

上下文面板正文里的一个分区：可选标题与一句说明、一组内容、一组就地动作。段与段之间只靠留白分开，不加描边、不加底色。

面板正文往往由「一句判据、几个字段、一段流转记录、这一块能做什么」拼成。这些段落每个面板都要有，却没人规定长什么样，于是每个页面各写一套 `display: grid; gap: 16px` 和一套 `-title / -reason / -actions` 类。`InspectorSection` 把这套结构收进库里，让「面板正文该长什么样」有唯一答案。

## 段内顺序

标题行（右侧可挂补充信息）→ 一句说明 → 正文 → 就地动作。四段各有明确职责：

- **标题行**：这一段讲什么。对象名属于面板头，不放这里。
- **说明**：为什么是现在这样、这条卡在哪。保留原有断行，不被压成一行。
- **正文**：字段、记录、表单。
- **动作**：属于这一段的操作（领取、查看证据），跟读向排在左。

整块面板的主操作（通过、驳回）放 [Inspector](/components/inspector) 的 `#footer`，不在分区里右对齐抢位置。

<DemoBlock>  <div style="min-height: 360px; padding: 16px; background: var(--eb-surface-subtle); border-radius: var(--eb-radius-panel); display: grid; grid-template-columns: minmax(0, 1fr) 336px; gap: 16px; align-items: start; --eb-shell-gap: 0px; --eb-header-h: 0px; --eb-content-pad: 12px; --eb-content-pad-x: 12px">
    <div style="display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: var(--eb-text-secondary)">
      <p style="margin: 0; color: var(--eb-text)">采购申请 PO-2026-1212</p>
      <p style="margin: 0">右侧是任务详情的标准形态：第一段给判据与金额，第二段给流转记录，主操作在面板底部。</p>
    </div>
    <eb-inspector v-model="open" title="采购申请 PO-2026-1212" subtitle="提交于 2 天前 · 采购部">
      <eb-inspector-section :note="'该单金额超出部门月度预算 12%，需要二级审批。'">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
          <eb-tag type="warning" effect="light">待二级审批</eb-tag>
          <span style="font-size: var(--eb-font-number); font-variant-numeric: tabular-nums">¥42,000</span>
        </div>
      </eb-inspector-section>
      <eb-inspector-section title="流转记录">
        <template #meta>2 / 3</template>
        <ol style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 12px; font-size: var(--eb-font-small)">
          <li v-for="step in steps" :key="step.title">
            <strong :style="{ color: step.done ? 'var(--eb-text)' : 'var(--eb-text-muted)' }">{{ step.title }}</strong>
            <div style="color: var(--eb-text-muted)">{{ step.note }}</div>
          </li>
        </ol>
      </eb-inspector-section>
      <template #footer>
        <eb-button type="danger">退回</eb-button>
        <eb-button type="primary">通过</eb-button>
      </template>
    </eb-inspector>
  </div></DemoBlock>

## 只有说明也能单独成段

不传 `title` 时不渲染空的标题行；只传 `note` 也能单独成段，用来放「这条为什么卡住」这类判据。说明用次要文字，不用彩色提示块——面板本身已经是一个面，再套一个底色块就是框里套框；判据的严重程度由文字和状态标签表达，不靠底色。

<DemoBlock>  <div style="display: grid; gap: 24px; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start">
    <div style="display: grid; gap: 12px; padding: 16px; border: 1px solid var(--eb-border); border-radius: var(--eb-radius-panel); background: var(--eb-surface)">
      <eb-inspector-section :note="'建议先确认库存再推进。'">
        <div style="font-size: 13px; color: var(--eb-text-secondary)">字段随正文排，间距由分段给。</div>
      </eb-inspector-section>
    </div>
    <div style="display: grid; gap: 12px; padding: 16px; border: 1px solid var(--eb-border); border-radius: var(--eb-radius-panel); background: var(--eb-surface)">
      <eb-inspector-section title="风险核对" :note="'该客户近 30 天有 2 次退款。'">
        <eb-button link>查看退款记录</eb-button>
      </eb-inspector-section>
    </div>
  </div></DemoBlock>

## 什么时候不用

- 正文只有一段内容，直接放进面板即可，不必包一层。
- 需要可折叠的整块内容，用 [SectionCard](/components/section-card)。
- 整块面板的主操作属于 `#footer`，不属于任何分区。

## 辅助类名

| 类名 | 用途 |
| --- | --- |
| `.eb-inspector-section` | 根节点，纵向节奏与最小宽度 |
| `.eb-inspector-section__header` | 标题行，横向排列并允许 `meta` 靠右 |
| `.eb-inspector-section__title` | 分区标题，13px / 600 |
| `.eb-inspector-section__meta` | 标题行右侧补充信息，12px 次要色 |
| `.eb-inspector-section__note` | 说明文字，12px 次要色，保留断行 |
| `.eb-inspector-section__body` | 正文，段内间距 8px |
| `.eb-inspector-section__actions` | 就地动作行，左对齐可换行 |

## API

<ApiTable title="InspectorSection Props" :rows="[
  { name: 'title', desc: '分区标题；留空且未传 title 插槽时不渲染标题行', type: 'string', default: '空' },
  { name: 'note', desc: '标题下的一句说明，保留原有换行', type: 'string', default: '空' },
]" />

<ApiTable title="InspectorSection Slots" :rows="[
  { name: 'default', desc: '分区正文', type: '—', default: '—' },
  { name: 'title', desc: '自定义标题行，可放状态标签或图标', type: '—', default: '—' },
  { name: 'meta', desc: '标题行右侧的补充信息，如进度、更新时间', type: '—', default: '—' },
  { name: 'actions', desc: '分区末尾的就地动作', type: '—', default: '—' },
]" />

<script setup>
import { ref } from 'vue'

const open = ref(true)
const steps = [
  { title: '周航 提交', note: '12-12 09:20 · 采购部', done: true },
  { title: '林岚 一级通过', note: '12-12 14:05 · 备注：库存已核对', done: true },
  { title: '等待你二级审批', note: '已等待 2 天', done: false },
]
</script>
