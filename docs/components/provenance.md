# Provenance 口径来源

口径与可信来源展示组件，将指标数值、单位、分母、变化量、更新时间与风险口径说明（caveat）放在同一上下文中呈现。适合统计口径敏感、数据新鲜度或样本范围会影响判断的指标场景。

## 基础用法

`value` 为必填项，可配合 `label`、`unit`、`denominator`（分母/样本口径）与 `as-of`（更新时间文案）交代指标含义与统计范围。

<DemoBlock>
  <div style="display: grid; gap: 24px; max-width: 560px;">
    <eb-provenance label="本周活跃租户" :value="12840" unit="家" denominator="口径：近 7 天有登录行为的企业账号" as-of="2026-12-25 10:00" />
    <eb-provenance label="任务一次通过率" value="86.4" unit="%" denominator="分母：本周进入验收的 1,250 个任务" as-of="2026-12-25 08:30" delta="+3.2%" delta-tone="up" />
  </div>
</DemoBlock>

## 变化方向与反向指标

`delta` 展示同比或环比变化文本，`delta-tone` 支持 `up`、`down`、`flat`（默认）。默认 `up` 视为向好、`down` 视为向坏；对成本、故障率、缺口等反向指标设置 `invert-delta` 后，`down` 会标记为向好。

<DemoBlock>
  <div style="display: grid; gap: 24px; max-width: 560px;">
    <eb-provenance label="平均响应时长" value="1.24" unit="s" denominator="P95 口径：API 网关 5 分钟采样" delta="-0.18s 较昨日" delta-tone="down" invert-delta />
    <eb-provenance label="未归属成本" value="3.6" unit="万元" denominator="按自然月归集，剔除内部测试项目" delta="+0.4 万元" delta-tone="up" />
    <eb-provenance label="队列积压量" value="420" denominator="消费者实例数：12" delta="与昨日持平" delta-tone="flat" />
  </div>
</DemoBlock>

## 暂估值与 Caveat 风险提示

数据尚未完整归集时可设置 `provisional`，在数值旁显示「暂估值」标签并输出 `data-provisional` 属性；统计口径限制、样本偏差或已知风险通过 `caveat`（或 `#caveat` 插槽）直接以正文呈现，不要只藏进 tooltip。

<DemoBlock>
  <div style="max-width: 560px;">
    <eb-provenance
      label="本月渠道转化收入"
      value="482.5"
      unit="万元"
      denominator="已回款 + 已开票未回款"
      as-of="2026-12-25 06:00"
      :provisional="true"
      caveat="12 月下旬线下渠道对账尚未完成，当前数值含约 12% 暂估部分，月末结账后可能回调。"
    />
  </div>
</DemoBlock>

## 自定义插槽

`#label`、`#meta` 与 `#caveat` 分别自定义标签、底部元信息与风险提示；提供 `#meta` 时优先于 `as-of` 文本（保留分母及分隔点）。默认插槽可替换数值右侧的变化量区域，自定义富内容（默认插槽存在时不再渲染 `delta`）。

<DemoBlock>
  <div style="max-width: 560px;">
    <eb-provenance label="自动化验收覆盖率" value="94.2" unit="%" denominator="覆盖核心业务流程 58 条">
      <eb-tag type="success" size="small">较上版 +1.8%</eb-tag>
      <template #meta>数据来自 CI 流水线 · 最近构建 #1024</template>
      <template #caveat>不包含灰度环境特有的手工冒烟用例。</template>
    </eb-provenance>
  </div>
</DemoBlock>

## API

<ApiTable title="Provenance Props" :rows="[
  { name: 'label', desc: '指标名称标签', type: 'string', default: 'undefined' },
  { name: 'value', desc: '指标主数值（必填）', type: 'string | number', default: '必填' },
  { name: 'unit', desc: '数值单位', type: 'string', default: 'undefined' },
  { name: 'denominator', desc: '分母或统计范围说明', type: 'string', default: 'undefined' },
  { name: 'delta', desc: '同比/环比变化文本，未提供默认插槽时显示', type: 'string', default: 'undefined' },
  { name: 'deltaTone', desc: '变化方向，影响语义着色', type: 'up | down | flat', default: 'flat' },
  { name: 'invertDelta', desc: '反向指标模式，开启后 down 视为向好、up 视为向坏', type: 'boolean', default: 'false' },
  { name: 'asOf', desc: '数据更新时间文案，带国际化「更新于」前缀', type: 'string', default: 'undefined' },
  { name: 'caveat', desc: '口径限制或风险提示文本，以 role=note 展示', type: 'string', default: 'undefined' },
  { name: 'provisional', desc: '是否为暂估/暂态值，开启后显示「暂估值」标签', type: 'boolean', default: 'false' },
]" />

<ApiTable title="Slots" :rows="[
  { name: 'label', desc: '自定义标签内容，优先于 label 属性', type: '—', default: '—' },
  { name: 'default', desc: '数值右侧自定义内容，优先于 delta 默认渲染', type: '—', default: '—' },
  { name: 'meta', desc: '底部元信息内容，优先于 asOf 文本', type: '—', default: '—' },
  { name: 'caveat', desc: '自定义 caveat 内容，优先于 caveat 属性', type: '—', default: '—' },
]" />
