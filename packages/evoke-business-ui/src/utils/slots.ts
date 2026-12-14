/**
 * 插槽内容判定。
 *
 * `$slots.x` 只代表「插槽被声明过」：业务写 `<template v-if="cond" #x>` 时，
 * 条件为假插槽依然存在，只返回一个注释节点。按实际 VNode 判断才可靠——
 * 注释、空白文本、空 Fragment 都不算内容。
 *
 * 用于两处：可选槽决定是否进入布局（data-workspace），以及无内容的浮起面板
 * 不再留一块白底（inspector）。
 */
import { Comment, Fragment, Text } from 'vue'
import type { VNode } from 'vue'

type SlotFn = (() => VNode[] | undefined) | undefined

function hasContent(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return false
  return nodes.some((node) => {
    if (node == null) return false
    if (typeof node === 'string') return node.trim() !== ''
    if (typeof node === 'number') return true
    const vnode = node as VNode
    if (vnode.type === Comment) return false
    if (vnode.type === Text) return String(vnode.children ?? '').trim() !== ''
    if (vnode.type === Fragment) return hasContent(vnode.children)
    return true
  })
}

export function hasSlotContent(slot: SlotFn): boolean {
  if (!slot) return false
  return hasContent(slot())
}
