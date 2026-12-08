/**
 * useDigitRoll — 按位数字滚轮（EbStatCard 使用；toDigitTokens / rollDirection 亦供 EbStatistic 复用）
 *
 * 把格式化后的数值文本按字符拆成 token：
 * - 数字位按所在数位建键（整数位从右往左 i0/i1/…，小数位从小数点往后 f0/f1/…），
 *   增减位数时低位键保持不变，避免未变动的位跟着翻动；
 * - 千分位分隔符绑定右侧数位，小数点与其它符号静态渲染；
 * - 滚轮排三轮 0–9（共 30 行：0..9 供向下借位、10..19 为中立位、20..29 供向上进位），
 *   无论跨过 9→0 还是 0→9 都有实体数字承接，不会滚进空白区。
 */
import { reactive, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { inBrowser } from '../utils/dom'

export const ROLL_BASE = 10
export const ROLL_ROWS = 30

/** 把写好的数值拆成一个个字符 token */
export function toDigitTokens(text) {
  const chars = [...String(text)]
  const dotAt = chars.lastIndexOf('.')
  const fracStart =
    dotAt >= 0 && chars.slice(dotAt + 1).every((ch) => ch >= '0' && ch <= '9')
      ? dotAt + 1
      : chars.length
  const fracCount = chars.length - fracStart
  const tokens = []
  let intPos = 0
  let seen = 0
  for (let i = chars.length - 1; i >= 0; i -= 1) {
    const ch = chars[i]
    if (ch >= '0' && ch <= '9') {
      if (i >= fracStart) {
        tokens.unshift({ key: `f${fracCount - 1 - seen}`, digit: Number(ch) })
        seen += 1
      } else {
        tokens.unshift({ key: `i${intPos}`, digit: Number(ch) })
        intPos += 1
      }
    } else if (i === dotAt && fracStart < chars.length) {
      tokens.unshift({ key: 'dot', char: ch })
    } else if ((ch === ',' || ch === '，' || ch === ' ') && intPos > 0 && intPos % 3 === 0) {
      tokens.unshift({ key: `sep${intPos}`, char: ch })
    } else {
      tokens.unshift({ key: `c${i}`, char: ch })
    }
  }
  return tokens
}

/** 滚动方向：两端都能解析出有效数字时按数值增减，否则按字符串序 */
export function rollDirection(prevText, text) {
  const num = (s) => Number(String(s).replace(/[^\d.-]/g, ''))
  const a = prevText === '' ? NaN : num(prevText)
  const b = text === '' ? NaN : num(text)
  if (Number.isFinite(a) && Number.isFinite(b) && a !== b) return b > a ? 1 : -1
  return text > prevText ? 1 : -1
}

/**
 * @param {import('vue').Ref<string>} textRef 展示文本响应式引用
 * @param {object} options
 * @param {() => boolean} options.enabled 是否开启按位翻动
 * @param {() => number} [options.duration] 单次翻动时长（ms），默认 320
 * @param {() => boolean} [options.appear] 挂载首帧后是否执行一次入场翻动（SSR 仍输出终值，无水合不一致）
 * @param {string} options.lineVar CSS 行高变量名（如 '--eb-stat-card-line'）
 */
export function useDigitRoll(textRef, { enabled, duration = () => 320, appear = () => false, lineVar }) {
  const digitTokens = ref(toDigitTokens(textRef.value))
  const rolls = reactive({})
  for (const t of digitTokens.value) {
    if (t.digit != null) rolls[t.key] = ROLL_BASE + t.digit
  }

  /** 为真时滚轮直接落位、不做过渡（落起点、滚完后归位这两步用） */
  const instant = ref(false)
  let generation = 0
  let settleTimer = null
  let frame = null

  function rollStyle(t) {
    const pos = rolls[t.key] ?? ROLL_BASE + t.digit
    const ms = Math.max(0, Number(duration()) || 320)
    return {
      transform: `translateY(calc(${-pos} * var(${lineVar})))`,
      transitionDuration: `${ms}ms`,
    }
  }

  function cancelRoll() {
    generation += 1
    if (settleTimer !== null) clearTimeout(settleTimer)
    if (frame !== null) cancelAnimationFrame(frame)
    settleTimer = null
    frame = null
  }
  onBeforeUnmount(cancelRoll)

  async function runPlan(plan) {
    if (!plan.length) return
    const mine = generation
    const ms = Math.max(0, Number(duration()) || 320)
    instant.value = true
    for (const p of plan) rolls[p.key] = ROLL_BASE + p.from
    await nextTick()
    if (mine !== generation) return
    // 双帧提交：确保浏览器先落定无过渡起点，再开过渡滑向目标，避免单帧内被样式合并跳过动画
    frame = requestAnimationFrame(() => {
      if (mine !== generation) return
      frame = requestAnimationFrame(() => {
        frame = null
        if (mine !== generation) return
        instant.value = false
        for (const p of plan) rolls[p.key] = p.target
        settleTimer = setTimeout(() => {
          settleTimer = null
          if (mine !== generation) return
          instant.value = true
          for (const p of plan) rolls[p.key] = ROLL_BASE + p.to
          nextTick(() => {
            if (mine === generation) instant.value = false
          })
        }, ms + 60)
      })
    })
  }

  onMounted(() => {
    if (!inBrowser() || !enabled() || !appear()) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return
    const plan = []
    for (const t of digitTokens.value) {
      if (t.digit == null) continue
      const to = t.digit
      const from = to === 0 ? 7 : Math.max(0, to - 4)
      const target = to === 0 ? ROLL_BASE + 10 : ROLL_BASE + to
      plan.push({ key: t.key, from, to, target })
    }
    if (plan.length) {
      cancelRoll()
      runPlan(plan)
    }
  })

  watch([textRef, enabled], async ([text, on], old) => {
    const prevText = String(old?.[0] ?? '')
    const tokens = toDigitTokens(String(text))
    const previous = new Map(
      digitTokens.value.filter((t) => t.digit != null).map((t) => [t.key, t.digit]),
    )
    digitTokens.value = tokens
    cancelRoll()
    instant.value = false
    if (!on) {
      for (const t of tokens) {
        if (t.digit != null) rolls[t.key] = ROLL_BASE + t.digit
      }
      return
    }

    const dir = rollDirection(prevText, String(text))
    const plan = []
    for (const t of tokens) {
      if (t.digit == null) continue
      const from = previous.has(t.key)
        ? previous.get(t.key)
        : dir > 0
          ? (t.digit + 9) % 10
          : (t.digit + 1) % 10
      const to = t.digit
      if (from === to) {
        rolls[t.key] = ROLL_BASE + to
        continue
      }
      let target = ROLL_BASE + to
      if (dir > 0 ? to < from : to > from) target += dir * 10
      plan.push({ key: t.key, from, to, target })
    }
    await runPlan(plan)
  })

  return {
    digitTokens,
    instant,
    rollStyle,
    ROLL_ROWS,
  }
}
