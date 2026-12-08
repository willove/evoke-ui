#!/usr/bin/env bash
# 部署文档站到服务器（宝塔面板 + nginx 静态托管）
# 用法: ./scripts/deploy-docs.sh [all|business|business-ng|ui|charts]
set -euo pipefail

cd "$(dirname "$0")/.."

ENV_FILE="scripts/.env.deploy"
if [ ! -f "$ENV_FILE" ]; then
  echo "缺少配置文件 $ENV_FILE"
  echo "请复制 scripts/.env.deploy.example 为 scripts/.env.deploy 并填写服务器信息"
  exit 1
fi
# shellcheck source=/dev/null
source "$ENV_FILE"

TARGET="${1:-all}"

# 第 4 个参数是给 rsync 的附加排除项（可省略）
deploy() {
  local name="$1" dist="$2" remote="$3" extra_exclude="${4:-}"
  echo "==> 部署 ${name} -> ${DEPLOY_SSH}:${remote}"
  rsync -avz --delete \
    --exclude=".user.ini" \
    --exclude=".well-known/" \
    ${extra_exclude} \
    "${dist}/" "${DEPLOY_SSH}:${remote}/"
  ssh "${DEPLOY_SSH}" "find '${remote}' ! -name '.user.ini' -exec chown www:www {} +"
}

case "$TARGET" in
  business)
    pnpm docs:build
    # 根目录带 --delete 同步：NG 外观站点（/ng/）单独部署、单独更新，不随根目录一起清掉
    deploy "Evoke Business UI 文档站" "docs/.vitepress/dist" "$DEPLOY_BUSINESS_DIR" "--exclude=ng/"
    ;;
  business-ng)
    # NG 外观的独立入口：同一套文档挂在 /ng/ 下，产物部署到业务站的 ng/ 目录
    pnpm docs:ng:build
    deploy "Evoke Business UI 文档站（NG 外观 /ng/）" "docs/.vitepress/dist-ng" "$DEPLOY_BUSINESS_DIR/ng"
    ;;
  ui)
    pnpm docs-web:build
    deploy "Evoke UI 文档站" "docs-web/.vitepress/dist" "$DEPLOY_UI_DIR"
    ;;
  charts)
    pnpm docs-charts:build
    deploy "Evoke Charts 文档站" "docs-charts/.vitepress/dist" "$DEPLOY_CHARTS_DIR"
    ;;
  all)
    pnpm docs:build
    deploy "Evoke Business UI 文档站" "docs/.vitepress/dist" "$DEPLOY_BUSINESS_DIR" "--exclude=ng/"
    pnpm docs-web:build
    deploy "Evoke UI 文档站" "docs-web/.vitepress/dist" "$DEPLOY_UI_DIR"
    pnpm docs-charts:build
    deploy "Evoke Charts 文档站" "docs-charts/.vitepress/dist" "$DEPLOY_CHARTS_DIR"
    ;;
  *)
    echo "用法: $0 [all|business|business-ng|ui|charts]"
    exit 1
    ;;
esac

echo "部署完成"
