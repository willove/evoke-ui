# 分步创建表单

配方：`step-form` · 版本：1.0.0 · 状态：`reference`

把一个复杂创建任务拆成 2–4 步，每步只填一组字段，汇总确认后提交并展示结果。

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
| 1 | `default` | `EbPageHeader` | 是 | 页头只有返回等次操作，强调主操作留在当前步骤底部 |
| 2 | `default` | `EbSectionCard` | 是 | 步骤条、当前步表单、确认与结果态共用一块容器 |
| 3 | `default` | `EbSteps` | 是 | 步骤 2–4 步，标题写动作结果而非字段名 |
| 4 | `default` | `EbForm` | 是 | 每个步骤一个独立 EbForm；下一步先校验当前步，不通过不前进 |
| 5 | `default` | `EbResult` | 是 | 提交成功用 Result 展示结果与下一步，凭证只在结果态出现 |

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

1. 步骤 2–4 步且有明确先后顺序；当前步与已完成状态可分辨
2. 每步有独立表单与校验；未通过时停留在当前步并提示
3. 确认步只读汇总全部必填字段，提交按钮只在确认步出现
4. 提交成功后展示 Result 与下一步；失败保留在确认步并给出原因
5. 加载/空/错误状态不出现不可用的空表单；颜色只用 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/step-form.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-step-form/src/pages/AppCreateForm.vue`
