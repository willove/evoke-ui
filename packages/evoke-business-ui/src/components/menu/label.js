import { h, Fragment, Text } from 'vue'

/**
 * 菜单文本插槽归一化
 *
 * 折叠态的文字收缩/淡出规则挂在 `> span` 上，而实际写法有三种：
 *   <eb-menu-item>收件箱</eb-menu-item>              → 裸文本节点
 *   <eb-menu-item><eb-icon /> 收件箱</eb-menu-item>   → 图标 + 裸文本
 *   <eb-menu-item><eb-icon /><span>收件箱</span></eb-menu-item> → 已规范
 * 前两种的裸文本既选不中（CSS 无法命中文本节点），也不会参与过渡，折叠后只能被
 * 容器的 overflow:hidden 硬裁——表现就是文字没移除干净、残余宽度把图标推离中轴。
 * 故在渲染期统一把非空白文本包成 span（含 v-for 产生的 Fragment），让三种写法行为一致。
 */
export function normalizeMenuLabel(vnodes) {
  const out = []
  for (const vnode of vnodes ?? []) {
    if (vnode == null || typeof vnode === 'boolean') continue
    if (vnode.type === Fragment && Array.isArray(vnode.children)) {
      out.push(h(Fragment, null, normalizeMenuLabel(vnode.children)))
      continue
    }
    if (vnode.type === Text) {
      const text = String(vnode.children ?? '')
      // 图标与文案之间的排版空格：包成 span 会多出一个 flex 子项（多吃一次 gap），直接丢弃
      if (!text.trim()) continue
      out.push(h('span', null, text))
      continue
    }
    out.push(vnode)
  }
  return out
}

/**
 * 归一化结果的宿主组件（稳定的函数式组件：避免 `:is="fn"` 每次渲染换引用导致子树重建）
 */
export const MenuLabel = (props) => props.nodes
