# 分步创建表单

配方：`step-form` · 版本：1.2.0 · 状态：`reference`

把一个复杂创建任务拆成 2–4 步：每步独立校验、无边框汇总确认、提交后展示结果与可复制凭证区。

## 主路径

开始创建 → 逐步填写并校验 → 汇总确认 → 提交 → 看结果与凭证

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbPageHeader` | 页面标题、返回入口与次操作 |
| `EbSectionCard` | 承载步骤条、当前步表单与确认/结果态 |
| `EbSteps` | 步骤进度与当前步 |
| `EbForm` | 每步独立表单与校验 |
| `EbFormItem` | 字段容器与错误提示 |
| `EbInput` | 短文本输入 |
| `EbRadioGroup` | 互斥枚举选择 |
| `EbCheckboxGroup` | 多选能力勾选 |
| `EbInputNumber` | 频率数值输入 |
| `EbSwitch` | 开关选项 |
| `EbTextarea` | 多行说明 |
| `EbDetailDescriptions` | 确认步只读回显 |
| `EbResult` | 提交成功后的结果与下一步 |
| `EbEmptyState` | 加载失败或无可创建类型的兜底 |
| `EbButton` | 上一步 / 下一步 / 提交 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbPageHeader` | 是 | 唯一页面标题「新建应用」与返回入口；非默认空态隐藏重复返回按钮 |
| 2 | `default` | `EbSectionCard` | 是 | 主表单/结果面板与无标题简洁状态面板分离，非默认 loading/error/empty 不重复「新建应用」卡头 |
| 3 | `default` | `EbSteps` | 是 | 步骤条标识当前进度，只读展示不可乱跳 |
| 4 | `default` | `EbForm` | 是 | 每一步独立 Form 校验拦截，确认步用无边框无重复 title 的 DetailDescriptions 加一句 muted 计费说明 |
| 5 | `default` | `EbResult` | 是 | 终态 Result 下方直接接无边框凭证行（AppId/AppSecret + 复制后短暂变「已复制」），「再创建一个」清空全部字段 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 渲染步骤条、当前步表单与确认步；提交后切换为结果态 |
| loading | 标题保留，表单区域替换为加载提示并标记 aria-busy |
| empty | 无可用创建类型或权限时显示说明与返回出口，不渲染空表单 |
| error | 配置加载失败时显示空态说明与重新加载，保留已填内容 |
| submitted | 提交成功展示结果与凭证，主行动改为返回列表或再创建一个 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 在字段、上一步/下一步与提交按钮间顺序移动 |
| `Enter` | 在输入框中触发下一步或提交校验，不跳过确认步骤 |
| `Esc` | 关闭浮层并还原焦点到触发元素 |

## 禁止

- 把十几个字段平铺成一屏没有步骤或分组
- 下一步或提交前不做当前步校验
- 跳过确认步骤，或提交后不展示结果态
- 用原生 input/select 绕过表单校验与组件密度
- 写死颜色或页面级 max-width 像素

## 验收

1. 第 1、2 步点击「下一步」先真实执行表单校验，失败拦截并展示字段错误
2. 确认步不嵌套带重复标题和 border 的卡片；结果态 Result 下方提供干净 AppId / AppSecret 凭证行与复制反馈
3. submitted 状态响应外部 state 变化，「再创建一个」清空表单字段并将步骤归零
4. loading / empty / error 在 PageHeader 下使用无标题简洁面板，不重复页面标题；「重新加载」emit retry 同时本地恢复 default

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/step-form.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-step-form/src/pages/AppCreateForm.vue`
