# 全史库 · 部署手册

> 目标形态：单机部署。**后端 6167**（Node/Fastify，提供 `/api`）+ **前端 6166**（nginx 托管静态资源并把 `/api` 反代到 6167）。SQLite 落在本地磁盘。

## 0. CI 自动部署（推荐）

线上使用 **GitHub Actions + SSH/rsync + systemd + nginx**，与同机的 LibreTV 部署方式一致。推送 `main` 自动构建并发布，也可在 Actions 页手动触发。

- 工作流：[.github/workflows/deploy.yml](.github/workflows/deploy.yml)
- 服务器发布脚本：[deploy/deploy.sh](deploy/deploy.sh)
- Nginx 配置：[deploy/nginx.conf](deploy/nginx.conf)

流水线：`npm ci` → `npm run typecheck` → `npm run build` → 打包运行期产物 → rsync 到服务器 → 服务器安装生产依赖并切换 systemd → 健康检查（失败自动回滚）。

服务器目录：

| 项目 | 路径 |
| --- | --- |
| 应用根 | `/opt/all-history` |
| 后端版本 | `/opt/all-history/releases/<run>`，`current` 软链指向当前版本 |
| 前端静态 | `/opt/all-history/web`（nginx root） |
| 数据库 | `/opt/all-history/data/ershisi.db` |

GitHub 仓库 Secrets 需配置：

| Secret | 说明 |
| --- | --- |
| `SSH_HOST` | 服务器地址 |
| `SSH_USER` | SSH 用户（需 root 或免交互 sudo） |
| `SSH_PRIVATE_KEY` | 部署私钥 |
| `SSH_KNOWN_HOSTS` | 服务器主机公钥，建议配置 |

服务器需具备 `curl`、`sha256sum`、`tar`、`xz`、`rsync`、`systemd`、`nginx`。Node 22 可复用服务器已有运行时，缺失时按 CI 提供的版本与校验和自动下载。

> 端口 6166 / 6167 需在**腾讯云安全组**放行；本机 firewalld 未启用时无需额外配置。

## 1. 环境要求

| 项 | 版本 | 说明 |
| --- | --- | --- |
| Node.js | ≥ 22.5 | 需要内置 `node:sqlite`（22.5 起实验可用） |
| 内存 | ≥ 512MB | 一次只读多卷时峰值约 200MB |
| 磁盘 | ≥ 1GB | 当前库约 90MB（含 WAL），全文抓满约 600MB |
| 系统 | Linux x64 / Windows Server | 无需编译工具链 |

## 2. 获取与构建

```bash
git clone git@github.com:hotpotcloud/all-history.git
cd all-history

npm install                # 会通过 prepare 自动构建 packages/shared
npm run build              # shared → api → web（前端产出 apps/web/dist）
```

构建产物：

- `packages/shared/dist/`（类型与常量）
- `apps/api/dist/`（后端 JS）
- `apps/web/dist/`（前端静态文件，被 API 托管）

## 3. 数据准备（三选一）

### 3.1 线上直接抓（推荐首装）

```bash
# 先建目录，再抓正史
npm run crawl -- --cat 正史

# 全书抓取（177 部，耗时数小时，可随时中断重跑）
npm run crawl -- --all

# 指定书与卷段
npm run crawl -- --book songshi --from 1 --to 60
```

- 已入库的卷默认跳过（断点续爬），重跑安全。
- `--force` 强制重抓。
- 抓取期间不要删 `apps/api/data/`。

### 3.2 从本机搬库（推荐迁站）

```bash
# 本机：先做一致性快照，避免拷到写了一半的 WAL
sqlite3 apps/api/data/ershisi.db "PRAGMA wal_checkpoint(TRUNCATE);"

# 传到服务器
scp apps/api/data/ershisi.db user@host:/opt/all-history/apps/api/data/
```

服务器上无需再抓，重启即用。

### 3.3 空库启动

不准备数据也能跑：启动时自动建表并写入书目，首访某卷时按需抓取（首读有等待）。

### 3.4 只补几部新书（线上已有大库时）

线上库常常比本地开发库大得多（当前线上 15,753 卷，仓库内 `apps/api/data` 只是子集），**不要用本地库覆盖线上**，只把缺的几部补进去：

