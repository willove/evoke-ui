# BoardCard 看板卡片

面向任务流与分列看板的单一卡片：按「编号与优先级 → 标题与补充信息 → 上级分组 → 截止日期胶囊 → 负责人头像 / 评论 / 日期」五层排布信息，可独立使用或放进 [Board](/components/board) 列中。

卡片根节点本身是一个 `<button type="button">`，点击与回车 / 空格激活由原生按钮承担，监听 `@click` 即可，同时在 `selected` 为 `true` 时自动附加 `aria-current="true"` 与左侧主色指示条。因为根节点是按钮，**不要在卡片内部嵌套按钮或链接**；单条记录的操作建议放进点击卡片后展开的 [Inspector](/components/inspector) 中。

## 基础用法与选中态

`priority` 内置了 `urgent`（紧急，红色）、`normal`（普通，橙色）、`low`（低，绿色）三档；传入其他字符串会以中性灰原样显示，也可通过 `priority-label` 覆盖文案。`assignees` 最多展示前 3 个首字头像，同名落到固定低饱和底色；超出人数通过 `extra` 显示为 `+N`，完整姓名会写入仅供读屏的辅助节点。

<DemoBlock>
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; align-items: start">
    <eb-board-card
      v-for="card in sampleCards"
      :key="card.id"
      :id="card.id"
      :title="card.title"
      :aside="card.aside"
      :priority="card.priority"
      :parent="card.parent"
      :due="card.due"
      :assignees="card.assignees"
      :extra="card.extra"
      :comments="card.comments"
      :date="card.date"
      :selected="activeCardId === card.id"
      @click="activeCardId = card.id"
    />
  </div>
</DemoBlock>

## 叠纸边与插槽自定义

六个内容区域（`meta`、`title`、`aside`、`sub`、`chips`、`footer`）都可以用同名插槽整体替换，适合展示非截止日期类标签或自定义指标。`stacked` 同样是三态属性：`true` 强制在卡顶显示叠纸边、`false` 强制隐藏、不传时跟随外层 `Board` 或 `DataWorkspace` 的 `stacked` 开关。

<DemoBlock>
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; padding-top: 10px; align-items: start">
    <eb-board-card
      id="EB-2026-1208"
      title="松风科技年度服务续约"
      aside="¥36,000"
      priority="加急核对"
      parent="企业客户部"
      due-label="最晚审批"
      due="12月11日"
      :assignees="['蒋', '周', '林']"
      :extra="2"
      :comments="9"
      date="今天"
      stacked
      @click="onClickCustom('EB-2026-1208')"
    />
    <eb-board-card
      title="青禾工坊开票申请"
      stacked
      @click="onClickCustom('INV-2026-092')"
    >
      <template #meta>
        <span class="eb-ng-board-card__id">INV-2026-092</span>
        <eb-tag type="primary" effect="light" size="small">专票</eb-tag>
      </template>
      <template #aside>¥9,500</template>
      <template #sub>
        <eb-icon name="folder" :size="13" /><span>财务结算 · 12 月批次</span>
      </template>
      <template #chips>
        <span class="eb-ng-board-card__chip">
          <eb-icon name="tag" :size="13" /><span>税率</span><b>6%</b>
        </span>
        <span class="eb-ng-board-card__chip">
          <eb-icon name="calendar" :size="13" /><span>开票</span><b>12月12日</b>
        </span>
      </template>
      <template #footer>
        <span style="color: var(--eb-ng-text-muted)">待财务复核</span>
        <span class="eb-ng-board-card__date">10 分钟前</span>
      </template>
    </eb-board-card>
  </div>
</DemoBlock>

## API

<ApiTable title="BoardCard Props" :rows="[
  { name: 'title', desc: '卡片标题（必填）', type: 'string', default: '—' },
  { name: 'id', desc: '左上角编号，如订单号或任务编号', type: 'string', default: '空字符串' },
  { name: 'aside', desc: '标题行右侧的补充信息，如金额', type: 'string', default: '空字符串' },
  { name: 'priority', desc: '优先级：urgent / normal / low；其他非空字符串按中性标签原样展示', type: 'string', default: '空字符串' },
  { name: 'priority-label', desc: '覆盖优先级默认文案（紧急 / 普通 / 低）', type: 'string', default: '空字符串' },
  { name: 'parent', desc: '标题下方的上级项目或分组说明', type: 'string', default: '空字符串' },
  { name: 'due-label', desc: '截止胶囊内的前缀文字', type: 'string', default: '截止' },
  { name: 'due', desc: '截止日期文案，传入后展示日期胶囊', type: 'string', default: '空字符串' },
  { name: 'assignees', desc: '负责人名称数组，最多展示前 3 个首字头像', type: 'string[]', default: '[]' },
  { name: 'assignee-label', desc: '读屏播报负责人列表时的前缀标签', type: 'string', default: '负责人' },
  { name: 'extra', desc: '负责人头像右侧的额外人数（大于 0 时显示为 +N）', type: 'number', default: '0' },
  { name: 'comments', desc: '右下角评论数，不传时不显示', type: 'number | undefined', default: 'undefined' },
  { name: 'date', desc: '右下角更新日期文案', type: 'string', default: '空字符串' },
  { name: 'selected', desc: '是否为当前选中项（显示左侧主色条并设置 aria-current）', type: 'boolean', default: 'false' },
  { name: 'stacked', desc: '卡顶叠纸边三态：true 强制开，false 强制关，不传跟随外层开关', type: 'boolean | undefined', default: 'undefined' },
]" />

<ApiTable title="BoardCard Slots" :rows="[
  { name: 'meta', desc: '替换顶部编号与优先级行', type: '—', default: '—' },
  { name: 'title', desc: '替换标题文本', type: '—', default: '—' },
  { name: 'aside', desc: '替换标题行右侧补充信息', type: '—', default: '—' },
  { name: 'sub', desc: '替换标题下方的上级分组行', type: '—', default: '—' },
  { name: 'chips', desc: '替换截止胶囊所在的信息胶囊行', type: '—', default: '—' },
  { name: 'footer', desc: '替换底部负责人、评论与日期行', type: '—', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const activeCardId = ref('EB-2026-1206')
const sampleCards = [
  {
    id: 'EB-2026-1206',
    title: '云杉科技',
    aside: '¥12,800',
    priority: 'urgent',
    parent: 'Q4 续约',
    due: '12月9日',
    assignees: ['蒋', '陈'],
    extra: 0,
    comments: 13,
    date: '今天',
  },
  {
    id: 'EB-2026-1203',
    title: '北辰物流',
    aside: '¥23,600',
    priority: 'normal',
    parent: '年度采购',
    due: '12月15日',
    assignees: ['赵', '周', '林'],
    extra: 1,
    comments: 4,
    date: '昨天',
  },
  {
    id: 'EB-2026-1204',
    title: '拾光文化',
    aside: '¥4,200',
    priority: 'low',
    parent: '品牌焕新',
    due: '12月21日',
    assignees: ['周'],
    extra: 0,
    comments: 1,
    date: '12月7日',
  },
]

function onClickCustom(id) {
  EbMessage.info(`点击了卡片 ${id}`)
}
</script>
