# Card 卡片

信息聚合的卡片容器：头部（`header` 插槽或 `header` 属性）、内容区与底部插槽，悬浮时边框微深并浮现投影，适合仪表盘、列表、详情等信息块。内容区默认内边距由 `--eb-card-padding` 变量控制，可用 `body-style` 覆盖。

## 基础用法

`header` 属性提供标题文字，默认插槽放内容，`#footer` 插槽渲染底部操作区（有内容时才渲染底部区域）。

<DemoBlock>
<eb-card header="项目概况" style="max-width:420px;">
  <div style="color:#606266;font-size:14px;line-height:1.8;">
    卡片内容区，可放任意业务内容；body 默认内边距由 --eb-card-padding 控制。
  </div>
  <template #footer>
    <div style="text-align:right;color:#909399;font-size:13px;">底部操作区</div>
  </template>
</eb-card>
</DemoBlock>

## 标题与说明句（title / description）

传入 `title` 与 `description` 使用组件内建双层头部：标题 14px / 600 字重，弱化说明句以 `mt-1`（4px）紧跟标题下方，头部、正文与底部水平内边距一致，保证左边缘对齐。传入 `#header` 插槽或 `header` 属性则整体接管头部。

<DemoBlock>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">
  <eb-card title="近期交易" description="最近账户的资金变动明细">
    <p style="margin:0;color:var(--eb-text-secondary);font-size:13px">列表、图表或表单放在这里，标题与正文天然左对齐。</p>
    <template #footer>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:12px;color:var(--eb-text-muted)">共 24 笔记录</span>
        <eb-button size="small" variant="soft" type="primary">查看全部</eb-button>
      </div>
    </template>
  </eb-card>
  <eb-card title="通知偏好" description="按渠道管理消息接收">
    <div style="display:flex;flex-direction:column;gap:12px">
      <eb-switch model-value label="交易提醒" description="入账、提现与转账通知" />
      <eb-switch :model-value="false" label="产品资讯" description="新功能与活动周报" />
    </div>
  </eb-card>
</div>
</DemoBlock>

## 阴影

`shadow` 默认 never；always 常驻投影，hover 悬停时显示，均为可见的层级投影（非描边）。默认所有卡片悬浮时边框微深并显示投影，传 `:hoverable="false"` 可完全关闭悬浮反馈（如纯信息展示的静态卡片墙）。

<DemoBlock>
<div style="display:flex;gap:16px;flex-wrap:wrap;">
  <eb-card shadow="never" header="never" style="flex:1;min-width:160px;">默认无阴影</eb-card>
  <eb-card shadow="hover" header="hover" style="flex:1;min-width:160px;">悬停显示阴影</eb-card>
  <eb-card shadow="always" header="always" :body-style="{ color: '#409eff' }" style="flex:1;min-width:160px;">常驻阴影，body-style 着色</eb-card>
  <eb-card shadow="always" header="hoverable=false" :hoverable="false" style="flex:1;min-width:160px;">静态卡片（无悬浮反馈）</eb-card>
</div>
</DemoBlock>

## 头部插槽

`#header` 插槽覆盖 `header` 属性，可放标题加操作按钮、状态标签等复合内容。

<DemoBlock>
<eb-card style="max-width:420px;">
  <template #header>
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <span>部署记录</span>
      <eb-space size="small">
        <eb-tag type="success">运行中</eb-tag>
        <eb-button size="small" text type="primary">查看全部</eb-button>
      </eb-space>
    </div>
  </template>
  <div style="color:#606266;font-size:14px;line-height:1.8;">
    今天 14:20 由张三发布了 v2.3.0，变更 12 个文件。
  </div>
</eb-card>
</DemoBlock>

## 自定义内容区样式

`body-style` 同时接受对象与字符串两种写法，常用于调整内边距、背景色，实现信息密集或强调型卡片。

<DemoBlock>
<div style="display:flex;gap:16px;">
  <eb-card header="小内边距" :body-style="{ padding: '8px 12px' }" style="flex:1;">紧凑排版的信息卡</eb-card>
  <eb-card header="背景色" body-style="background:#eef3ff;" style="flex:1;">字符串写法的强调卡</eb-card>
