#!/bin/bash
# 全史库 · 服务器端发布脚本（由 GitHub Actions 通过 SSH 调用）
#   bash deploy.sh <stage> <app_dir>
# stage 里应有：app.tar.gz / app.tar.gz.sha256
# 约定：后端 6167（node systemd）· 前端 6166（nginx 静态 + /api 反代）
set -euo pipefail
stage=$1
app_dir=$2
if [ "$(id -u)" != 0 ]; then
  exec sudo -n bash "$0" "$stage" "$app_dir"
fi

cd "$stage"
sha256sum -c app.tar.gz.sha256
gzip -t app.tar.gz
case "$(uname -m)" in
  x86_64) ;;
  *) echo 'This build requires an x86_64 server'; exit 1 ;;
esac

release="$app_dir/releases/$(basename "$stage")"
install -d -m 755 "$app_dir/releases"
rm -rf "$release"
install -d -m 755 "$release"
tar -xzf app.tar.gz -C "$release"

# ---- 选择可用的 Node（需 >= 22.13 且内置 node:sqlite）----
node_ok() {
  [ -x "$1" ] || return 1
  "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number);let s=false;try{s=!!process.getBuiltinModule("node:sqlite")}catch(e){};process.exit((a>22||(a===22&&b>=13))&&s?0:1)' >/dev/null 2>&1
}
node_bin=""
for cand in "$app_dir"/runtime/node-*/bin/node /opt/boxmytelevison/runtime/node-*/bin/node /usr/local/bin/node /usr/bin/node; do
  if node_ok "$cand"; then node_bin="$cand"; break; fi
done
if [ -z "$node_bin" ]; then
  node_version=$(cat "$release/.node-version")
  node_sha=$(cat "$release/.node-sha256")
  [[ "$node_version" =~ ^v22\.[0-9]+\.[0-9]+$ ]]
  [[ "$node_sha" =~ ^[a-f0-9]{64}$ ]]
  runtime_dir="$app_dir/runtime/node-$node_version-linux-x64"
  node_bin="$runtime_dir/bin/node"
  if [ ! -x "$node_bin" ]; then
    archive="node-$node_version-linux-x64.tar.xz"
    downloaded=0
    for base in https://npmmirror.com/mirrors/node https://nodejs.org/dist; do
      echo "Installing Node $node_version from $base"
      if curl -fSL --retry 1 --connect-timeout 15 --max-time 300 \
          -o "$stage/$archive" "$base/$node_version/$archive" &&
        printf '%s  %s\n' "$node_sha" "$stage/$archive" | sha256sum -c -; then
        downloaded=1
        break
      fi
    done
    [ "$downloaded" = 1 ] || { echo 'Node download or checksum verification failed'; exit 1; }
    install -d "$app_dir/runtime"
    tar -xJf "$stage/$archive" -C "$app_dir/runtime"
    rm -f "$stage/$archive"
  fi
fi
node_ok "$node_bin" || { echo 'Node does not provide node:sqlite'; exit 1; }
echo "Node: $("$node_bin" --version) ($node_bin)"

# ---- 服务器端安装生产依赖（只装 api workspace，不构建）----
npm_cli=$(for f in \
  "$(dirname "$node_bin")/../lib/node_modules/npm/bin/npm-cli.js" \
  "$(dirname "$node_bin")/node_modules/npm/bin/npm-cli.js" \
  /usr/share/nodejs/npm/bin/npm-cli.js \
  /usr/local/lib/node_modules/npm/bin/npm-cli.js; do
    if [ -f "$f" ]; then echo "$f"; break; fi
  done)
[ -n "$npm_cli" ] || { echo 'The Node installation must include npm'; exit 1; }
echo 'Installing production runtime dependencies on server (api workspace only)'
(
  cd "$release"
  "$node_bin" "$npm_cli" ci --omit=dev --ignore-scripts \
    --workspace @all-history/api --include-workspace-root=false \
    --no-audit --no-fund --prefer-offline \
    --registry=https://registry.npmmirror.com --cache="$app_dir/npm-cache"
)
test -d "$release/node_modules/fastify"
test -f "$release/apps/api/dist/server.js"
test -f "$release/packages/shared/dist/index.js"
test -f "$release/web/index.html"

# ---- 数据库目录（发布目录之外，升级不覆盖）----
install -d -m 755 "$app_dir/data"

# ---- systemd 单元：指向本次 release，便于失败回滚到上一份 ----
unit=/etc/systemd/system/all-history.service
backup="$stage/previous.service"
if [ -f "$unit" ]; then cp "$unit" "$backup"; fi
cat > "$unit" <<EOF
[Unit]
Description=All History (Quanshi) reader
After=network.target

[Service]
Type=simple
WorkingDirectory=$release
ExecStart=$node_bin apps/api/dist/server.js
Environment=NODE_ENV=production
Environment=HOST=0.0.0.0
Environment=PORT=6167
Environment=DATA_DIR=$app_dir/data
Environment=NODE_OPTIONS=--max-old-space-size=512
Restart=on-failure
RestartSec=3
UMask=0027

[Install]
WantedBy=multi-user.target
EOF

rollback() {
  echo 'Deployment failed; recent service logs:'
  journalctl -u all-history -n 60 --no-pager || true
  if [ -f "$backup" ]; then
    cp "$backup" "$unit"
    systemctl daemon-reload
    systemctl restart all-history || true
    echo 'Restored previous service configuration'
  else
    systemctl stop all-history || true
    rm -f "$unit"
    systemctl daemon-reload || true
  fi
  exit 1
}

systemctl daemon-reload || rollback
systemctl enable all-history >/dev/null 2>&1 || rollback
systemctl restart all-history || rollback

healthy=0
for _ in $(seq 1 30); do
  if systemctl is-active --quiet all-history &&
    curl -fsS --max-time 3 http://127.0.0.1:6167/api/health >/dev/null; then
    healthy=1
    break
  fi
  sleep 2
done
[ "$healthy" = 1 ] || rollback

# ---- 原子切换 current 软链 ----
ln -sfn "$release" "$app_dir/current.tmp"
mv -Tf "$app_dir/current.tmp" "$app_dir/current"

# ---- 发布前端静态资源（nginx root）----
install -d "$app_dir/web.next"
rsync -a --delete "$release/web/" "$app_dir/web.next/"
rm -rf "$app_dir/web.prev"
if [ -d "$app_dir/web" ]; then mv "$app_dir/web" "$app_dir/web.prev"; fi
mv "$app_dir/web.next" "$app_dir/web"
rm -rf "$app_dir/web.prev"

# ---- 重载 nginx（使新前端生效）----
if nginx -t >/dev/null 2>&1; then
  systemctl reload nginx || echo 'Warning: nginx reload failed'
else
  echo 'Warning: nginx config test failed; check /etc/nginx/conf.d/all-history.conf'
fi
# 后端健康不代表前端在线：单独探一下 6166，避免 nginx 配置缺失却显示部署成功
sleep 1
curl -fsS --max-time 3 http://127.0.0.1:6166/ >/dev/null 2>&1 ||
  echo 'Warning: frontend on 6166 not responding; check /etc/nginx/conf.d/all-history.conf'

# ---- 只保留最近 5 个 release ----
ls -1dt "$app_dir"/releases/* 2>/dev/null | tail -n +6 | xargs -r rm -rf

echo 'Deployment succeeded: backend 6167 / frontend 6166'
rm -f "$stage/app.tar.gz" "$stage/app.tar.gz.sha256" "$stage/previous.service"
