import { skeletonIdFromPath } from './harness.js'

/**
 * 自动发现所有包的配方骨架：新增配方只要骨架落在 contracts/skeletons/ 即被纳入，
 * 不需要改 harness 里的手工映射表。
 */
const modules = import.meta.glob('../../../packages/*/contracts/skeletons/*.vue', { eager: true })

export const skeletonMap = Object.freeze(
  Object.fromEntries(
    Object.entries(modules).map(([path, mod]) => [skeletonIdFromPath(path), mod.default]),
  ),
)

export const skeletonIds = Object.freeze(Object.keys(skeletonMap).sort())
