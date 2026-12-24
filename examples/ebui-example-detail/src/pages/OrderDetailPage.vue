<template>
  <div class="od-page">
    <template v-if="view === 'detail'">
      <eb-page-header
        title="订单详情"
        :subtitle="`${order.orderNo} · ${order.createdAt}`"
        show-back
        back-text="订单列表"
        @back="backToList"
      >
        <template #tags>
          <eb-status-tag :value="order.status" :statuses="ORDER_STATUS" />
        </template>
        <template #actions>
          <eb-button v-if="order.status === 'processing'" type="primary" @click="openShip">确认发货</eb-button>
          <eb-button v-else type="primary" @click="openRemark">修改备注</eb-button>
          <eb-button v-if="order.status === 'processing'" @click="openRemark">修改备注</eb-button>
          <eb-button v-if="order.status === 'processing'" :disabled="order.urged" @click="urgeShip">
            {{ order.urged ? '已提醒发货' : '提醒发货' }}
          </eb-button>
          <eb-popconfirm
            v-if="canCancel"
            title="取消后订单将终止流转，确认取消该订单？"
            icon-type="danger"
            @confirm="cancelOrder"
          >
            <eb-button type="danger" plain>取消订单</eb-button>
          </eb-popconfirm>
        </template>
      </eb-page-header>

      <eb-section-card title="订单概览" class="od-block">
        <eb-steps :active="progressActive" align-center finish-status="success" class="od-steps">
          <eb-step title="提交订单" :description="order.createdAt.slice(5, 16)" :status="order.status === 'cancelled' ? 'error' : undefined" />
          <eb-step title="付款成功" :description="order.paidAt ? order.paidAt.slice(5, 16) : '等待买家付款'" />
          <eb-step title="商品出库" :description="order.shippedAt ? order.shippedAt.slice(5, 16) : '仓配拣货处理中'" />
          <eb-step title="交易完成" description="确认收货后结算" />
        </eb-steps>
        <eb-detail-descriptions :column="3" :border="false" :data="order" :items="baseItems">
          <template #payStatus="{ value }">
            <eb-status-tag :value="value" :statuses="PAY_STATUS" />
          </template>
        </eb-detail-descriptions>
      </eb-section-card>

      <eb-row :gutter="16" class="od-grid">
        <eb-col :xs="24" :lg="16">
          <eb-section-card title="商品与履约">
            <eb-tabs v-model="activeTab">
              <eb-tab-pane label="商品明细" name="goods">
                <eb-data-table
                  :columns="goodsColumns"
                  :data="goods"
                  :show-pagination="false"
                  :show-total="false"
                >
                  <template #name="{ row }">
                    <eb-cell-stack :main="row.name" :sub="row.spec" />
                  </template>
                  <template #price="{ row }">{{ money(row.price) }}</template>
                  <template #subtotal="{ row }">{{ money(row.subtotal) }}</template>
                </eb-data-table>
                <div class="od-goods-summary">
                  <span>商品金额 {{ money(order.goodsAmount) }}</span>
                  <span>运费 {{ order.freight ? money(order.freight) : '¥0.00' }}</span>
                  <span>优惠 {{ discountText }}</span>
                  <strong>实付 {{ money(order.payAmount) }}</strong>
                </div>
              </eb-tab-pane>

              <eb-tab-pane label="发货记录" name="shipments">
                <eb-data-table
                  :columns="shipColumns"
                  :data="shipments"
                  :show-pagination="false"
                  :show-total="false"
                >
                  <template #trackingNo="{ row }">
                    <eb-button text type="primary" size="small" @click="openLogistics(row)">{{ row.trackingNo }}</eb-button>
                  </template>
                  <template #status="{ row }">
                    <eb-tag :type="shipStatusType(row.status)" effect="plain">{{ row.status }}</eb-tag>
                  </template>
                </eb-data-table>
                <div v-if="!shipments.length" class="od-empty">
                  <eb-empty description="暂无发货记录" />
                </div>
              </eb-tab-pane>

              <eb-tab-pane label="审计日志" name="audit" lazy>
                <div class="od-audit">
                  <eb-audit-timeline :items="auditLogs" />
                </div>
              </eb-tab-pane>
            </eb-tabs>
          </eb-section-card>
        </eb-col>

        <eb-col :xs="24" :lg="8">
          <eb-section-card title="买家信息" class="od-side-card">
            <div class="od-buyer">
              <eb-avatar :size="40">{{ order.buyer.nickname.slice(0, 1) }}</eb-avatar>
              <div class="od-buyer__meta">
                <div class="od-buyer__name">{{ order.buyer.nickname }}</div>
                <div class="od-buyer__level">{{ memberLevel }}会员</div>
              </div>
            </div>
            <eb-detail-descriptions :column="1" :border="false" :data="order" :items="buyerItems" />
            <eb-button text type="primary" class="od-member-btn" @click="memberVisible = true">查看会员档案</eb-button>
          </eb-section-card>

          <eb-section-card title="收货信息" class="od-side-card">
            <eb-detail-descriptions :column="1" :border="false" :data="order.receiver" :items="receiverItems" />
          </eb-section-card>

          <eb-section-card title="结算摘要" class="od-side-card">
            <div class="od-summary-row">
              <span>商品金额</span><span>{{ money(order.goodsAmount) }}</span>
            </div>
            <div class="od-summary-row">
              <span>运费</span><span>{{ order.freight ? money(order.freight) : '免运费' }}</span>
            </div>
            <div class="od-summary-row">
              <span>优惠</span><span>{{ discountText }}</span>
            </div>
            <eb-divider />
            <div class="od-summary-row od-summary-row--pay">
              <span>实付金额</span><strong>{{ money(order.payAmount) }}</strong>
            </div>
            <div class="od-summary-row od-summary-row__hint">
              <span>支付方式</span><span>{{ order.payMethod }}</span>
            </div>
          </eb-section-card>
        </eb-col>
      </eb-row>
    </template>

    <template v-else>
      <eb-page-header title="订单列表" subtitle="点击任一订单查看履约详情、发货记录与审计留痕">
        <template #actions>
          <eb-button type="primary" @click="resetFilters">重置筛选</eb-button>
        </template>
      </eb-page-header>
      <eb-section-card title="订单记录" class="od-block">
        <template #extra>
          <div class="od-list-filters">
            <eb-input v-model="listKeyword" placeholder="搜索订单号或买家" clearable style="width: 220px">
              <template #prefix><eb-icon name="search" :size="14" /></template>
            </eb-input>
            <eb-select v-model="listStatus" :options="statusOptions" style="width: 132px" />
          </div>
        </template>
        <eb-data-table
          :columns="listColumns"
          :data="filteredOrders"
          :show-pagination="false"
          :show-total="false"
          :operations-width="110"
          :operations-fixed="false"
        >
          <template #buyer="{ row }">
            <eb-cell-stack :main="row.buyer.nickname" :sub="row.channel" />
          </template>
          <template #payAmount="{ row }">{{ money(row.payAmount) }}</template>
          <template #status="{ row }">
            <eb-status-tag :value="row.status" :statuses="ORDER_STATUS" />
          </template>
          <template #operations="{ row }">
            <eb-button text type="primary" size="small" @click="selectOrder(row.orderNo)">查看详情</eb-button>
          </template>
        </eb-data-table>
      </eb-section-card>
    </template>

    <eb-dialog v-model="remarkVisible" title="修改订单备注" width="480px">
      <eb-form :model="remarkForm" label-width="72px">
        <eb-form-item label="备注">
          <eb-textarea v-model="remarkForm.remark" :rows="4" maxlength="200" show-word-limit placeholder="内部协作备注，不对买家展示" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="remarkVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveRemark">保存</eb-button>
      </template>
    </eb-dialog>

    <eb-dialog v-model="shipVisible" title="确认发货" width="480px">
      <eb-form :model="shipForm" label-width="80px">
        <eb-form-item label="承运商">
          <eb-select v-model="shipForm.company" style="width: 100%">
            <eb-option label="顺丰速运" value="顺丰速运" />
            <eb-option label="京东物流" value="京东物流" />
            <eb-option label="中通快递" value="中通快递" />
          </eb-select>
        </eb-form-item>
        <eb-form-item label="运单号">
          <eb-input v-model="shipForm.trackingNo" placeholder="请输入物流运单号" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="shipVisible = false">取消</eb-button>
        <eb-button type="primary" @click="confirmShip">确认出库</eb-button>
      </template>
    </eb-dialog>

    <eb-dialog v-model="memberVisible" :title="`${order.buyer.nickname} 的会员档案`" width="520px">
      <eb-detail-descriptions :column="2" :border="false" :data="memberProfile" :items="memberItems" />
    </eb-dialog>

    <eb-dialog v-model="logisticsVisible" title="物流轨迹" width="500px">
      <div v-if="activeShipment" class="od-logistics">
        <eb-detail-descriptions :column="2" :border="false" :data="activeShipment" :items="logisticsItems" />
        <ul class="od-trace-list">
          <li v-for="(trace, i) in activeShipment.traces" :key="i" :class="{ 'is-latest': i === 0 }">
            <span class="od-trace-list__time">{{ trace.time }}</span>
            <span>{{ trace.text }}</span>
          </li>
        </ul>
      </div>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { order as seedOrder, goods as seedGoods, shipments as seedShipments, auditLogs as seedAudit, ORDER_STATUS, PAY_STATUS } from './mock.js'

