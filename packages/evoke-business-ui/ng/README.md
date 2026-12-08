# NG Contract

机器可读的 NG 组件注册表与场景配方。与 `src/index.js`、`src/styles/*.css` 同步校验，不依赖文档站运行时。

## 文件

| 文件 | 用途 |
| --- | --- |
| `components.json` | 组件用途、槽位、事件、状态、令牌、可访问性与禁用搭配 |
| `recipes/order-approval.json` | 订单审批场景的结构、数据形状、状态矩阵、键盘与验收 |
| `schema.json` | JSON 契约草案 |

## 校验

在仓库根目录运行：

```bash
pnpm ng:contract   # 注册表/配方与源码、令牌一致性
pnpm ng:check      # 扫描订单审批参考页的生成后规则
pnpm ng:docs       # 生成 docs/ng/generated 下的人类可读文档
```

`ng:check` 接收文件或目录，默认检查订单审批参考页：

```bash
node packages/evoke-business-ui/scripts/ng-check.mjs <file-or-dir> [...]
```

退出码：有 error 为 1，仅 warning 为 0。

## 扩展规则

1. 新公共组件先登记 `components.json`，再写实现或至少在同一次变更中完成。
2. 新场景先写 recipe，再生成页面；recipe 必须列出状态矩阵与验收条件。
3. 组件名必须能解析到 `src/index.js` 的 `Eb*` 导出。
4. 令牌必须使用 `--eb-*` 命名空间并在库内定义。
5. 不允许为了通过检查而删除状态或槽位。
