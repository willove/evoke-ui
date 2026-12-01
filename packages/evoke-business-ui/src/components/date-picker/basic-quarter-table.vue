<template>
  <table class="eb-month-table eb-quarter-table" cellspacing="0" cellpadding="0">
    <tbody>
      <tr>
        <td
          v-for="cell in cells"
          :key="cell.key"
          :class="cellClass(cell)"
          @click="handleClick(cell)"
        >
          <div class="eb-date-table-cell">
            <span class="eb-date-table-cell__text">{{ cell.text }}</span>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
/**
 * BasicQuarterTable — 季度网格（Q1-Q4，一行 4 列，复用 .eb-month-table 结构类）
 * pick 载荷为该季度第一天（dayjs）
 */
import { computed } from 'vue'
import { dayjs } from './utils'

defineOptions({ name: 'EbBasicQuarterTable' })

const props = defineProps({
  /** 视图年份（dayjs，取 year） */
  viewYear: { type: Object, required: true },
  /** 单选选中（dayjs|null） */
  selected: { type: Object, default: null },
  disabledDate: { type: Function, default: null },
})

const emit = defineEmits(['pick'])

const cells = computed(() =>
  [0, 1, 2, 3].map((i) => ({
    index: i,
    quarter: props.viewYear.month(i * 3).startOf('month'),
    text: `Q${i + 1}`,
    key: `${props.viewYear.year()}-Q${i + 1}`,
  }))
)

const today = dayjs()

function isDisabled(cell) {
  if (!props.disabledDate) return false
  // 季度末仍被禁用才整格禁用（与月份网格用月末判断保持一致）
  return !!props.disabledDate(cell.quarter.add(3, 'month').subtract(1, 'day').toDate())
}

function cellClass(cell) {
  const cls = []
  const sameYear = today.year() === cell.quarter.year()
  if (sameYear && Math.floor(today.month() / 3) === cell.index) cls.push('today')
  if (isDisabled(cell)) {
    cls.push('disabled')
    return cls
  }
  if (
    props.selected &&
    props.selected.year() === cell.quarter.year() &&
    Math.floor(props.selected.month() / 3) === cell.index
  ) {
    cls.push('current')
  }
  return cls
}

function handleClick(cell) {
  if (isDisabled(cell)) return
  emit('pick', cell.quarter)
}
</script>