const canCancel = computed(() => ['unpaid', 'processing'].includes(order.value.status))
const PROGRESS = { unpaid: 0, processing: 1, shipped: 2, completed: 4, cancelled: 1 }

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function stamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function money(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const detailList = reactive([
  {
    order: { ...clone(seedOrder), urged: false, shippedAt: '' },
    goods: clone(seedGoods),
    shipments: reactive([{ ...clone(seedShipments[0]), traces: [
      { time: '09-06 10:12', text: '包裹已进入上海青浦分拣中心，等待干线发运' },
      { time: '09-06 08:40', text: '仓配完成拣货复核，生成运单' },
    ] }]),
    auditLogs: reactive(clone(seedAudit)),
    member: { level: '金牌', since: '2023-04-12', totalOrders: 26, totalSpent: 38420, city: '上海市', credit: '信用良好，无售后纠纷' },
  },
])

const extraSeeds = [
  { orderNo: 'SO-2026-1218-00912', status: 'unpaid', payStatus: 'unpaid', buyer: '周予安', channel: '抖音小店', amount: 599, freight: 12, discount: 0, pay: 611, goodsName: '深睡护颈枕', tracking: 'SF1390009001001' },
  { orderNo: 'SO-2026-1220-00935', status: 'shipped', payStatus: 'paid', buyer: '林一诺', channel: '天猫旗舰店', amount: 899, freight: 0, discount: 60, pay: 839, goodsName: '恒温记忆棉床垫', tracking: 'JDVA0021883765' },
  { orderNo: 'SO-2026-1221-00941', status: 'completed', payStatus: 'paid', buyer: '陈默', channel: '微信小程序', amount: 1299, freight: 0, discount: 100, pay: 1199, goodsName: '白鹅绒春秋被', tracking: 'SF1390009001028' },
  { orderNo: 'SO-2026-1222-00956', status: 'processing', payStatus: 'paid', buyer: '赵星野', channel: 'App', amount: 1098, freight: 0, discount: 50, pay: 1048, goodsName: '抗菌纤维被', tracking: 'ZT8045110298' },
  { orderNo: 'SO-2026-1223-00968', status: 'shipped', payStatus: 'paid', buyer: '沈之南', channel: '京东旗舰店', amount: 3298, freight: 0, discount: 300, pay: 2998, goodsName: '天然乳胶床垫', tracking: 'SF1390009001066' },
]

extraSeeds.forEach((s, index) => {
  const o = clone(seedOrder)
  detailList.push({
    order: {
      ...o,
      orderNo: s.orderNo,
      status: s.status,
      payStatus: s.payStatus,
      channel: s.channel,
      buyer: { ...o.buyer, nickname: s.buyer, phone: `139****10${20 + index}` },
      goodsAmount: s.amount,
      freight: s.freight,
      discount: -s.discount,
      payAmount: s.pay,
      urged: false,
      shippedAt: s.status === 'shipped' || s.status === 'completed' ? `${o.createdAt.slice(0, 11)}10:30:00` : '',
    },
    goods: [{ id: `G-${index + 20}`, name: s.goodsName, spec: '标准尺寸', price: s.amount, count: 1, subtotal: s.amount }],
    shipments: reactive(s.status === 'shipped' || s.status === 'completed' ? [{
      id: `S-${index + 2}`,
      batch: '第一包',
      company: s.tracking.startsWith('SF') ? '顺丰速运' : '京东物流',
      trackingNo: s.tracking,
      status: s.status === 'completed' ? '已签收' : '运输中',
      count: 1,
      planAt: '预计 48 小时内送达',
      traces: [
        { time: '12-23 09:20', text: '包裹已到达收件城市分拨中心' },
        { time: '12-22 19:40', text: '干线班车发出，运输途中' },
      ],
    }] : []),
    auditLogs: reactive([
      { id: `seed-${index}-2`, operator: '系统', action: '订单状态流转', createdAt: o.createdAt, detail: `当前状态：${s.status}` },
      { id: `seed-${index}-1`, operator: s.buyer, action: '创建了订单', createdAt: o.createdAt, detail: `来源：${s.channel}` },
    ]),
    member: { level: index % 2 ? '银牌' : '金牌', since: '2024-06-18', totalOrders: 8 + index * 3, totalSpent: 8600 + index * 2140, city: o.receiver.region, credit: '信用良好' },
  })
})

const view = ref('detail')
const currentDetail = ref(detailList[0])
const order = computed(() => currentDetail.value.order)
const goods = computed(() => currentDetail.value.goods)
const shipments = computed(() => currentDetail.value.shipments)
const auditLogs = computed(() => currentDetail.value.auditLogs)
const memberLevel = computed(() => currentDetail.value.member.level)
const discountText = computed(() => `-${money(Math.abs(order.value.discount))}`)

const progressActive = computed(() => PROGRESS[order.value.status] ?? 1)
const activeTab = ref('goods')

const baseItems = [
  { prop: 'orderNo', label: '订单号', span: 2 },
  { prop: 'payStatus', label: '支付状态', slot: 'payStatus' },
  { prop: 'channel', label: '下单渠道' },
  { prop: 'paidAt', label: '付款时间', formatter: (v) => v || '未付款' },
  { prop: 'invoice', label: '发票', span: 2 },
  { prop: 'remark', label: '内部备注', span: 3 },
]

const buyerItems = [
  { prop: 'buyer.phone', label: '手机号' },
  { prop: 'buyer.id', label: '会员编号' },
  { prop: 'createdAt', label: '下单时间' },
]

const receiverItems = [
  { prop: 'name', label: '收件人' },
  { prop: 'phone', label: '联系电话' },
  { prop: 'region', label: '所在地区' },
  { prop: 'address', label: '详细地址' },
]

const memberProfile = computed(() => ({
  nickname: order.value.buyer.nickname,
  phone: order.value.buyer.phone,
  id: order.value.buyer.id,
  level: `${currentDetail.value.member.level}会员`,
  since: currentDetail.value.member.since,
  totalOrders: `${currentDetail.value.member.totalOrders} 单`,
  totalSpent: money(currentDetail.value.member.totalSpent),
  city: currentDetail.value.member.city,
  credit: currentDetail.value.member.credit,
}))

const memberItems = [
  { prop: 'nickname', label: '昵称' },
  { prop: 'phone', label: '手机号' },
  { prop: 'id', label: '会员编号' },
  { prop: 'level', label: '会员等级' },
  { prop: 'since', label: '入会时间' },
  { prop: 'totalOrders', label: '累计订单' },
  { prop: 'totalSpent', label: '累计消费' },
  { prop: 'credit', label: '信用记录', span: 2 },
]

const goodsColumns = [
  { prop: 'name', label: '商品', slot: 'name', minWidth: 200 },
  { prop: 'price', label: '单价', slot: 'price', align: 'right', width: 100 },
  { prop: 'count', label: '数量', align: 'right', width: 64 },
  { prop: 'subtotal', label: '小计', slot: 'subtotal', align: 'right', width: 110 },
]

const shipColumns = [
  { prop: 'batch', label: '包裹', width: 80 },
  { prop: 'company', label: '承运商', width: 100 },
  { prop: 'trackingNo', label: '运单号（点击查看轨迹）', slot: 'trackingNo', minWidth: 180 },
  { prop: 'count', label: '件数', align: 'right', width: 64 },
  { prop: 'status', label: '状态', slot: 'status', width: 92 },
  { prop: 'planAt', label: '时效说明', width: 150 },
]

function shipStatusType(status) {
  if (status === '已签收') return 'success'
  if (status === '运输中') return 'primary'
  if (status === '异常') return 'danger'
  return 'warning'
}

function urgeShip() {
  if (order.value.status !== 'processing' || order.value.urged) return
  order.value.urged = true
  addAudit('运营小助', '已发送催发通知', '通过仓配工作台向仓库推送优先出库提醒', [{ field: '催发次数', before: 0, after: 1 }])
  EbMessage.success('已发送催发通知并写入审计日志')
}

function cancelOrder() {
  order.value.status = 'cancelled'
  order.value.payStatus = 'refunding'
  addAudit('运营小助', '取消了订单', '买家申请取消，原路退款')
  EbMessage.warning('订单已取消，退款将原路退回')
}

const remarkVisible = ref(false)
const remarkForm = reactive({ remark: '' })

function openRemark() {
  remarkForm.remark = order.value.remark
  remarkVisible.value = true
}

function saveRemark() {
  if (!remarkForm.remark.trim()) {
    EbMessage.warning('备注内容不能为空')
    return
  }
  const before = order.value.remark || '（空）'
  order.value.remark = remarkForm.remark.trim()
  addAudit('运营小助', '修改了订单备注', '内部协作备注', [{ field: '备注', before, after: order.value.remark }])
  remarkVisible.value = false
  EbMessage.success('备注已更新')
}

const shipVisible = ref(false)
const shipForm = reactive({ company: '顺丰速运', trackingNo: '' })

function openShip() {
  shipForm.company = '顺丰速运'
  shipForm.trackingNo = `SF139000${String(Date.now()).slice(-7)}`
  shipVisible.value = true
}

function confirmShip() {
  if (!shipForm.trackingNo.trim()) {
    EbMessage.warning('请输入运单号')
    return
  }
  order.value.status = 'shipped'
  order.value.shippedAt = stamp()
  shipments.value.push({
    id: `S-${Date.now()}`,
    batch: `第${shipments.value.length + 1}包`,
    company: shipForm.company,
    trackingNo: shipForm.trackingNo.trim(),
    status: '运输中',
    count: goods.value.reduce((n, g) => n + g.count, 0),
    planAt: '预计 48 小时内送达',
    traces: [
      { time: order.value.shippedAt.slice(5, 16), text: '仓库已出库并交接承运商揽收' },
    ],
  })
  addAudit('运营小助', '确认订单发货', `${shipForm.company} · ${shipForm.trackingNo.trim()}`)
  shipVisible.value = false
  activeTab.value = 'shipments'
  EbMessage.success('已确认出库，订单进入已发货状态')
}

const memberVisible = ref(false)
const logisticsVisible = ref(false)
const activeShipment = ref(null)
const logisticsItems = [
  { prop: 'company', label: '承运商' },
  { prop: 'trackingNo', label: '运单号' },
  { prop: 'status', label: '当前状态' },
  { prop: 'count', label: '包裹件数' },
]

function openLogistics(row) {
  activeShipment.value = row
  logisticsVisible.value = true
}

function addAudit(operator, action, detail, diff) {
  auditLogs.value.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    operator,
    action,
    detail,
    diff,
    createdAt: stamp(),
  })
}

