# offerboxweb — 架构与模块说明

> 最后更新：2026-12-02　｜　详版：`offerbox-建站全记录.md` 第 4–9 节

## 核心模块关系

| 目录 / 文件 | 职责 |
|---|---|
| `assets/<分类>/` | 素材本体；第一层目录名 = 分类（筛选 chip）；同名 `.json` 为 sidecar（title/collection/tags/desc/date/thumb/url/width/height） |
| `assets/links.json` | 纯外链收藏（数组，无对应文件） |
| `scripts/build-index.mjs` | 扫描素材 → 生成 WebP 缩略图 → 写 `data/manifest.json` → 装配 `dist/`（含 `CNAME`、`.nojekyll`） |
| `scripts/serve.mjs` | 零依赖本地静态服务器，端口 4173 |
| `web/index.html` | 页面结构与**全部中文文案** |
| `web/style.css` | 样式；设计变量在 `:root` 与 `html[data-theme="dark"]` |
| `web/app.js` | 主题、导航、入场动画、加载 manifest、筛选、卡片、灯箱、hash 深链 |
| `.github/workflows/deploy.yml` | push `main` → 构建 → upload-pages-artifact → deploy-pages |

## 关键入口

- 页面（2026-12-02 改版）：导航 / 首屏 `#top`（品牌大标题 + 行业胶囊）/ 数字条 `.facts` / 01 求职服务 `#services`（6 张卡片）/ 02 内推流程 `#process`（6 步）/ 03 即将上线 `#platform`（自动化求职平台 + 资讯平台）/ 防坑横幅 `.alert` / 04 宣传物料 `#work`（画廊，ID 与 app.js 绑定勿改）/ 05 关于 `#about` / 联系 `#contact` / 页脚（含「效果因人而异，以协议为准」）。
- 设计令牌：`web/style.css` 的 `:root`（`--blue`、`--hard-c` 偏移阴影色等）与 `html[data-theme="dark"]`。
- 数据：前端只 `fetch('data/manifest.json')`，只依赖 `items[]`；`stats`、`typeLabels` 供 chip 和徽标用。
- 深链：`https://offerbox.com.de/#<item-id>`；主题 key：`localStorage['offerbox-theme']`。

## 核心数据流

素材进 `assets/` 并 push → Actions：`npm ci` → 装 ffmpeg → `build-index.mjs`（sharp 生成 `-card.webp` 760 宽 / `-full.webp` 1800 宽；视频抽帧；PDF 栅格首页；3D 只能靠 sidecar `thumb`）→ `dist/` → Pages 发布。sharp/ffmpeg/pdftoppm 全部可选，缺失只警告不失败。

## 部署拓扑

GitHub Pages（`build_type=workflow`，Enforce HTTPS，Let's Encrypt）← Cloudflare DNS（apex 4 条 A 记录 185.199.108–111.153 + `www` CNAME → `stevenhehehehehe.github.io`，全部灰云）。同 zone 另有 BossHunter 的 `*.offerbox.com.de` Tunnel 记录（橙云）。
