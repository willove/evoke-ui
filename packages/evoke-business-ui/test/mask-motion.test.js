import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 遮罩 + 动效的统一约定（见 styles/mask.css 与 styles/motion.css）
 *
 * 遮罩：只要盖在内容上，就必须是「半透明底 + 高斯模糊」。
 *       统一做法是元素挂 .eb-mask-blurred，强度取 --eb-mask-blur；
 *       唯一例外是 Tour（用超大 box-shadow 挖洞，模糊会连高亮目标一起糊掉）。
 *
 * 动效：浮层族的入场/出场时长与曲线取 --eb-motion-*，不再各写 0.28/0.32 与自定义贝塞尔；
 *       出现与消失都必须有过渡，不能 v-if 直接插拔。
 */

const here = dirname(fileURLToPath(import.meta.url))
const read = (rel) => readFileSync(resolve(here, '..', rel), 'utf8')

/** 允许「纯色、不模糊」的遮罩：挖洞式高亮，模糊会糊掉要指引的目标 */
const BLUR_EXCEPTIONS = ['tour']

/** 遮罩族的元素：类名 → 归属文件 */
const MASK_ELEMENTS = [
  { name: 'loading', vue: 'src/components/loading/src/loading.vue', cls: 'eb-loading-mask' },
  { name: 'spin', vue: 'src/components/spin/index.vue', cls: 'eb-spin__overlay' },
  { name: 'table', vue: 'src/components/table/index.vue', cls: 'eb-table__loading-mask' },
  { name: 'data-table', vue: 'src/components/data-table/index.vue', cls: 'eb-data-table__loading-mask' },
  { name: 'image-viewer', vue: 'src/components/image-viewer/index.vue', cls: 'eb-image-viewer__mask' },
  { name: 'action-sheet', vue: 'src/components/action-sheet/index.vue', cls: 'eb-action-sheet__overlay' },
  { name: 'app-layout', vue: 'src/components/app-layout/index.vue', cls: 'eb-layout__overlay' },
  { name: 'select-sheet', vue: 'src/components/select/index.vue', cls: 'eb-select__sheet-mask' },
  { name: 'picker-sheet', vue: 'src/components/date-picker/index.vue', cls: 'eb-picker__sheet-mask' },
  { name: 'inspector', vue: 'src/components/inspector/index.vue', cls: 'eb-inspector__backdrop' },
  { name: 'popper', vue: 'src/components/popper/index.vue', cls: 'eb-popper-mask' },
]