const listKeyword = ref('')
const listStatus = ref('all')
const statusOptions = [{ label: '全部状态', value: 'all' }, ...ORDER_STATUS]
const listColumns = [
  { prop: 'orderNo', label: '订单号', width: 190 },
  { prop: 'buyer', label: '买家与渠道', slot: 'buyer', minWidth: 150 },
  { prop: 'payAmount', label: '实付金额', slot: 'payAmount', align: 'right', width: 110 },
  { prop: 'status', label: '状态', slot: 'status', width: 96 },
  { prop: 'createdAt', label: '下单时间', width: 170 },
]

const orderSummaries = computed(() => detailList.map((d) => d.order))
const filteredOrders = computed(() => {
  const kw = listKeyword.value.trim()
  return orderSummaries.value.filter((o) => {
    const hitStatus = listStatus.value === 'all' || o.status === listStatus.value
    const hitKw = !kw || o.orderNo.includes(kw) || o.buyer.nickname.includes(kw)
    return hitStatus && hitKw
  })
})

function selectOrder(orderNo) {
  const found = detailList.find((d) => d.order.orderNo === orderNo)
  if (!found) return
  currentDetail.value = found
  activeTab.value = 'goods'
  view.value = 'detail'
}

function backToList() {
  view.value = 'list'
}

