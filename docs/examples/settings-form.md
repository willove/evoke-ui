<script setup>
import SettingsForm from '../../packages/evoke-business-ui/contracts/skeletons/settings-form.vue'
import settingsFormSource from '../../packages/evoke-business-ui/contracts/skeletons/settings-form.vue?raw'
</script>

# 资料与偏好设置

账号资料与通知偏好页的标准形态：按块分组的表单 + 明确的未保存提示 + 只在有改动时才可点的保存栏。本页直接渲染业务配方 `settings-form@1.2.0` 的骨架源码，用来验证配方骨架本身即可作为可交付页面起点。

<a class="bd-live-link" href="/examples/live/settings-form">在全屏实时预览中打开配方骨架「资料与偏好设置」</a>

## 在线预览

试试：修改姓名或部门，底部出现「有未保存的修改」并启用保存/放弃；点「放弃修改」恢复上次快照；点「保存设置」通过校验后清除提示。

<DocExample :code="settingsFormSource">
  <SettingsForm />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| PageHeader | 页面标题与设置范围说明，不重复放保存按钮 |
| SectionCard | 基本资料与通知偏好两块分组容器 |
| Form + FormItem | 统一标签宽度与字段级校验（姓名必填、邮箱格式、部门必选） |
| Input / Select / Textarea | 短文本、枚举部门与多行简介 |
| Switch | 通知偏好即时开关，不额外弹确认 |
| Button | 放弃修改与保存设置；仅有改动时可点 |

## 配方约定

- 配方：`packages/evoke-business-ui/contracts/recipes/settings-form.json`
- 骨架：`packages/evoke-business-ui/contracts/skeletons/settings-form.vue`
- 参考页：`examples/ebui-admin-scaffold/src/pages/ProfileForm.vue`
- 数据形态：`profile: { name, email, dept, bio? }`、`preferences: { approval, weekly }`
- 状态矩阵：`default / loading / empty / error / dirty`

## 关键实现说明

**快照比较驱动未保存提示**。表单值与上一次保存的快照分开保存，序列化比对得到 `dirty`：只有存在改动时才启用「保存设置」与「放弃修改」，保存成功后刷新快照。

**保存前先校验，失败不提交**。保存动作先调用表单校验；校验通过才进入提交态，失败保持当前页并定位字段。

**四态由外层请求结果驱动**。`loading / empty / error` 均不渲染不可用的空表单，失败态保留重试入口。

## 接入真实业务

- 把 `profile` / `preferences` 的初始值换成账号接口返回；
- `save()` 里的 `Promise.resolve()` 换成真实保存请求，成功后再 `snapshot.value = currentSnapshot.value` 并 `emit('saved')`；
- 字段超过 8 个时拆成更多 `SectionCard` 或折叠高级项，保持同屏可扫描。

## 本地预览

```bash
pnpm docs:dev      # 打开 /examples/settings-form 或 /examples/live/settings-form
```