describe('遮罩：一律半透明 + 高斯模糊', () => {
  for (const item of MASK_ELEMENTS) {
    const skip = BLUR_EXCEPTIONS.includes(item.name)
    it(`${item.name} ${skip ? '（例外：不做模糊）' : '挂了 .eb-mask-blurred'}`, () => {
      const source = read(item.vue)
      expect(source).toContain(item.cls)
      const hasBlurClass = /eb-mask-blurred/.test(source)
      const hasInlineBlur = /is-modal-blur/.test(source)
      if (skip) expect(hasBlurClass).toBe(false)
      else expect(hasBlurClass || hasInlineBlur).toBe(true)
    })
  }

  it('模糊基类只声明模糊，不抢各组件的底色', () => {
    const css = read('src/styles/mask.css')
    expect(css).toMatch(/\.eb-mask-blurred\s*\{[\s\S]*backdrop-filter:\s*blur\(var\(--eb-mask-blur, 2px\)\)/)
    // 底色由组件自己给：基类里出现 background 说明有人又想把两种职责揉在一起
    expect(css).not.toMatch(/\.eb-mask-blurred\s*\{[^}]*background/)
  })

  it('加载类遮罩改成半透明底，背后内容还看得见', () => {
    expect(read('src/styles/variables.css')).toMatch(/--eb-loading-mask-bg:\s*rgba\(255,\s*255,\s*255,\s*0\.5/)
    expect(read('src/components/loading/src/style.css')).toMatch(/background-color:\s*var\(--eb-loading-mask-bg/)
    expect(read('src/components/table/style.css')).toMatch(/background-color:\s*var\(--eb-loading-mask-bg/)
    expect(read('src/components/data-table/style.css')).toMatch(/background-color:\s*var\(--eb-loading-mask-bg/)
  })

  it('暗色下加载遮罩有自己的底色，不是沿用浅色白', () => {
    expect(read('src/styles/dark.css')).toMatch(/--eb-loading-mask-bg:/)
  })
})

describe('动效：浮层族共用一套时长与曲线', () => {
  it('令牌齐备：入场、出场、两条曲线', () => {
    const css = read('src/styles/variables.css')
    expect(css).toMatch(/--eb-motion-duration:\s*0?\.\d+s/)
    expect(css).toMatch(/--eb-motion-duration-out:\s*0?\.\d+s/)
    expect(css).toMatch(/--eb-motion-duration-fast:\s*0?\.\d+s/)
    expect(css).toMatch(/--eb-motion-ease-out:/)
    expect(css).toMatch(/--eb-motion-ease-in:/)
  })

  it('出场不比入场慢：关掉要干脆', () => {
    const css = read('src/styles/variables.css')
    const num = (name) => Number(css.match(new RegExp(`${name}:\\s*(\\d*\\.?\\d+)s`))[1])
    expect(num('--eb-motion-duration-out')).toBeLessThan(num('--eb-motion-duration'))
  })

  it('浮层组件不再各写一套时长/贝塞尔', () => {
    const overlayStyles = [
      'src/components/dialog/style.css',
      'src/components/drawer/style.css',
      'src/components/inspector/style.css',
      'src/components/msgbox/src/style.css',
      'src/components/message/src/style.css',
      'src/components/notify/src/style.css',
      'src/components/action-sheet/style.css',
      'src/components/command-palette/style.css',
      'src/components/popper/style.css',
      'src/components/spin/style.css',
    ]
    for (const file of overlayStyles) {
      const css = read(file)
      // transition 声明里不许再出现写死的秒数或自定义贝塞尔（var() 的兜底值不算写死）
      const transitions = css.match(/transition(?:-duration|-timing-function)?:[^;]+;/g) ?? []
      const legacy = transitions.filter((line) => {
        const bare = line.replace(/var\([^)]*\)/g, '')
        return /(?:^|[\s,(])(?:0\.\d+|\d+)s\b/.test(bare) || /cubic-bezier/.test(bare)
      })
      expect(legacy, `${file} 里还有写死的时长/曲线：${legacy.join(' | ')}`).toEqual([])
    }
  })

  it('加载遮罩的出现与消失都有过渡，不是 v-if 直接插拔', () => {
    for (const file of ['src/components/table/index.vue', 'src/components/data-table/index.vue']) {
      const source = read(file)
      const idx = source.indexOf('loading-mask')
      const window = source.slice(Math.max(0, idx - 400), idx)
      expect(window, `${file} 的加载遮罩缺 Transition`).toMatch(/<Transition name="eb-fade">/)
    }
  })

  it('微动效也不写死曲线：全组件 CSS 的 transition 只许用令牌', () => {
    const dir = resolve(here, '../src/components')
    const walk = (folder) => {
      const out = []
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const full = resolve(folder, entry.name)
        if (entry.isDirectory()) out.push(...walk(full))
        else if (entry.name.endsWith('.css')) out.push(full)
      }
      return out
    }
    // gantt-progress 的条形增长是数据可视化时长（0.5s/0.6s），与交互反馈不是一类，明确放行
    const DURATION_EXCEPTIONS = ['gantt-progress']
    const offenders = []
    for (const file of walk(dir)) {
      const rel = file.split('/components/')[1]
      if (DURATION_EXCEPTIONS.some((name) => rel.startsWith(name))) continue
      const css = readFileSync(file, 'utf8')
      for (const line of css.match(/transition[^;]*;/g) ?? []) {
        const bare = line.replace(/var\([^)]*\)/g, '')
        if (/cubic-bezier|(?<![-\w])\d*\.?\d+m?s\b/.test(bare)) {
          offenders.push(`${rel}: ${line.trim()}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('没有自引用自定义属性——循环依赖会让整条 transition 静默失效', () => {
    const files = ['variables.css', 'tokens.css', 'dark.css', 'base.css', 'appearance.css', 'motion.css', 'mask.css']
    const offenders = []
    for (const file of files) {
      const css = read(`src/styles/${file}`)
      for (const decl of css.match(/--[\w-]+\s*:\s*var\(--[\w-]+\)\s*;/g) ?? []) {
        const name = decl.match(/--([\w-]+)\s*:/)[1]
        const ref = decl.match(/var\(--([\w-]+)\)/)[1]
        if (name === ref) offenders.push(`${file}: ${decl}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('动效预设存在，且带 reduced-motion 兜底（base.css 全局降级）', () => {
    const motion = read('src/styles/motion.css')
    expect(motion).toMatch(/\.eb-fade-enter-active/)
    expect(motion).toMatch(/\.eb-zoom-enter-active/)
    expect(read('src/styles/base.css')).toMatch(/prefers-reduced-motion: reduce/)
  })
})