1. 本地抓齐：`npm run crawl -- --book jinpingmei`
2. 从本地库导出这几部的 `catalog` + `juan` + `block`，打成 gzip JSON（一次性脚本即可，不入库）
3. 服务器备份：`cp /opt/all-history/data/ershisi.db /opt/all-history/backup/preimport-$(date +%Y%m%d-%H%M).db`
4. `systemctl stop all-history` → 用 `/opt/all-history/runtime/node-v22.23.4-linux-x64/bin/node` 跑导入脚本 → `systemctl start all-history`
5. 校验：`/api/stats` 的 `juan`/`blocks`/`chars` 增量，以及 `/api/books/<slug>` 的 `done` 是否等于标称卷数

导入按书分事务提交，`juan` 用 `ON CONFLICT(book,no) DO UPDATE`，写入前先删该卷 `block`，因此重复执行安全。抓取与导入都不要与线上服务同时写库，WAL 虽允许并发，但会偶发 `SQLITE_BUSY`。

## 4. 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | `6167` | 监听端口（与线上一致，本地不再另开 8787） |
| `HOST` | `127.0.0.1` | 监听地址（线上为 `0.0.0.0`，由 6166 nginx 反代） |
| `DATA_DIR` | `apps/api/data` | 数据目录（线上为 `/opt/all-history/data`） |
| `LOG_LEVEL` | `info` | Fastify 日志级别 |

## 5. systemd（CI 自动生成，手动部署参考）

`/etc/systemd/system/all-history.service`：

```ini
[Unit]
Description=All History (Quanshi) reader
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/all-history
Environment=NODE_ENV=production
Environment=HOST=0.0.0.0
Environment=PORT=6167
Environment=DATA_DIR=/opt/all-history/data
ExecStart=/usr/bin/node apps/api/dist/server.js
Restart=always
RestartSec=3
ReadWritePaths=/opt/all-history/data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now all-history
sudo systemctl status all-history
curl -s http://127.0.0.1:6167/api/health
```

## 6. Nginx 反代

```nginx
# 前端 6166：静态资源 + /api 反代到后端 6167
server {
    listen 6166;
    server_name history.example.com;

    root /opt/all-history/web;
    index index.html;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # 自托管字体（/fonts/*.woff2）：文件名不带 hash，给 30 天而不是 immutable，
    # 换字体时能靠过期换掉；没有这个头浏览器会反复 304 回源。
    location /fonts/ {
        add_header Cache-Control "public, max-age=2592000";
        try_files $uri =404;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:6167;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;   # 首读按需抓卷可能较慢
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

完整配置见 [deploy/nginx.conf](deploy/nginx.conf)：

HTTPS：

```bash
sudo certbot --nginx -d history.example.com
```

## 7. Docker

```bash
docker build -t all-history:2.0 .
docker run -d --name quanshi \
  -p 127.0.0.1:6167:6167 \
  -v /srv/quanshi/data:/app/apps/api/data \
  --restart always \
  all-history:2.0
```

- 镜像内已 `npm run build`，入口 `node apps/api/dist/server.js`。
- `HEALTHCHECK` 打 `/api/stats`。
- **必须挂卷**，否则容器重建丢库。

## 8. 升级

日常升级只需推送 `main`，GitHub Actions 会自动构建、上传并重启服务；也可在 Actions 页手动触发 `workflow_dispatch`。

服务器端数据在 `/opt/all-history/data`，不在发布目录内，升级不会覆盖它。每次发布只保留最近 5 个 `releases/`；健康检查失败会自动回滚到上一份 systemd 单元。若 `books.json` 有增删，服务重启时会自动 `upsert` 到 `books` 表（旧行不会自动删，需要手工 `DELETE`）。

## 9. 备份

```bash
# 停机备份（最稳）
sudo systemctl stop all-history
cp /opt/all-history/data/ershisi.db /backup/ershisi-$(date +%F).db
sudo systemctl start all-history

