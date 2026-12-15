# 发布清单（patch / minor）

> 2026-09-25 v0.16.0 那次发布实际耗时约 35 分钟，其中真正的构建与发布只占约 5 分钟。
> 2026-12-15 一天连发 v1.5.0 → v1.9.0：每次发版后都要救火——版本号漏改、更新日志断更、
> CHANGELOG 留 Unreleased、注册表 404 误判成 2FA 暂存。这份清单把那 30 分钟的损耗
> 固化成**可机械校验的步骤**。**顺序即耗时优化的顺序；每一步都有命令，不靠记忆。**

## 铁律（每条都有自动检查兜底，绕过必红）

| # | 规矩 | 兜底在哪 |
|---|---|---|
| 1 | **版本号只有一个出处**：`packages/<pkg>/package.json`。三站展示（hero 徽标、页头徽标、首页标签、更新日志）全部读它，组件文件里不许再手写 `vX.Y.Z` | 三包 `test/docs-site-version.test.js`，`pnpm release:check` 第 1 项 |
| 2 | **更新日志最新一条 = 当前包版本**（三站各自 `guide/changelog.md`）。charts 站显示包版本，不是仓库 v-major tag；business 站只留一条 `latest: true` | 同上（`docs-site-version` 各含一条更新日志断言） |
| 3 | **每个包的当前版本都要有 CHANGELOG 标题**：根 `CHANGELOG.md` 里 `## [... <短名> <版本> ...]` | `pnpm release:check` 第 4 项 |
| 4 | **根 CHANGELOG 里不许留 `## Unreleased`**：已发的归本版标题下，没发的条目不能混进本次发版 | `pnpm release:check` 第 5 项 |
| 5 | **HEAD 已打过 tag 就别再发**（同一次提交发两次会触发 already-published 跳过或重发事故） | `pnpm release:check` 第 6 项 |
| 6 | **发布成功的唯一判据是注册表**：`latest` 指向本地版本 + `time` 有记录。看到 404 先等 1.5–2.5 分钟（传播延迟），5 分钟仍无才判失败 | `publish.yml` 的 `Verify on npm registry` 步骤 + `pnpm verify:npm` 轮询 |
| 7 | **令牌必须是 Automation（bypass 2FA）**：无旁路的发布会进暂存，CI 日志照样打 `✅ Published` | 同上：超时红掉并提示检查 NPM_TOKEN 类型 |
| 8 | **别用 `git add .` 整文件暂存**：会把别的线的未提交改动捎进发布提交 | `pnpm release:check` 第 3 项逐文件列 hunk 供过目 |

## 0. 开始前：确认工作区是可发布状态

```bash
git status --short          # 有多少未提交改动？属于哪条线？
```

- 若混有**别的线**的未提交改动（例如图标扩容 WIP），先决定：等它入库 / 只提交自己的文件。
- **不要整文件 `git add`**——会把无关 hunk 捎进发布提交。v0.16.0 就是这样把图标计数
  438→441 带进了发布提交，而 npm 包按 tag 构建只有 433 个，文档与包对不上，事后补了一个修正提交。
- 暂存后逐个文件过 `git diff --cached`，确认每个 hunk 都是本次发布想要的。

## 1. 升版本号（只改一处）

改 `packages/<pkg>/package.json` 的 `version`。**三站展示不用再改**——business 站
`meta.js` 的 `BRAND.version = businessUiPkg.version`、ui 站 `meta.js` 导出 `UI_VERSION = uiPkg.version`、
charts 站 `BRAND.version = chartsPkg.version`，首页与页头都取这个常量。
若任何组件文件里又冒出 `vX.Y.Z` 字样，`docs-site-version` 守卫会直接报错。

> 守卫测试是入库文件、CI 会跑；但 `pnpm release:check` 会先单独调它，别等 CI 才发现。

## 2. CHANGELOG 归并（根 + 站点）

1. 根 `CHANGELOG.md`：把 `## Unreleased` 下的条目并入本次版本的 `## [<pkg> x.y.z / ...] — YYYY-MM-DD`。
   **Unreleased 必须清空**（`release:check` 第 5 项拦）。
2. 对应文档站的 `guide/changelog.md`：在数组最前插入当前版本条目，字段按该站模板来——
   business 站 `version / date / title / bullets`（并给这一条加 `latest: true`，其余删掉 `latest`），
   ui 与 charts 站 `tag / date / title / bullets`，`tag` 写包版本号。
3. 站点更新日志是发布说明，随版本走——这一步在发布提交里和版本号一起改。

## 3. 跑发布前检查（一条命令，不过不进入打 tag）

```bash
pnpm release:check
```

六件事，任一不过 `exit 1`：

1. 三个包的 `docs-site-version` 测试（版本号单一出处 + 更新日志最新一条 + 字段齐全）；
2. 图标数量一致性（文档宣称 vs 图标源数据实际键数）；
3. 暂存区逐文件 `+N / -N` 行清单（只看，不拦截）；
4. 根 CHANGELOG 覆盖四个包当前版本（`## [... <短名> <版本> ...]`）；
5. 根 CHANGELOG 不得残留 `## Unreleased`；
6. HEAD 未被打过 tag。

读的是**暂存区 → HEAD → 工作区**，所以暂存了错值即使没提交也会被抓到。

## 4. 提交、打 tag、发 Release

