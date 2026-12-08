# Backtop 返回顶部

滚动超过 `visibility-height` 后出现在右下角的返回顶部按钮，默认监听 window，可用 `target` 指定内部滚动容器。

<DemoBlock>
  <eb-alert type="info" :closable="false" style="margin-bottom: 12px;">向下滚动列表超过 120px 后，右下角出现返回顶部按钮，点击回到顶部（默认相对视口右下角定位，此处限定在列表区域内以便观察）。</eb-alert>
  <div style="position: relative; transform: translateZ(0);">
    <div class="backtop-demo-scroll" style="height: 240px; overflow: auto; border: 1px solid var(--eb-border-color-light); border-radius: var(--eb-radius-md);">
      <div v-for="i in 24" :key="i" style="padding: 10px 16px; border-bottom: 1px solid var(--eb-border-color-lighter);">
        列表第 {{ i }} 行
      </div>
    </div>
    <eb-backtop target=".backtop-demo-scroll" :visibility-height="120" :right="20" :bottom="20" />
  </div>
</DemoBlock>

## Backtop API

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| target | String | window | 监听滚动的容器选择器 |
| visibility-height | Number | `200` | 滚动多少距离后显示（px） |
| right | Number | `40` | 距右侧（px） |
| bottom | Number | `40` | 距底部（px） |

事件：`click`；默认插槽可自定义图标内容。
