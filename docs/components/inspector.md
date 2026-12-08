# Inspector 上下文面板

用于在列表、看板或工作台一侧就地展示当前选中项的详情与处理动作，不打断左侧上下文。

与全局模态的 [Drawer](/components/drawer) 不同，`Inspector` 在宽屏下支持两种非阻塞形态：默认作为右侧流内吸顶面板并排展示，开启 `docked` 后作为右侧停靠面板贴边浮出；视口宽度 ≤ 1220px 时两种形态都会自动转为带遮罩的模态抽屉，并自动接管焦点圈禁与 `Esc` 关闭。

## 流内并排面板

默认（不设 `docked`）以 `position: sticky` 参与文档流布局，放进两栏网格或 Flex 容器的右侧即可。点击左侧任意条目切换内容，按 `Esc` 或点击关闭按钮收起，关闭后焦点自动回到触发按钮。

<DemoBlock>
  <div style="display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; align-items: start">
    <div style="display: flex; flex-direction: column; gap: 8px">
      <eb-button
        v-for="item in inlineItems"
        :key="item.id"
        :type="inlineActive?.id === item.id && inlineOpen ? 'primary' : 'default'"
        style="justify-content: space-between"
        @click="selectInline(item)"
      >
        <span>{{ item.id }} · {{ item.customer }}</span>
        <span>{{ item.amount }}</span>
      </eb-button>
    </div>
    <eb-inspector
      v-model="inlineOpen"
      :title="inlineActive?.customer || ''"
      :subtitle="inlineActive?.id || ''"
      style="width: 300px"
    >
      <div v-if="inlineActive" style="display: flex; flex-direction: column; gap: 10px; font-size: 13px">
        <div><strong>负责人：</strong>{{ inlineActive.owner }}</div>
        <div><strong>所属项目：</strong>{{ inlineActive.project }}</div>
        <div><strong>订单金额：</strong>{{ inlineActive.amount }}</div>
        <div><strong>当前状态：</strong>{{ inlineActive.stage }}</div>
      </div>
      <template #footer>
        <eb-button @click="inlineOpen = false">关闭</eb-button>
        <eb-button type="primary" @click="confirmInline">审批通过</eb-button>
      </template>
    </eb-inspector>
  </div>
</DemoBlock>

## 右侧停靠与自定义头部

开启 `docked` 后，在宽屏（≥ 1221px）下以 `position: fixed` 停靠在应用壳右侧，高度跟随顶栏与内容区内边距自动对齐（宽度默认 360px，由 `--eb-ng-inspector-w` 控制）。搭配 [DataWorkspace](/components/data-workspace) 使用时，主内容会自动向左让位；独立使用时也可像下方示例一样放在含定位上下文的舞台中。需要带状态标签或图标的标题行，可用 `#header` 插槽整体替换。

<DemoBlock>
  <div style="position: relative; transform: translateZ(0); min-height: 320px; padding: 16px; overflow: hidden; background: var(--eb-ng-surface-subtle); border-radius: 8px; --eb-ng-shell-gap: 0px; --eb-ng-header-h: 0px; --eb-ng-content-pad: 12px; --eb-ng-content-pad-x: 12px; --eb-ng-inspector-w: 300px">
    <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 12px; max-width: calc(100% - 320px)">
      <p style="margin: 0; font-size: 13px; color: var(--eb-ng-text-secondary)">点击按钮在当前区域右侧停靠展开详情面板，按 Esc 键可直接关闭。</p>
      <eb-button type="primary" @click="dockedOpen = !dockedOpen">
        {{ dockedOpen ? '收起停靠面板' : '打开停靠面板' }}
      </eb-button>
    </div>
    <eb-inspector v-model="dockedOpen" docked @close="onDockedClose">
      <template #header>
        <div style="display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 0">
          <div style="display: flex; align-items: center; gap: 8px">
            <strong style="font-size: 15px">山海智能</strong>
            <eb-tag type="danger" effect="light" size="small">风险核对</eb-tag>
          </div>
          <span style="font-size: 12px; color: var(--eb-ng-text-muted)">EB-2026-1205 · 渠道：合作伙伴</span>
        </div>
      </template>
      <div style="display: flex; flex-direction: column; gap: 10px; font-size: 13px">
        <eb-alert type="warning" title="客户信用评级发生变化，请先核对合同条款" :closable="false" />
        <div><strong>联系人：</strong>林岚</div>
        <div><strong>负责人：</strong>周宁</div>
        <div><strong>订单金额：</strong>¥8,650</div>
      </div>
      <template #footer>
        <eb-button @click="dockedOpen = false">暂不处理</eb-button>
        <eb-button type="primary" @click="finishReview">标记已核对</eb-button>
      </template>
    </eb-inspector>
  </div>
</DemoBlock>

## 键盘与无障碍说明

- **Esc 防误关**：按下 `Esc` 时，如果页面上已经打开了更上层的对话框或命令面板（`.eb-overlay` / `.eb-command-palette`），`Inspector` 不会抢先关闭，把 `Esc` 留给上层浮层处理。
- **焦点管理**：桌面端打开后聚焦到面板本身，关闭时自动归还焦点给触发元素；窄屏（≤ 1220px）切换为 `role="dialog"` 与 `aria-modal="true"`，激活焦点圈禁并默认聚焦到关闭按钮。

## API

<ApiTable title="Inspector Props" :rows="[
  { name: 'model-value', desc: '是否展开面板（支持 v-model）', type: 'boolean', default: 'false' },
  { name: 'title', desc: '头部主标题（传入 #header 插槽时被替换）', type: 'string', default: '空字符串' },
  { name: 'subtitle', desc: '头部主标题下方的副标题', type: 'string', default: '空字符串' },
  { name: 'docked', desc: '宽屏（≥ 1221px）下停靠在右侧作为浮层，不占用文档流宽度', type: 'boolean', default: 'false' },
]" />

<ApiTable title="Inspector Slots" :rows="[
  { name: 'default', desc: '面板滚动正文区', type: '—', default: '—' },
  { name: 'header', desc: '替换标题与副标题区（右上角关闭按钮始终保留）', type: '—', default: '—' },
  { name: 'footer', desc: '固定在底部的操作按钮区，传入时才渲染底栏', type: '—', default: '—' },
]" />

<ApiTable title="Inspector Events" :rows="[
  { name: 'update:modelValue', desc: '面板开合状态变化', type: '(open: boolean) => void', default: '—' },
  { name: 'close', desc: '点击关闭按钮、遮罩或按 Esc 关闭时触发', type: '() => void', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const inlineItems = [
  { id: 'EB-2026-1206', customer: '云杉科技', owner: '蒋老师', project: 'Q4 续约', amount: '¥12,800', stage: '待审批' },
  { id: 'EB-2026-1205', customer: '山海智能', owner: '周宁', project: 'Q4 续约', amount: '¥8,650', stage: '风险核对' },
  { id: 'EB-2026-1204', customer: '拾光文化', owner: '周宁', project: '品牌焕新', amount: '¥4,200', stage: '待审批' },
]
const inlineActive = ref(inlineItems[0])
const inlineOpen = ref(true)

function selectInline(item) {
  inlineActive.value = item
  inlineOpen.value = true
}
function confirmInline() {
  EbMessage.success(`订单 ${inlineActive.value?.id} 已通过`)
  inlineOpen.value = false
}

const dockedOpen = ref(true)
function onDockedClose() {
  EbMessage.info('已关闭停靠面板')
}
function finishReview() {
  EbMessage.success('已标记风险核对完成')
  dockedOpen.value = false
}
</script>