function resetFilters() {
  listKeyword.value = ''
  listStatus.value = 'all'
}
</script>

<style scoped>
.od-page {
  max-width: 1280px;
  margin: 0 auto;
}
.od-block {
  margin-top: var(--eb-space-4);
}
.od-steps {
  margin-bottom: var(--eb-space-4);
}
.od-grid {
  margin-top: var(--eb-space-4);
}
.od-side-card {
  margin-bottom: var(--eb-space-4);
}
.od-goods-summary {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--eb-space-4);
  padding-top: var(--eb-space-4);
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.od-goods-summary strong {
  font-size: var(--eb-font-size-lg);
  color: var(--eb-text);
}
.od-empty {
  padding: var(--eb-space-4) 0;
}
.od-audit {
  padding: var(--eb-space-2) 0;
}
.od-buyer {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}
.od-buyer__name {
  font-weight: 600;
  color: var(--eb-text);
}
.od-buyer__level {
  margin-top: 2px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.od-member-btn {
  margin-top: var(--eb-space-2);
  padding-left: 0;
}
.od-summary-row {
  display: flex;
  justify-content: space-between;
  padding: var(--eb-space-1) 0;
  color: var(--eb-text-secondary);
}
.od-summary-row--pay {
  font-size: var(--eb-font-size-lg);
  color: var(--eb-text);
}
.od-summary-row--pay strong {
  font-weight: 600;
}
.od-summary-row__hint {
  margin-top: var(--eb-space-1);
  font-size: var(--eb-font-small);
}
.od-list-filters {
  display: flex;
  gap: var(--eb-space-2);
}
.od-logistics {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.od-trace-list {
  list-style: none;
  margin: 0;
  padding: 0 0 0 var(--eb-space-4);
  border-left: 1px solid var(--eb-border-strong);
}
.od-trace-list li {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: var(--eb-space-4);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}
.od-trace-list li.is-latest {
  color: var(--eb-text);
}
.od-trace-list__time {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
</style>
