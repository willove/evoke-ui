# Anchor 锚点

长页面 / 详情页的区块导航：滚动时自动高亮当前区块（scrollspy），点击平滑滚动到目标位置，带滑动轴线指示。

## 基础用法

传入 `target` 指向右侧内部滚动容器，点击锚点或手动滚动容器时仅在容器内定位与跟随高亮，不影响整页滚动：

<DemoBlock>
  <div style="display: flex; gap: 24px; align-items: flex-start;">
    <eb-anchor target="#anchor-demo-scroll" :offset-top="12" style="width: 140px; flex-shrink: 0">
      <eb-anchor-link href="#anchor-demo-a" title="基本信息" />
      <eb-anchor-link href="#anchor-demo-b" title="合同条款" />
      <eb-anchor-link href="#anchor-demo-c" title="付款记录" />
    </eb-anchor>
    <div
      id="anchor-demo-scroll"
      style="flex: 1; min-width: 0; height: 260px; overflow-y: auto; padding: 12px; border: 1px solid var(--eb-border-color-lighter); border-radius: var(--eb-radius-md);"
    >
      <div id="anchor-demo-a" style="height: 200px; border: 1px dashed var(--eb-border-color); border-radius: var(--eb-radius-md); padding: 16px;">
        <strong>基本信息</strong>
        <p style="margin-top: 8px; color: var(--eb-text-color-secondary); font-size: 13px;">滚动本容器或点击左侧锚点，观察定位与高亮跟随。</p>
      </div>
      <div id="anchor-demo-b" style="height: 200px; border: 1px dashed var(--eb-border-color); border-radius: var(--eb-radius-md); padding: 16px; margin-top: 12px;">
        <strong>合同条款</strong>
        <p style="margin-top: 8px; color: var(--eb-text-color-secondary); font-size: 13px;">第二区块：履约周期、服务等级与违约责任。</p>
      </div>
      <div id="anchor-demo-c" style="height: 200px; border: 1px dashed var(--eb-border-color); border-radius: var(--eb-radius-md); padding: 16px; margin-top: 12px;">
        <strong>付款记录</strong>
        <p style="margin-top: 8px; color: var(--eb-text-color-secondary); font-size: 13px;">第三区块：各期账单与回款凭证。</p>
      </div>
    </div>
  </div>
</DemoBlock>

缺省 `target` 时监听 `window`，用于跟随整页滚动。

## Anchor API

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| target | String | window | 滚动容器选择器 |
| offset-top | Number | `0` | 高亮判定与滚动落点的顶部偏移 |
| bound | Number | `5` | 判定容差（px） |
| show-marker | Boolean | `true` | 显示滑动轴线 |
| smooth | Boolean | `true` | 平滑滚动 |

事件：`click(e, href)`、`change(href)`；暴露 `scrollTo(href)` / `refresh()`。

## EbAnchorLink API

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| href | String | 目标区块选择器（`#id`），必填 |
| title | String | 展示标题 |