</div>
</DemoBlock>

## 组合场景：卡片网格

与 Row / Col 组合出等距卡片列表，footer 放操作按钮，是后台仪表盘的典型排版。

<DemoBlock>
<eb-row :gutter="16">
  <eb-col :span="8">
    <eb-card header="订单服务">
      <eb-text type="info">订单查询、退款处理与开票</eb-text>
      <template #footer>
        <eb-space size="small">
          <eb-button size="small" type="primary">进入</eb-button>
          <eb-button size="small">配置</eb-button>
        </eb-space>
      </template>
    </eb-card>
  </eb-col>
  <eb-col :span="8">
    <eb-card header="会员服务">
      <eb-text type="info">等级、权益与积分管理</eb-text>
      <template #footer>
        <eb-space size="small">
          <eb-button size="small" type="primary">进入</eb-button>
          <eb-button size="small">配置</eb-button>
        </eb-space>
      </template>
    </eb-card>
  </eb-col>
  <eb-col :span="8">
    <eb-card header="消息服务">
      <eb-text type="info">站内信、短信与邮件推送</eb-text>
      <template #footer>
        <eb-space size="small">
          <eb-button size="small" type="primary">进入</eb-button>
          <eb-button size="small">配置</eb-button>
        </eb-space>
      </template>
    </eb-card>
  </eb-col>
</eb-row>
</DemoBlock>

## 磨砂玻璃

<script setup>
import { ref } from 'vue'
const glassBlur = ref(14)
</script>

<DemoBlock>
  <div style="background: url(/images/card-glass-landscape.jpg) center/cover no-repeat; border-radius: 10px; padding: 20px; display: grid; gap: 12px;">
    <eb-card glass :blur="glassBlur">玻璃卡 A：独立 blur = {{ glassBlur }}px</eb-card>
    <eb-card glass>玻璃卡 B：跟随令牌默认 14px</eb-card>
    <eb-card :glass="false">实底卡：显式 glass=false 脱离全局开关</eb-card>
  </div>
  <div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
    <span style="color:#909399;font-size:13px;white-space:nowrap;">blur</span>
    <eb-slider v-model="glassBlur" :min="0" :max="40" :step="2" style="flex:1;" />
    <eb-tag>{{ glassBlur }}px</eb-tag>
  </div>
</DemoBlock>

## API

<ApiTable title="Card Props" :rows="[
  { name: 'header', desc: '头部标题文字（有 #header 插槽或 header 属性时整体接管头部）', type: 'string', default: '' },
  { name: 'title', desc: '默认头部标题文本（内建 14px 半粗样式，配合 description 使用）', type: 'string', default: '空字符串' },
  { name: 'description', desc: '标题下方的弱化说明句（mt-1 紧跟标题）', type: 'string', default: '空字符串' },
  { name: 'title-tag', desc: '默认头部标题 HTML 标签（如 div / h3 / h4）', type: 'string', default: 'div' },
  { name: 'shadow', desc: '阴影显示时机', type: 'always | hover | never', default: 'never' },
  { name: 'hoverable', desc: '悬浮时是否应用交互反馈（边框微深 + 投影），false 时完全静态', type: 'boolean', default: 'true' },
  { name: 'body-style', desc: '内容区样式，支持对象与字符串两种写法', type: 'object | string', default: '{}' },
  { name: 'glass', desc: '磨砂玻璃质感；缺省跟随全局（EbConfigProvider 的 glass）', type: 'boolean', default: '—' },
  { name: 'blur', desc: '磨砂模糊半径（px），仅磨砂生效时应用；缺省跟随 --eb-glass-blur 令牌（14px）', type: 'number | string', default: '—' },
]" />

<ApiTable title="Card Slots" :rows="[
  { name: 'default', desc: '卡片内容', type: '—', default: '—' },
  { name: 'header', desc: '头部内容，覆盖默认头部（不传插槽且无 header/title/description 时不渲染头部）', type: '—', default: '—' },
  { name: 'title / description', desc: '默认头部结构中的标题与说明句内容替换', type: '—', default: '—' },
  { name: 'footer', desc: '底部内容（有内容时才渲染底部区域）', type: '—', default: '—' },
]" />