```bash
git push origin main
gh release list --limit 20        # 建 tag 前必查占用：v-major 序列不回收
git tag v<next>
git push origin v<next>
gh release create v<next> --title "..." --notes "..."
```

- **tag 命名**：`v-major` 自增序列，与包版本号错位是正常的（charts 2.1.0 对应 v1.9.0），
  别试图对齐，也别回收旧 tag；站点更新日志写的是包版本不是 tag。
- Release 一经 `published` 会自动触发 `publish.yml` 发布**全部**包；版本没变的包会被
  "already published" 守卫自动跳过，无需手动选包。
- Release notes 写清：发了哪几个包、各自版本、破坏性变更（如有）、验证数字。

## 5. 核验发布（只认注册表，不信日志）

CI 的 `publish.yml` 现在自带 `Verify on npm registry` 步骤（每个包发完轮询到 latest
一致才放过，默认最长 5 分钟），**workflow 红了就按它提示处理，不要手动补发**。
本地也可随时用同一条命令复核：

```bash
pnpm verify:npm            # 核验四个包当前 package.json 版本
pnpm verify:npm charts     # 只核验一个包
```

两条踩过的坑，已写进脚本与 `publish.yml`：

- **令牌要带 2FA 旁路**：2026-12-15 发 business-ui 1.4.0 时 CI 日志打 `✅ Published`、
  工作流 success，但注册表没有这个版本——没旁路的发布会先进「暂存」。补发拿到
  `409 Cannot publish over previously staged version`。撞上 409 别改版本号重发，
  先解决令牌，再 `npm stage list` / `npm stage reject <stage-id>` 清掉暂存。
- **注册表有 1.5–2.5 分钟传播延迟**：v1.8.0 时 CI 18:01:39 打 Published，18:02 直查三包全 404，
  误判成暂存并本地补发（拿到 `403 cannot publish over previously published versions` 才反证已在册）；
  实际注册表 time 是 18:03:16–18:04:02。**看到 404 先等，别当失败、别改版本号重发**。
- 手工 `curl` 时 scoped 包只替换 `@scope` 后那一个斜杠（`curl -s "https://registry.npmjs.org/@wil-works%2fevoke-charts"`），
  别用 `sed 's|/|%2f|g'`（会把 https:// 也换掉，白查几分钟）。
- `[WARN] Skipped OIDC: ERR_PNPM_AUTH_TOKEN_EXCHANGE ... 404` 是**正常的**——回退到 `NPM_TOKEN` 认证，不代表失败。

## 6. 部署文档站

```bash
pnpm docs:build && pnpm docs-web:build && pnpm docs-charts:build   # 各约 5–13 秒
./scripts/deploy-docs.sh business
./scripts/deploy-docs.sh ui
./scripts/deploy-docs.sh charts
```

- 三站站内版本号都随本次代码自动更新（单出处），部署前不必再手改任何徽标；
  但建议部完抽查一次线上：`curl -s <站点> | grep -o "v<版本>" | head -2`。
- **部署前确认构建来源**：若工作区有别的线的未提交改动，它们会一起进产物
  （文档站吃的是源码 alias，不是 npm 包）。要只发已提交状态，用
  `git stash push -- <该线的文件>` → 构建 → 部署 → `git stash pop`。
- charts 站只在 charts 有改动时才部署；**若 charts 发版，更新日志页与首页徽标随部署生效**（本次必须部）。
- **不要**为了"干净构建"去开 git worktree 再软链 `node_modules`：pnpm 的依赖校验会
  认为 modules 目录不匹配并要求清空（无 TTY 时会中止，但已足够危险）——stash 方案两分钟。

## 7. 收尾

- 确认 `git stash list` 已空、文件数对得上；工作区干净。
- 汇报里写清：发了哪几个包、tag 名、三站在线版本号、以及**有没有夹带未入库的改动**。

## 耗时参照

| 阶段 | 耗时（2026-12-15 实测） | 说明 |
|---|---|---|
| 升版本号 + 写 CHANGELOG（根 + 站点） | 8–12 min | 主要时间在写变更条目（必要工作） |
| 跑 `pnpm release:check` | ~20 s | 之前靠人肉对 6 处版本号，现在挂着等 3 个测试跑完 |
| push / tag / Release / 等 publish | 1–3 min | publish 并发 3，单包 40–60 s |
| 注册表核验 | **0 人工** | `publish.yml` 自带轮询；本地 `pnpm verify:npm` 复核 3–5 s |
| 构建 + 部署 + 抽查 | 1–2 min | 三站构建各 5–13 秒，rsync 秒级 |

对比 2026-12-15 当天动辄 15–25 分钟/次（含发版后补提交、重发、误判排查）：
规则落到脚本后，单次发版的机械环节压到 2–3 分钟，时间只剩写变更说明。

## 检查清单（发版后可选，自查用）

```bash
# 1. 版本号单出处是否被绕过（应无输出）
grep -rnE "v[0-9]+\.[0-9]+\.[0-9]+" docs-web/index.md docs-web/.vitepress/theme/Layout.vue \
  docs/.vitepress/theme/HomePage.vue docs/.vitepress/theme/meta.js \
  docs-charts/.vitepress/theme/CdHomePage.vue docs-charts/.vitepress/theme/meta.js
# 2. CHANGELOG 覆盖与 Unreleased（跑一遍即可）
pnpm release:check
# 3. 注册表
pnpm verify:npm
```
