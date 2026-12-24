<script setup>
import MobileHome from '../../examples/ebui-example-mobile/src/pages/MobileHome.vue'
import mobileSource from '../../examples/ebui-example-mobile/src/pages/MobileHome.vue?raw'
</script>

# 移动端 H5 工作台

以「移动审批与待办」为主线搭建移动端 H5 工作台：与桌面示例共用同一个组件包（单包兼容、零额外运行时依赖），移动适配由页面级 flex 自包含滚动与响应式样式完成。常见组件的移动表达与舞台规范见 [移动端适配](/mobile/) 板块。

<a class="bd-live-link" href="/examples/live/mobile">在全屏示例中心打开「移动端 H5」</a>

## 在线预览

<DocExample :code="mobileSource">
  <MobileStage :status-bar="true" :indicator="false" :height="740">
    <MobileHome />
  </MobileStage>
</DocExample>

## 页面结构

移动审批助手以「移动审批与待办」为单一业务主线，底部三个标签对应真实子页面：

| 区块 | 实现 |
| --- | --- |
| 待办 | 顶部问候与消息铃铛入口、2×2 待办指标、状态筛选分段器、审批进度列表（详情抽屉式弹窗 + 通过/驳回处理） |
| 消息 | 全部/审批/系统筛选、未读红点与角标、点按已读并查看详情、关联待办一键跳转 |
| 我的 | 个人资料编辑、本月单据与办结统计、AI 助手额度（仅此一处展示）、我的报销单、消息设置、修改密码 |
| 退出与重登 | 退出登录弹真实二次确认 Dialog，确认后进入独立已退出登录界面，点「重新登录」恢复工作台 |
| 底部标签栏 | 固定在 `.mb-shell` flex 列底部；滚动只发生在内部 `.mb-body`，切页签记忆各自滚动位置 |

## 关键实现说明

**自包含手机高度链与内部滚动**。页面根 `.mb-shell` 采用 `height: 100%; min-height: 0; display: flex; flex-direction: column`，在手机舞台 `MobileStage` 的 `.mob-stage__body` 内精确占满屏幕高度。顶部应用栏与底部标签栏都是 `flex: 0 0 auto`，中间的 `.mb-body` 负责 `flex: 1; min-height: 0; overflow-y: auto`。因此无论内容多长，底部标签栏都稳稳停在手机屏幕底边，不会漂移或撑破机身；窄屏真机断点下回退到 `100dvh`。

**处理留痕而非直接删行**。点「处理」打开结论弹窗（通过 / 驳回 + 处理意见），驳回必须填写原因。确认后更新单据状态、流转节点与进度、处理时间，并写入消息中心（开启结果通知时），已处理单据可在「已办结」筛选中回看。

**弹层内联在手机屏幕内**。所有 `EbDialog` 均传 `:append-to-body="false"` 并配合 `align-center`，借助 `MobileStage` 屏幕层的 transform 包含块把遮罩与弹窗完整限制在手机屏幕内。

## 本地运行

```bash
pnpm --filter @wil-works/ebui-example-mobile dev   # http://localhost:8628（已开 --host，手机可局域网访问）
```

## 接入真实业务

- 页面即「简单模式」：核心数据 + 待办处理；完整后台仍由桌面端承担，两端共用同一套接口与组件库；
- 需要原生壳时，本页面可直接嵌入 WebView（无路由依赖、离线字体已内置）；
- 移动端专属组件已提供：PullRefresh（下拉刷新）/ LoadMore（上拉加载）/ ActionSheet（动作面板）/ Tabbar（底部标签栏），见 [移动端适配](/mobile/) 各页与组件文档。

## 弹层与底部标签栏的层级规则

移动端弹层分两类，处理方式不同：

- **模态底部面板**（如 Select / DatePicker 的底部弹出选择）：**完整覆盖**底部标签栏——遮罩将标签栏一并屏蔽，避免面板打开时标签栏仍可点击造成状态混乱；面板自身通过 `env(safe-area-inset-bottom)` 适配全面屏安全区；
- **非模态浮层**（如 Toast 轻提示）：不遮挡标签栏，但应**自行避让**——出现位置需在标签栏之上预留空间，避免被遮挡或视觉重叠。