# 不停机：SQLite 在线备份
sqlite3 /opt/all-history/data/ershisi.db ".backup '/backup/ershisi-$(date +%F).db'"
```

## 10. 排错

| 现象 | 排查 |
| --- | --- |
| 首页"书目没能取回来" | 后端没起；`curl /api/stats` 看是否 502/连接拒绝 |
| 首页只有少数书 | 前端缓存了旧包；强刷或看 `/api/books` 的 `books.length` |
| 某卷 502 | 源站改版或被限流；稍后重试或换 `src` |
| 403 / 权限错误 | `DATA_DIR` 不可写；检查 systemd 与 `/opt/all-history/data` 属主 |
| 端口占用 | `ss -lntp \| grep -E '6166\|6167'`，改 `PORT` 或停旧进程 |
| 6166 打不开 | 腾讯云安全组未放行；`curl -I http://127.0.0.1:6166` 通说明是外层拦截 |
| 中文乱码 | 抓 `xug` 源需 GBK 解码，确认用的是编译后的 `dist`（`TextDecoder('gbk')`） |

## 11. 出网与合规

- 抓取依赖三个源站可达；只读、低频（320–700ms 间隔），不做并发轰炸。
- 正文为公有领域古籍，标点分段取自公开整理本；站点须保留"仅供个人研读"声明。
- 若商用或大规模转载，请自行核对各源站的授权条款。

## 12. 免费域名与备案

不想买域名时，可用免费通配 DNS 直接映射到本机公网 IP，无需注册：

| 服务 | 访问示例 | 说明 |
| --- | --- | --- |
| sslip.io | `http://119-29-189-103.sslip.io:6166` | 主机名里编码 IP，立刻可用 |
| nip.io | `http://119.29.189.103.nip.io:6166` | 同上，另一种写法 |

**实测结论（重要）**：腾讯云按**域名 Host** 拦截未备案域名，**与端口无关**——即使是 6166，也会被 302 到 `dnspod.qcloud.com/static/webblock.html`（EdgeOne 拦截页）。只有**直接用公网 IP 访问**不受影响。免费二级域名（sslip/nip/DuckDNS）无法做 ICP 备案（备案要求自有顶级域名），因此在大陆服务器上无法稳定绑定。

可选方案：

| 方案 | 成本 | 说明 |
| --- | --- | --- |
| 直接用 IP | 0 | `http://<公网IP>:6166`，现在即可用，无 HTTPS |
| 正规域名 + ICP 备案 | 域名几十元/年 | 合规、可上 80/443 + HTTPS，备案需几天 |
| Cloudflare Tunnel / 内网穿透 | 免费 | 免备案、可 HTTPS；quick tunnel 地址重启会变，固定需域名 |
| 境外服务器 | 迁移成本 | 免备案，但需换机器 |

其他免费方案：DuckDNS（`xxx.duckdns.org`，需账号 token 更新 A 记录）、eu.org（免费二级域名，人工审核较慢）。Freenom 的免费顶级域名现已停止发放。

## 13. Cloudflare Tunnel（免备案 HTTPS）

当没有备案域名、又不想暴露入站端口时，用 Cloudflare Quick Tunnel 从服务器主动外连，给站点一个免费的 `https://*.trycloudflare.com` 地址。它只反代本机 `127.0.0.1:6166`，**不依赖安全组、也不需要备案**。

安装与启动（`cloudflared` 二进制从 GitHub Releases 获取；国内服务器直连 GitHub 可能很慢，可先在本机下载 `cloudflared-linux-amd64` 再 `scp` 上传）：

```bash
install -m 755 cloudflared-linux-amd64 /usr/local/bin/cloudflared
cloudflared --version

cp deploy/cloudflared-all-history.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now cloudflared-all-history
```

取当前公网地址：

```bash
journalctl -u cloudflared-all-history -o cat \
  | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -1
```

注意：

- quick tunnel 地址**每次重启/重连都会变**，只适合临时演示或个人自用。
- 想要固定域名，用命名隧道：`cloudflared tunnel login` → `create` → `route dns <name> <host>`，域名需托管在 Cloudflare（域名本身要花钱，但走 Cloudflare 无需备案）。
- 隧道已注册但本地打不开时，先确认 DNS 能解析 `*.trycloudflare.com`；部分大陆网络会污染该域名，可换 DNS 或改用国内内网穿透服务。