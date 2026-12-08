# Stack 卡片堆叠

卡片按方向摞成一叠，点击换下一张或移除顶卡，适合待办池、牌组抽卡、相册精选这类「一摞东西」的界面。

- 占位就是这摞卡片的可见范围；外层会裁切时，用 `padding` 给离开的卡片留出路径。
- 顶卡可以用 `Tab` 聚焦，`Enter` / `Space` 等同点击。

## 卡片堆叠（悬停剥离）

悬停时下层的卡片露出来，点击露出的卡片把它提到最前；点击顶卡换下一张：

<DemoBlock>
  <div class="stack-stage" style="padding:24px 0">
    <eb-stack :items="cards" direction="bottom" hover-peel :width="240" :height="96">
      <template #card="{ item }">
        <div class="stack-todo">
          <strong>{{ item.title }}</strong>
          <span>{{ item.desc }}</span>
        </div>
      </template>
    </eb-stack>
  </div>
</DemoBlock>

## 圆形堆叠（点击移除）

`variant="circular"` 摞头像，`click-mode="remove"` 点击顶上的头像就移除：

<DemoBlock>
  <div class="stack-stage" style="padding:16px 0 12px">
    <div class="stack-pile">
      <eb-stack :items="avatars" variant="circular" direction="right" click-mode="remove" :size="56" @remove="onRemove" />
    </div>
  </div>
  <div class="stack-stage" style="gap:12px">
    <eb-text size="small" type="info">剩余 {{ avatars.length }} 位</eb-text>
    <eb-button v-if="!avatars.length" @click="resetAvatars">重新装入</eb-button>
  </div>
</DemoBlock>

## 八个方向

`direction` 指顶卡所在的一边，后面的卡片从它往对面依次退开：

<DemoBlock>
  <div class="stack-dirs">
    <div v-for="dir in directions" :key="dir" class="stack-dirs__cell">
      <eb-stack :items="steps" :direction="dir" :width="72" :height="40" :offset="8" :scale-step="0.04" />
      <eb-text size="small" type="info">{{ dir }}</eb-text>
    </div>
  </div>
</DemoBlock>

<style>
.stack-stage {
  display: flex;
  align-items: center;
  justify-content: center;
}
/* 四位头像摊开后的宽度（56 + 3 × 31）：移除时剩下的头像留在原位 */
.stack-pile {
  width: 149px;
}
.stack-todo {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stack-todo strong {
  font-size: 14px;
}
.stack-todo span {
  font-size: 12px;
  color: var(--eb-text-color-secondary);
}
.stack-dirs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 28px 16px;
  padding: 24px 8px 16px;
}
.stack-dirs__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
@media (max-width: 480px) {
  .stack-dirs {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>

<script setup>
import { ref } from 'vue'
const cards = ref([
  { title: '需求评审', desc: '今天 14:00 · 3 号会议室' },
  { title: '版本发布', desc: '明天 20:00 · 灰度 20%' },
  { title: '季度复盘', desc: '周五 10:00 · 全员' },
])
const initialAvatars = ['张', '李', '王', '赵']
const avatars = ref([...initialAvatars])
const directions = ['top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right']
const steps = ['1', '2', '3']
function onRemove(name) {
  const index = avatars.value.indexOf(name)
  if (index > -1) avatars.value.splice(index, 1)
}
function resetAvatars() {
  avatars.value = [...initialAvatars]
}
</script>

<ApiTable title="Stack Props" :rows="[
  { name: 'items', desc: '卡片数据，按数组顺序从上往下摞', type: 'array', default: '[]' },
  { name: 'variant', desc: '形态', type: 'card | circular', default: 'card' },
  { name: 'direction', desc: '顶卡所在的一边（八向）', type: 'top | bottom | left | right | top-left | top-right | bottom-left | bottom-right', default: 'bottom' },
  { name: 'width / height', desc: 'card 的宽、高（px），插槽内容铺满这个尺寸', type: 'number', default: '220 / 100' },
  { name: 'size', desc: 'circular 的直径（px）', type: 'number', default: '40' },
  { name: 'offset', desc: '相邻两张卡片错开的距离（px），缺省时 card 为 12，circular 为直径的 0.55 倍', type: 'number', default: '—' },
  { name: 'scale-step', desc: '每往下一张缩小多少', type: 'number', default: '0.06' },
  { name: 'padding', desc: '这摞卡片四周的留白（px），给离开的卡片留出路径', type: 'number', default: '0' },
  { name: 'click-mode', desc: '点击顶卡：换下一张 / 移除', type: 'cycle | remove', default: 'cycle' },
  { name: 'hover-peel', desc: '悬停时下层的卡片露出，点击即提到最前', type: 'boolean', default: 'false' },
  { name: 'rotate', desc: '离开与进入的卡片旋转的度数，0 为不旋转', type: 'number', default: '0' },
  { name: 'duration', desc: '换位时长（毫秒）', type: 'number', default: '450' },
]" />

<ApiTable title="Stack Slots / Events / Exposes" :rows="[
  { name: 'card（插槽）', desc: 'card 形态下卡片内部的内容，底色、描边与阴影沿用组件自己的；作用域：{ item, index }', type: '—', default: '—' },
  { name: 'item（插槽）', desc: '整张卡片；作用域：{ item, index }', type: '—', default: '—' },
  { name: 'cycle', desc: '顶卡换到最底时触发；index 是它在传入数组里的序号', type: '(top, next, index) => void', default: '—' },
  { name: 'remove', desc: '顶卡移除时触发；index 是它在传入数组里的序号', type: '(item, index) => void', default: '—' },
  { name: 'promote', desc: '下层卡片被提到最前时触发', type: '(item, oldTop, index) => void', default: '—' },
  { name: 'exposes', desc: 'cycle() 换下一张、remove() 移除顶卡、promoteToTop(index) 提到最前、items 当前顺序', type: 'functions / array', default: '—' },
]" />
