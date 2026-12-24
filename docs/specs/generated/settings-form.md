# 资料与偏好设置页

配方：`settings-form` · 版本：1.3.0 · 状态：`reference`

查看当前资料并修改：真实吸底保存条、脏检查放弃修改、未保存离开（页头返回与关闭页面）拦截确认。

## 主路径

查看资料 → 修改字段/开关 → 识别未保存改动 → 保存并得到结果

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbPageHeader` | 唯一页面标题与带未保存拦截的返回入口 |
| `EbSectionCard` | 基本资料与通知偏好分组容器 |
| `EbForm` | 基本资料字段与校验 |
| `EbFormItem` | 资料字段表单项 |
| `EbInput` | 姓名与邮箱输入（100% 同宽） |
| `EbSelect` | 所属部门下拉（页面第一个 combobox） |
| `EbOption` | 部门枚举选项 |
| `EbTextarea` | 个人简介多行输入 |
| `EbSwitch` | 通知偏好开关 |
| `EbDialog` | 未保存离开拦截确认对话框 |
| `EbEmptyState` | 空态与加载失败重试 |
| `EbButton` | 放弃修改、保存设置与离开确认按钮 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbPageHeader` | 是 | 唯一页面标题「个人设置」，返回按钮在 dirty 时先弹离开确认对话框 |
| 2 | `default` | `EbSectionCard` | 是 | 基本资料与通知偏好两组 SectionCard；非默认 loading/error/empty 面板不带重复「个人设置」卡头 |
| 3 | `default` | `EbForm` | 是 | 表单控件统一 100% 宽度并限制在 ch 测宽容器内，不用 px max-width |
| 4 | `default` | `EbSelect` | 条件（存在部门/角色/状态等枚举字段时） | 部门 Select 是页面第一个 combobox，与输入框同宽 |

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

1. 保存条 .st-actions 使用 position: sticky 吸底、表面色背景、上边框与柔和投影，dirty 时显示中性色「有未保存的修改」
2. 保存先真实跑表单校验，失败显示「邮箱格式不正确」且不清除 dirty；成功后刷新快照隐藏提示并 emit saved
3. dirty 时点击页头返回弹出 EbDialog 确认放弃，beforeunload 监听在关闭/刷新页面时拦截；放弃修改恢复快照并清除校验提示
4. 所有控件在表单容器内同宽（100%），页面只有一个部门 combobox 便于键盘与测试定位

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/settings-form.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-admin-scaffold/src/pages/ProfileForm.vue`
