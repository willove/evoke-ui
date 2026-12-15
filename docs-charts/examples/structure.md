# 组织结构与集合关系

层级数据与集合关系不该只靠「多长几根柱子」表达：成本拆解用矩形树图看面积，组织投入用旭日图看层级路径，渠道用户池用韦恩图看交集，跨端协作密度用弦图看流向。本案例同时覆盖 2.5.0 的树图 squarify 切分与韦恩文字避让。

<DocExample :code="structureSource"><StructureCase /></DocExample>

## 用到的图表

- [矩形树图](/chart/treemap) —— 成本结构拆解：squarify 正方形优先、层级面积对比
- [旭日图](/chart/sunburst) —— 组织投入层级：内圈到外圈的从属与占比
- [韦恩图](/chart/venn) —— 渠道用户资产交叉：三集合交集值、面积语义
- [弦图](/chart/chord) —— 跨端渠道协作：节点间双向流量与密度

## 实现要点

- 矩形树图与旭日图共用同一套层级数据格式，切图型只需改 `type` 与对应字段（`treemapData` / `sunburstData`）；
- 树图标签放不下完整名称时自动省略号截断，数值行在完整放得下时才绘制——「平…」比硬挤出框好读，完整名称留给悬浮提示；
- 韦恩图按 `√value` 保持面积语义，集合标签按圆弦宽截断，交集值优先登记并参与避让，细透镜与过小的交集不画字；
- 四个图均只依赖宿主主题令牌，暗色模式下无需改任何选项。

<script setup>
import StructureCase from './cases/StructureCase.vue'
import structureSource from './cases/StructureCase.vue?raw'
</script>
