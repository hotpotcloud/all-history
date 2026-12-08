# 全史库 · 部署手册

> 目标形态：单机部署，一个 Node 进程同时提供 API 与前端静态资源，SQLite 落在本地磁盘。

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

# 全书抓取（157 部，耗时数小时，可随时中断重跑）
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

## 4. 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | `8787` | 监听端口 |
| `HOST` | `127.0.0.1` | 反代后端建议保持仅本机 |
| `DATA_DIR` | `apps/api/data` | 数据目录，容器部署挂卷到这里 |
| `LOG_LEVEL` | `info` | Fastify 日志级别 |

## 5. systemd（推荐）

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
Environment=HOST=127.0.0.1
Environment=PORT=8787
Environment=DATA_DIR=/opt/all-history/apps/api/data
ExecStart=/usr/bin/node apps/api/dist/server.js
Restart=always
RestartSec=3
ReadWritePaths=/opt/all-history/apps/api/data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now all-history
sudo systemctl status all-history
curl -s http://127.0.0.1:8787/api/stats
```

## 6. Nginx 反代

```nginx
upstream quanshi { server 127.0.0.1:8787; keepalive 16; }

server {
    listen 80;
    server_name history.example.com;

    # 静态资源由 Node 托管，这里只做缓存与压缩透传
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    location /assets/ {
        proxy_pass http://quanshi;
        proxy_cache_valid 200 30d;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location / {
        proxy_pass http://quanshi;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;   # 首读按需抓卷可能较慢
    }
}
```

HTTPS：

```bash
sudo certbot --nginx -d history.example.com
```

## 7. Docker

```bash
docker build -t all-history:2.0 .
docker run -d --name quanshi \
  -p 127.0.0.1:8787:8787 \
  -v /srv/quanshi/data:/app/apps/api/data \
  --restart always \
  all-history:2.0
```

- 镜像内已 `npm run build`，入口 `node apps/api/dist/server.js`。
- `HEALTHCHECK` 打 `/api/stats`。
- **必须挂卷**，否则容器重建丢库。

## 8. 升级

```bash
cd /opt/all-history
git pull
npm install
npm run build
sudo systemctl restart all-history
```

数据在 `apps/api/data`，不在 git 里，升级不动它。若 `book.json` 有增删，重启时会自动 `upsert` 到 `books` 表（旧行不会自动删，需要手工 `DELETE`）。

## 9. 备份

```bash
# 停机备份（最稳）
sudo systemctl stop all-history
cp apps/api/data/ershisi.db /backup/ershisi-$(date +%F).db
sudo systemctl start all-history

# 不停机：SQLite 在线备份
sqlite3 apps/api/data/ershisi.db ".backup '/backup/ershisi-$(date +%F).db'"
```

## 10. 排错

| 现象 | 排查 |
| --- | --- |
| 首页"书目没能取回来" | 后端没起；`curl /api/stats` 看是否 502/连接拒绝 |
| 首页只有少数书 | 前端缓存了旧包；强刷或看 `/api/books` 的 `books.length` |
| 某卷 502 | 源站改版或被限流；稍后重试或换 `src` |
| 403 / 权限错误 | `DATA_DIR` 不可写；检查 systemd `ReadWritePaths` 与目录属主 |
| 端口占用 | `ss -lntp \| grep 8787`，改 `PORT` 或停旧进程 |
| 中文乱码 | 抓 `xug` 源需 GBK 解码，确认用的是编译后的 `dist`（`TextDecoder('gbk')`） |

## 11. 出网与合规

- 抓取依赖三个源站可达；只读、低频（320–700ms 间隔），不做并发轰炸。
- 正文为公有领域古籍，标点分段取自公开整理本；站点须保留"仅供个人研读"声明。
- 若商用或大规模转载，请自行核对各源站的授权条款。