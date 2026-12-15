/**
 * 文档站元信息：版本号单一出处
 *
 * 曾经首页（docs-web/index.md 两处）与内页页头（Layout.vue）各自手写 vX.Y.Z，
 * 发版时漏改一处就会出现同一站点两个版本号。统一从包 package.json 读取，
 * 发版只改 packages/evoke-ui/package.json。
 */
import uiPkg from '../../../packages/evoke-ui/package.json'

export const UI_VERSION = uiPkg.version
