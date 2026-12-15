# 资料与偏好设置页

配方：`settings-form` · 版本：1.1.0 · 状态：`reference`

查看当前账号资料与偏好，按分组修改字段，离开前明确保存或放弃。

## 主路径

查看资料 → 修改字段/开关 → 识别未保存改动 → 保存并得到结果

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbPageHeader` | 设置页标题与说明 |
| `EbSectionCard` | 资料与偏好的分组容器 |
| `EbForm` | 字段容器与统一校验 |
| `EbFormItem` | 字段标签与错误提示 |
| `EbInput` | 文本/邮箱输入 |
| `EbSelect` | 部门等枚举选择 |
| `EbOption` | 下拉选项 |
| `EbTextarea` | 多行简介 |
| `EbSwitch` | 偏好开关 |
| `EbEmptyState` | 资料未开通或加载失败的兜底 |
| `EbButton` | 放弃修改与保存设置 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbPageHeader` | 是 | 页头说明设置范围，不重复放保存按钮 |
| 2 | `default` | `EbSectionCard` | 是 | 基本资料与偏好按块分组，一屏不超过两块 |
| 3 | `default` | `EbForm` | 是 | 字段用 EbForm 统一校验；标签宽度一致 |
| 4 | `default` | `EbSelect` | 条件（存在部门/角色/状态等枚举字段时） | 存在枚举字段时，可枚举选项超过 3 个用 EbSelect，不铺平 radio；无枚举字段可省略 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 渲染资料表单、偏好开关与保存栏 |
| loading | 标题保留，区块替换为加载提示并标记 aria-busy |
| empty | 账号未初始化资料时显示说明与返回出口，不渲染空表单 |
| error | 加载失败显示重试入口，不覆盖已有资料 |
| dirty | 有未保存改动时提示并启用保存/放弃按钮 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按字段顺序移动，保存栏位于表单之后 |
| `Enter` | 在输入框内触发字段校验，不直接提交整页 |
| `Esc` | 关闭下拉或浮层并还原焦点 |

## 禁止

- 一屏平铺超过 8 个输入控件
- 没有未保存提示或放弃入口
- 保存成功后不更新快照导致 dirty 一直为真
- 用原生 input/select 绕过校验组件
- 写死颜色或页面级 max-width 像素

## 验收

1. 资料与偏好分组清晰，同屏输入控件不超过 8 个
2. 校验失败定位到具体字段并给出提示，不提交
3. 有改动才启用保存/放弃；保存成功刷新快照并清除未保存提示
4. 加载中/失败/空态不展示不可用表单，失败不覆盖已有值
5. 颜色与间距只用 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/settings-form.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-admin-scaffold/src/pages/ProfileForm.vue`
