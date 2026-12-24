# 更新记录

evoke-ui 的版本演进，最新在上。完整的变更明细（含行为变化与升级注意事项）
见仓库根目录 CHANGELOG，或 [GitHub Releases](https://github.com/willove/evoke-ui/releases)。

<EvTimeline :items="releases">
  <template #description="{ item }">
    <ul class="cl-list">
      <li v-for="b in item.bullets" :key="b">{{ b }}</li>
    </ul>
  </template>
</EvTimeline>

<script setup>
const releases = [
  {
    tag: 'v1.3.0',
    date: '2026-12-25',
    title: '官网组件 ARIA 键盘交互 · 标题层级 titleTag · 定价卡链接动作',
    bullets: [
      'FAQ 对齐 WAI-ARIA Accordion：aria-controls/region/inert 关联，支持上下方向键循环与 Home/End 跳首尾问题；SearchBox 远程下拉改为标准 combobox + aria-activedescendant，移除 option 内嵌按钮',
      'Section / FeatureGrid / Cta / PricingCard 新增 titleTag 对齐页面标题层级；PricingCard 新增 actionHref / actionTarget / actionRel 链接动作，footer 无内容时不渲染空壳',
      'Button 外链 target=_blank 默认补 noopener noreferrer；ai-prompt-box 样式括号修正恢复生产构建；官网 2 个整页配方骨架支持四态与运行时验收',
    ],
  },
  {
    tag: 'v1.2.0',
    date: '2026-12-16',
    title: 'Agent 配方契约 · 官网整页配方与案例补齐',
    bullets: [
      '新增 contracts/agent.json、selection.json（5 组区块选型）与 2 个官网整页配方 product-landing / case-showcase 及专属骨架，contracts 随 npm 包发布',
      '文档站补齐产品落地页、客户案例页案例与实时预览，新增案例索引入口与跨站导航',
      '配方元数据与骨架标记纳入统一校验：版本、更新时间、状态与非废弃配方专属骨架一致性',
    ],
  },
  {
    tag: 'v1.1.1',
    date: '2026-12-15',
    title: '仓内改名：tokens.css 与 APPEARANCE.md',
    bullets: [
      'src/styles/ng-tokens.css 改名 tokens.css、规格文档 NG.md 改名 APPEARANCE.md（都只在仓内流通，不在包导出里，对外 API 零改动）',
      '注释与文档里的内部代号改称「默认外观」，组件样式与 ConfigProvider 同步跟上',
      '文档站版本号收口为单一出处：theme/meta.js 直接读 package.json，首页三处与内页页头都取 UI_VERSION，不再手写',
    ],
  },
  {
    tag: 'v1.1.0',
    date: '2026-12-14',
    title: '旧观感恢复机制下线：ev-old-theme 与 /old/ 存档站移除',
    bullets: [
      '破坏性：ev-old-theme / ev-old-theme.dark 的逐令牌恢复块删除，ev-old-theme 不再改变任何取值，没有回退到 0.x 观感的开关',
      '`:root` 换肤不再需要写成 `:root, html.ev-old-theme` 组合选择器；旧版 /old/ 存档站、?old=1 预览与 ui:old:build 脚本一并移除',
      '`:where(html:not(.ev-old-theme))` 选择器统一改为 `:where(html:root)`，删掉逐令牌相等守卫测试',
    ],
  },
  {
    tag: 'v1.0.0',
    date: '2026-12-11',
    title: '默认外观 · 1.0',
    bullets: [
      '视觉升级、API 零破坏：新外观成为 1.0 缺省（石墨主按钮 + 紫强调色）。当时可用 html 的 ev-old-theme 类回 0.x 旧观感——该开关已在 1.1 下线',
      '新增四组色系组预设（电光蓝/焦糖/编辑部级/暖调亲和），EvConfigProvider mood 属性或 useThemeConfig.setMood 一键切换整套色系',
      '暗色令牌补齐：primary 全 ramp、边界三件、fill 与文字三级、ink 系，暗色下 ramp 反向（light-N 压暗、dark-2 提亮）',
      '组件精修：石墨 CTA hover、徽标底色随语义令牌、遮罩/图注渐变转石墨调、暗色色板白内描、动作面板遮罩石墨调',
      '首页重设计：四族组件目录、四氛围预设联动演示、撤开发横幅；当时可用 ?old=1 单页预览旧观感（1.1 起随存档站一并移除）',
    ],
  },
  {
    tag: 'v0.13.1',
    date: '2026-12-01',
    title: '激活项不响应 hover',
    bullets: [
      'EvSelect 已选项不再叠加 hover 底色、不再被压成常规字色，主色与对勾保留；键盘高亮不受影响',
      'EvAiPromptBox 当前模型项不响应 hover；EvTabs 原本已按 hover:not(.is-active) 收口',
      '交互状态契约成文：默认 / hover / 激活选中三层递进，不互相取反；键盘高亮与 Cascader 展开路径列为例外',
    ],
  },
  {
    tag: 'v0.13.0',
    date: '2026-09-26',
    title: 'EvSection 默认定宽居中 · 整页组装规则成文',
    bullets: [
      'breaking：width 默认 full → default，不写 width 的区块从此定宽居中（1152，随 --ev-container-width 令牌），标题与主体天然同边；要通栏需显式 width="full"，且仅限出血大件（跑马灯/整宽图表/分屏滚动场景/出血大图）',
      '整页组装规则成文：标题与主体共用同一个容器；禁止只给主体内层 div 手写 max-width；宽度只来自档位令牌，更窄的阅读测宽下沉组件内部',
      '文档站按新默认值除尘：首页与主题补丁删除，案例页内层私写宽度归并档位；新增容器边界守卫（视觉断言），漏定宽与「两条左边界」两类回归即红',
    ],
  },
  {
    tag: 'v0.11.0',
    date: '2026-09-22',
    title: 'a11y 与暗桩批 · 图标集补 npm 标',
    bullets: [
      'EvTabs 方向键 / Home / End 巡历（roving tabindex）；EvModal Tab 焦点圈闭，并修复 modelValue 初始为 true 时焦点管理与滚动锁静默失效',
      'EvIcon 属性透传去重（此前传 class 会在根节点重复挂一次）；核心图标集补 npmjs 标，共 77 枚',
      'ConfigProvider 卸载还原已写入的主题令牌；useThemeConfig 三个 setter 补 SSR 守卫；ContactForm 改 useId 消除多实例 id 冲突',
      'AiPromptBox maxLength 真正约束输入；LoadMore 动态解除 disabled 后自动建观察者；FeatureGrid 动态换数据不再丢入场动效；Input 暴露的 focused 真实反映焦点态',
    ],
  },
  {
    tag: 'v0.10.1',
    date: '2026-09-16',
    title: 'EvSection 定宽档',
    bullets: [
      'EvSection 新增 width 属性：narrow（920）/ default（1152）/ wide（1360）/ full（通栏，默认），视口超过档位宽度后区块居中、不再撑到屏幕边缘',
      '与 EvContainer 共用 --ev-container-width 令牌，ConfigProvider 整站调整容器宽时同步生效',
      '默认 full 保持既有页面不受影响；整页组装时无需再外包 Container',
    ],
  },
  {
    tag: 'v0.10.0',
    date: '2026-09-16',
    title: 'OtpInput 验证码输入框 + 存量源码 TypeScript 化',
    bullets: [
      '新增 EvOtpInput：方框式逐位输入自动前进，任意框粘贴整段验证码自动分配，masked 掩码与 number/text 双类型，iOS one-time-code 自动填充',
      'utils / composables / directives 全量迁移 TypeScript（11 个模块），strict 模式零错误',
      '构建产物保持纯 JS，消费端无感；EvOtpInput d.ts 类型随包分发',
    ],
  },
  {
    tag: 'v0.9.0',
    date: '2026-09-15',
    title: '类型声明与按需子路径导出',
    bullets: [
      '61 个组件全量 d.ts 类型（vue-tsc 产物，props 带 JSDoc 悬浮提示），composables / directives / install 均有类型',
      '按需子路径导出：import EvButton from .../button 只解析该组件与其依赖，不触达其余组件',
      'exports 主入口补 types 条件、新增 ./* 通配双通道，sideEffects 声明 css 保证 JS 全量 tree-shaking',
    ],
  },
  {
    tag: 'v0.8.0',
    date: '2026-09-14',
    title: 'EvBento 图文组合分区 + ComparisonTable 双形态',
    bullets: [
      '新增 EvBento 图文组合分区：span 跨列 / rows 跨行 / dense 回填，tone 卡面与整卡链接，布局断点跟随父容器宽度',
      'ComparisonTable 升级为双形态：列头支持产品图、配色点、徽标、一句话与价格，groups 分组陈列，单元格支持多行文本',
      '默认改为无边框现代形态（无斑马纹、无悬浮变色，高亮列始终清晰），bordered 保留网格边框可选',
    ],
  },
  {
    tag: 'v0.7.1',
    date: '2026-09-13',
    title: 'Alert 溢出保护：胶囊单行省略',
    bullets: [
      '胶囊（pill）形态超长文案省略号截断，不再换行撑破胶囊',
      '常规形态根元素限宽 100%，消息位长词与 URL 就地断行，不撑破宿主容器',
      '滚动叙事指南文案清理',
    ],
  },
  {
    tag: 'v0.7.0',
    date: '2026-09-13',
    title: '滚动叙事：EvScrollScene 场景组件',
    bullets: [
      '新增 EvScrollScene 滚动场景：外层拉长、内层 sticky 钉住视口，滚动条就是时间轴，下滚前进、上滚回溯',
      '进度经插槽 { progress, reduced } 与 CSS 变量 --ev-scene-progress 双通道暴露，纯 CSS calc() 或 JS 刷帧均可消费',
      '新增 useScrollProgress 进度原语；EvSection 新增 snap 滚动吸附（proximity 温和轻吸，拒绝滚轮劫持）',
      'Slider 修复：初始值不在步长格点上时圆钮与导轨填充错位的问题',
      '本站首页「一个官网的诞生」与企业官网案例的「数据链路」即本版能力的实战',
    ],
  },
  {
    tag: 'v0.6.0',
    date: '2026-09-13',
    title: '新增 Slider 滑块 + 磨砂参数化',
    bullets: [
      '新增 Slider 滑块组件：连续数值选取，键盘方向键可调，导轨已走过部分着主色，三档尺寸与禁用态',
      '磨砂参数化：玻璃组件新增 saturate / tint 参数，与 blur 一致按组件独立调节，磨砂专题页实验室可实时试调',
      'ConfigProvider 磨砂开关支持 global:false 局部作用域，多个局部演示互不干扰',
      '弹层滚动锁定升级：经典滚动条环境下，弹层打开时固定顶栏与横幅不再横跳',
    ],
  },
  {
    tag: 'v0.5.0',
    date: '2026-09-13',
    title: '磨砂全家桶',
    bullets: [
      '磨砂质感扩至 14 个组件：卡片家族、Navbar、Footer、Section，到 Modal、ImagePreview、ActionSheet、Tabbar、Select 下拉',
      '玻璃配方现代化：顶缘 1px 高光 + 发丝描边，明暗主题各一档',
      '全部玻璃组件支持 blur 强度参数；不支持 backdrop-filter 的环境自动回落实底',
      '新增「磨砂玻璃」专题文档页',
    ],
  },
  {
    tag: 'v0.4.1',
    date: '2026-09-13',
    title: '首屏动效放软',
    bullets: [
      'EvHero 首屏入场与 v-reveal 滚动浮现改纯 CSS 实现，随页面绘制逐层浮现，观感更顺',
      '修复 v-reveal 方向变体（left / right / zoom / fade）失效的问题',
    ],
  },
  {
    tag: 'v0.4.0',
    date: '2026-09-12',
    title: '主题配置支持图表系列色板',
    bullets: [
      'ConfigProvider / useThemeConfig 新增 series（≤8 色数组），主题工具可整体切换图表数据系列配色',
    ],
  },
  {
    tag: 'v0.3.0',
    date: '2026-09-11',
    title: '生态命名空间对齐',
    bullets: [
      '生态定案 ev-* 令牌前缀；图表能力拆分为独立包 @wil-works/evoke-charts',
    ],
  },
  {
    tag: 'v0.2.0',
    date: '2026-09-11',
    title: '官网组件批次增强',
    bullets: [
      '面向官网与营销页场景的组件大波完善',
    ],
  },
]
</script>

<style scoped>
.cl-list {
  margin: 6px 0 0;
  padding-left: 18px;
  font-size: 13.5px;
  color: var(--ev-text-secondary);
}
.cl-list li {
  margin: 3px 0;
}
</style>
