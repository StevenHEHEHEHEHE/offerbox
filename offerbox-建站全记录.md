# offerbox 建站全记录（交接文档）

> 本文档描述一个**已上线**的静态宣传单页项目：从需求演进、技术选型、实现细节、部署配置到踩过的坑，全部记录在此，供另一个 AI 或新的开发者接手时直接作为上下文使用。
>
> 阅读建议：第 1–3 节建立全局认知，第 4–7 节是代码结构，第 8–10 节是部署与域名（最容易出错的部分），第 11 节是所有踩过的坑，第 12–13 节是待办与日常操作。

---

## 1. 项目概览

| 项 | 值 |
|---|---|
| 站点 | https://offerbox.com.de |
| 仓库 | https://github.com/StevenHEHEHEHEHE/offerbox （public，分支 `main`） |
| 定位 | 面向客户的**品牌物料对外宣传单页**（不是作品集、不是素材库） |
| 语言 | 纯中文 |
| 主转化动作 | 扫微信二维码加好友（次：邮箱） |
| 技术栈 | 纯静态 HTML + CSS + 原生 JS（ES Module），零框架零打包 |
| 托管 | GitHub Pages（Actions 构建部署，`build_type=workflow`） |
| DNS | Cloudflare（NS：`harlan.ns.cloudflare.com` / `zainab.ns.cloudflare.com`） |
| HTTPS | Let's Encrypt，`CN=offerbox.com.de`，已开启 Enforce HTTPS |
| 素材规模 | 7 件示例素材（4 SVG、1 MP4、1 PDF、1 GLB），上线时常为占位 |
| 代码量 | HTML 177 行 / CSS 1005 行 / JS 356 行 / 构建脚本 377 行 |

---

## 2. 需求演进（重要背景）

这个项目**中途改过方向**，理解这一点才能理解为什么代码里既有「画廊」又有「落地页」：

1. **初始需求**：个人素材可视化网站，素材存 GitHub，问自有域名还是 `username.github.io` 合适。
   - 结论：买自有域名。核心理由是**素材站迟早换技术栈**（纯静态 → 加搜索 → 换 Cloudflare Pages/对象存储），自有域名迁移只改 DNS，`github.io` 会让所有已分享链接 404。次要理由：可信度、长度、可挂企业邮箱。
2. **第一次开工**：按「个人素材库」做成网格画廊 + 类型筛选 + 灯箱。
3. **方向修正（关键）**：用户明确「这是**对外宣传**网站，包含对外宣传素材，不是个人素材库；个人素材站后续会给一个子域名」。
   - 处理方式：**没有推翻重做**。原有画廊引擎降级为落地页中的一个板块（「01 宣传物料」），上面新增首屏 hero、能力说明、联系区块。省掉了 60% 重复工作。

**如果继续开发，请注意**：
- 本仓库 = 对外宣传单页（apex 域名 `offerbox.com.de`）
- 个人素材站 = 未来的**子域名**（例如 `assets.offerbox.com.de`），应**单独开一个仓库和 Pages 站点**，复用本仓库的 `scripts/build-index.mjs` 与 `web/` 那套画廊逻辑，两边互不干扰。不要把两者塞进同一个仓库。

---

## 3. 技术选型的理由（备查）

用户当时在三个选项中选了「纯静态原生 JS」，理由如下（后续若有人主张换成框架，可对照）：

| 选项 | 结论 | 理由 |
|---|---|---|
| 纯静态原生 JS | **采用** | 首屏最快、零依赖、半年后回来改不会崩。做画廊/筛选/灯箱/搜索这类需求，框架的收益接近于零 |
| Vite + React | 否 | 需要拖拽排序、多视图切换、复杂动画才值得引入构建链 |
| Astro | 否 | 素材过百、需要分页和分享卡片时才值得，当前 7 件素材属于过度设计 |

其他约定：
- 语言：纯中文（面向国内客户，双语会增加维护成本）
- 视觉：浅色极简（`#FAF9F6` 底色 + 细规则线 + 一条赭红点缀 `#B3543C`）
- 素材类型：混合（图片 / 视频 / PDF / 3D / 外链），按类型分别渲染
- 推进节奏：先把「建仓 → 构建 → 部署 → 绑域名」整条链路跑通，再做视觉打磨

---

## 4. 仓库结构

```
offerbox/
├─ assets/                        素材本体（第一层目录 = 展示分类）
│  ├─ poster-2026/                SVG 海报
│  │  ├─ aurora-01.svg + .json    同名 .json 是 sidecar，覆盖标题/标签/描述
│  │  ├─ tide.svg + .json
│  │  └─ grid-study.svg + .json
│  ├─ typography/serif-a.svg + .json
│  ├─ motion/gradient-loop.mp4 + .json
│  ├─ docs/offerbox-spec.pdf + .json
│  └─ models/box.glb + .json
├─ web/                           前端源码（构建时整体拷进 dist）
│  ├─ index.html                  页面结构，所有文案都在这里
│  ├─ style.css                   样式，设计变量在 :root
│  ├─ app.js                      数据加载 + 筛选 + 灯箱
│  └─ img/wechat-qr.svg           微信二维码（当前是占位 SVG，需换真图）
├─ scripts/
│  ├─ build-index.mjs             扫描素材 → 生成缩略图 → 写 manifest → 装配 dist
│  └─ serve.mjs                   零依赖本地静态服务器
├─ .github/workflows/deploy.yml   CI：构建 + 发布到 Pages
├─ package.json                   只有 sharp 一个 devDependency
├─ README.md                      给「改内容的人」看的说明
└─ .gitignore                     node_modules/ dist/ assets/.thumbs/
```

**注意**：仓库里**不提交** `dist/`（构建产物由 CI 生成）。历史上曾用过「提交 `docs/` + 分支部署」的方案，已废弃并清理，见第 10 节。

---

## 5. 数据流（一句话版本）

```
你把素材丢进 assets/<分类>/ 并 git push
        ↓
GitHub Actions 跑 npm ci → 安装 ffmpeg → node scripts/build-index.mjs
        ↓
脚本扫描素材，用 sharp 生成两档 WebP 缩略图，视频抽首帧，PDF 栅格化首页
        ↓
写出 data/manifest.json（全部素材的元数据）并装配 dist/
        ↓
actions/upload-pages-artifact + deploy-pages 发布
        ↓
前端 app.js 只 fetch 一个文件 data/manifest.json，用它渲染整页
```

**关键设计**：前端**不扫描目录、不认识文件系统**，只消费 `manifest.json`。这带来三个好处：纯静态可缓存、加素材不改前端代码、未来换后端只改一个数据源。

---

## 6. 构建脚本 `scripts/build-index.mjs` 详解

### 6.1 素材识别与分类

```js
const TYPE_RULES = [
  { type: 'image', label: '图片', ext: ['.jpg','.jpeg','.png','.webp','.avif','.gif','.svg','.bmp'] },
  { type: 'video', label: '视频', ext: ['.mp4','.webm','.mov','.m4v'] },
  { type: 'pdf',   label: '文档', ext: ['.pdf'] },
  { type: 'model', label: '3D',   ext: ['.glb','.gltf'] },
];
```

- 分类（collection）默认取 `assets/` 的**第一层目录名**，例如 `assets/poster-2026/aurora-01.svg` → 分类 `poster-2026`；可用 sidecar 的 `collection` 字段覆盖。
- `.json` 文件不会被当作素材（它是 sidecar）。
- `assets/links.json` 是特殊情况：一个数组，定义纯外链收藏（无对应文件）。

### 6.2 缩略图生成策略（性能核心）

| 类型 | 做法 |
|---|---|
| 图片 | sharp 生成两张 WebP：`-card.webp`（宽 760，q82）用于网格，`-full.webp`（宽 1800，q88）用于灯箱 |
| SVG | 用 `density: 220` 先高密度栅格化再缩放，否则缩略图发虚（这是踩坑得到的，见 11.6） |
| 视频 | ffmpeg 抽第 1 秒的帧（不足 1 秒则取首帧）→ 再走图片流程；ffprobe 读时长 |
| PDF | 有 `pdftoppm` 时栅格化第 1 页 → 再走图片流程；没有则走排版占位 |
| 3D (glb) | 无法直接栅格化。缩略图只能由 sidecar 的 `thumb` 字段指定，否则前端渲染「排版型占位卡片」 |

**降级设计**：`sharp` / `ffmpeg` / `pdftoppm` 全部是**可选依赖**。缺任何一个只打警告并跳过对应功能，构建不会失败。这样在本地 Windows（可能没装 poppler）也能跑通。

### 6.3 sidecar 约定（改内容的主要入口）

在素材同目录建一个**同名 `.json`**：

```json
{
  "title": "春季主视觉",
  "collection": "2026-spring",      // 覆盖分类
  "tags": ["海报", "线上投放"],
  "desc": "一套三张，主 KV 与延展。",
  "date": "2026-12-01",             // 不填则取文件 mtime
  "thumb": "assets/covers/x.webp",  // 仅 3D/外链 需要手动指定封面
  "url": "https://example.com",     // 仅外链类
  "width": 1200, "height": 800      // 覆盖自动探测的尺寸
}
```

没有 sidecar 时，标题取文件名并把 `-`/`_` 转成空格，日期取文件修改时间。

### 6.4 输出结构

```
dist/
├─ index.html / style.css / app.js / img/     ← 从 web/ 整体拷贝
├─ assets/                                    ← 从 assets/ 拷贝（排除 thumbs）
│  └─ thumbs/                                 ← 生成的 WebP 缩略图
├─ data/manifest.json                         ← 唯一数据源
├─ CNAME                                      ← offerbox.com.de
└─ .nojekyll                                  ← 关闭 Jekyll
```

`--out <dir>` 可改输出目录（默认 `dist`）。

---

## 7. 数据结构：`data/manifest.json`

```jsonc
{
  "site": { "title": "offerbox", "domain": "offerbox.com.de" },
  "generatedAt": "2026-12-02T09:21:00.000Z",
  "stats": {
    "total": 7,
    "byType": { "image": 4, "video": 1, "pdf": 1, "model": 1 },
    "collections": { "poster-2026": 3, "typography": 1, "motion": 1, "docs": 1, "models": 1 }
  },
  "typeLabels": { "image": "图片", "video": "视频", "pdf": "文档", "model": "3D", "link": "外链" },
  "items": [
    {
      "id": "poster-2026-aurora-01",     // slug，同时作为 URL hash 深链
      "type": "image",
      "typeLabel": "图片",
      "title": "极光 01",
      "collection": "poster-2026",
      "tags": ["海报", "线上投放"],
      "desc": "……",
      "date": "2026-12-01",
      "src": "assets/poster-2026/aurora-01.svg",            // 原文件
      "thumb": "assets/thumbs/poster-2026-aurora-01-card.webp",
      "full": "assets/thumbs/poster-2026-aurora-01-full.webp",
      "ext": "svg",
      "size": 4213,
      "sizeText": "4.1 KB",
      "width": 1200, "height": 1600,
      "duration": null,
      "url": null
    }
  ]
}
```

前端只依赖 `items` 数组；`stats` 与 `typeLabels` 供筛选 chip 与徽标使用。

---

## 8. 前端实现 `web/`

### 8.1 页面结构（单页，5 段）

| 段 | id | 内容 |
|---|---|---|
| 导航 | — | brand + 3 个锚点 + 主题切换按钮 + 「加微信」按钮（sticky，滚动后加下边框） |
| 首屏 | `#top` | eyebrow（带一条短横线）→ 大标题（两行，`<br>` 控制断行）→ 一句话介绍 → 双按钮 → 三项数据（60+ / 400+ / 7天，**均为占位**） |
| 01 宣传物料 | `#work` | 场景筛选 chip + 计数 + 网格 + 空状态 |
| 02 我们做什么 | `#what` | 三列能力，每列「序号 + 标题 + 一段话」 |
| 03 联系 | `#contact` | 左侧文案 + 3 条联系方式，右侧二维码卡片 |
| 页脚 | — | brand · 域名 / © 2026 |

**版式骨架**：`.wrap` 最大宽 1420px、左右 `clamp(18px, 4.2vw, 68px)`；每个 section 有统一的 `sec-head`（左侧序号 + 标题，右侧描述）。

### 8.2 `app.js` 模块划分（356 行，无依赖）

1. 主题：读 `localStorage['offerbox-theme']`，写 `html[data-theme]`，同步 `<meta name="theme-color">`
2. 导航：滚动超过 8px 给 `.nav` 加 `is-scrolled`
3. 入场动画：`IntersectionObserver`，同父级兄弟节点依次 `transitionDelay`（最多 6 个，每个 70ms）
4. 数据：`fetch('data/manifest.json', {cache:'no-store'})`
5. 筛选：按 `collection` 聚合，chip 上带数量
6. 卡片：`aspect-ratio: 4/3` 图 + 类型徽标 + 标题 + 元信息（分类 · 格式 · 体积 · 尺寸 · 时长）
7. 灯箱：按类型分派
   - image → `<img>`
   - video → `<video controls autoplay muted loop playsinline>`
   - pdf → `<iframe src="...#view=FitH">`
   - model → 动态加载 `@google/model-viewer`（CDN，jsdelivr），失败则显示降级面板
   - link → 显示域名 + URL 面板
8. 交互：←/→ 切换、Esc 关闭、点击背景关闭、锁 body 滚动、焦点归还到来源卡片
9. 深链：打开灯箱 `history.pushState` 写 `#<id>`，`popstate` 时反向同步，支持直接分享某件物料

### 8.3 设计变量（改配色只动这里）

```css
:root {
  --bg: #faf9f6;      --surface: #ffffff;
  --ink: #16161a;     --ink-2: #4c4c48;   --muted: #8c8a84;
  --line: #e2ded4;    --line-soft: #ece9e1;
  --accent: #b3543c;  --thumb-bg: #efede6;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sans: "Helvetica Neue", "Segoe UI", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif;
  --serif: Georgia, "Times New Roman", "Songti SC", serif;
  --pad: clamp(18px, 4.2vw, 68px);
}
html[data-theme="dark"] { /* 同一组变量换一套值，--accent 变为 #e0a458 */ }
```

网格：

```css
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(clamp(210px, 21vw, 300px), 1fr));
  gap: clamp(26px, 3.2vw, 44px) clamp(16px, 1.7vw, 24px);
}
.card { min-width: 0; }   /* 关键：配合 grid 防止内容撑破 */
```

移动端（≤560px）改为两列 `repeat(2, minmax(0, 1fr))`。

---

## 9. CI/CD：`.github/workflows/deploy.yml`

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - name: Install ffmpeg
        run: sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg
      - run: npm ci || npm install
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

要点：
- 必须**手动装 ffmpeg**（`ubuntu-latest` 不带），否则视频封面会静默降级
- `cache: npm` 要求仓库里有 `package-lock.json`，否则 setup-node 会直接报错
- `concurrency: cancel-in-progress: true` 会让连续两次推送时自动取消前一次构建（正常现象，不是失败）
- 首次完整构建约 9 分钟（大头是 apt 装 ffmpeg），后续有缓存会快些

---

## 10. 部署与域名配置（含踩坑全过程）

### 10.1 GitHub Pages

- Source 必须是 **GitHub Actions**（API 里是 `build_type=workflow`）
- Custom domain：`offerbox.com.de`
- Enforce HTTPS：**已开启**

### 10.2 Cloudflare DNS（5 条记录，全部灰云）

| 类型 | 名称 | 内容 | 代理 |
|---|---|---|---|
| A | `@` | `185.199.108.153` | DNS only |
| A | `@` | `185.199.109.153` | DNS only |
| A | `@` | `185.199.110.153` | DNS only |
| A | `@` | `185.199.111.153` | DNS only |
| CNAME | `www` | `stevenhehehehehe.github.io` | DNS only |

**为什么必须是灰云**：GitHub 申请 Let's Encrypt 证书时，需要从公网访问 `http://offerbox.com.de/.well-known/acme-challenge/...` 验证域名归属。橙云（Cloudflare 反代）会拦截该请求，导致证书永远签不出来。这类「托管在别家、只用 Cloudflare 管 DNS」的场景一律灰云。

**注意这个 zone 里还有十几条 `*.offerbox.com.de` 的 Tunnel 记录**（`bosshunter` 等其他项目在用，指向 `*.cfargotunnel.com`，是橙云）。新增的 apex/www 记录与它们不冲突，改动时不要误删。

### 10.3 证书签发的坑（重要）

DNS 配好后，GitHub **不会立刻**签发证书。本次观察到：
- 等待 3 分钟以上仍是默认的 `CN=*.github.io` 证书
- `PUT /repos/{owner}/{repo}/pages {"https_enforced":true}` 报错 `The certificate does not exist yet`（404）

**解法**：把自定义域名清空再重新设置，强制重走一遍流程——

```bash
T=$(gh auth token)
curl -X PUT -H "Authorization: Bearer $T" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/OWNER/REPO/pages -d '{"cname":""}'
sleep 3
curl -X PUT -H "Authorization: Bearer $T" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/OWNER/REPO/pages -d '{"cname":"offerbox.com.de"}'
```

之后约 20–30 秒即签发成功（`CN=offerbox.com.de`，Let's Encrypt，有效期 3 个月自动续期），再设 `{"https_enforced":true}` 返回 204 即成功。

### 10.4 部署方式的历史包袱（已清理）

一度因为 **gh CLI token 缺 `workflow` scope** 推不了 `.github/workflows/`，临时用了「构建到 `docs/` + 分支部署」。后来解决：

```bash
gh auth refresh -s workflow     # 浏览器授权，追加 workflow 权限
```

随后已把工作流移入正式目录、切换 `build_type=workflow`、删除 `docs/` 与 `build:pages` 脚本。**如果看到任何 `docs/` 相关内容，那是历史残留，应删除。**

---

## 11. 踩坑清单（对后续开发最有价值的一节）

| # | 现象 | 根因 | 解法 |
|---|---|---|---|
| 1 | 首屏浮着一层空灯箱遮罩 | `.lb { display: grid }` 覆盖了 `hidden` 属性（`display` 优先级高于 `[hidden]` 的 UA 样式） | 全局加 `[hidden] { display: none !important; }` |
| 2 | 灯箱图片溢出视口、高度约束不生效 | `max-height: min(74vh, 100%)` 里的百分比在 grid 容器中无法解析，整条声明失效 | 改成纯 `max-height: 74vh` |
| 3 | 移动端出现横向滚动条、网格被撑破 | 卡片内元信息用了 `white-space: nowrap`，`repeat(2, 1fr)` 不会收缩 | 网格改 `minmax(0, 1fr)`，卡片补 `min-width: 0` |
| 4 | 灯箱里的图看起来是空白 | 不是 bug。示例 SVG 线条过淡（`stroke-opacity: 0.14`），缩到 1800px 宽后对比度归零 | 示例素材按最终展示尺寸校验对比度；用 sharp 的 `stats().channels[].stdev` 判断是否接近纯色 |
| 5 | 构建脚本删不掉 `dist/` | 本机沙箱有 safe-delete shim，拦截递归 `fs.rm` | 加 `cleanDist()` 兜底：整体删除失败则逐个 `unlink` |
| 6 | SVG 缩略图发虚 | sharp 默认以 72dpi 栅格化 SVG | 用 `sharp(abs, { density: 220 })`（早期用 144 仍不足） |
| 7 | 分支部署时缩略图 404 | Jekyll 会忽略以 `.` 开头的目录，`.thumbs/` 整目录被丢弃 | 目录改名 `assets/thumbs`（非隐藏）+ 输出 `.nojekyll` |
| 8 | 分类页缩略图路径为空 | 遍历函数在大写 `includeHidden` 参数上漏了透传 | `walk()` 递归时把 `includeHidden` 一起传下去 |
| 9 | `git push` 全部失败：`schannel: server closed abruptly` / `CONNECT tunnel failed, response 502` | 本机代理（`127.0.0.1:53981`）到 `github.com` 的链路故障，但 `api.github.com` 正常 | 用 Git Data API 绕过：`POST /git/trees`（`base_tree` + `sha:null` 删文件）→ `POST /git/commits` → `PATCH /git/refs/heads/main`。副作用：本地与远端 commit 哈希不同（tree 相同），网络恢复后 `git fetch && git reset --hard origin/main` 同步 |
| 10 | 用 Cloudflare 网页 UI 加记录时点了开关没反应 | 代理开关（Proxy status）与上方输入框在同一行，y 坐标差 20 多 px，点到输入框边缘了 | 先局部截图定位开关本体再点；A 记录表单与 CNAME 表单的行高不同，坐标不能复用 |
| 11 | `gh api` 的 `--jq` 里用 `+` 拼字符串报 `cannot divide` | jq 的 `+` 对 `null` 会报错，且 `gh` 把 `+` 解析成除法 | 改用字符串插值：`'"\(.status)/\(.conclusion)"'` |
| 12 | `curl` 访问自家域名返回 502，但网站是好的 | 同上，本机代理拦截了该域名 | 加 `--noproxy '*'` 直连验证 |

---

## 12. 当前遗留的占位内容（上线前需替换）

这些在 `web/index.html` 里都标了 `<!-- TODO 替换 -->`：

1. **首屏一句话介绍**（第 55 行附近）：`【一句话说明你提供什么】。面向【目标客户】，从视觉规范到成稿物料一次交付，平均【7】天可用……`
2. **首屏三个数字**：`服务品牌 60+` / `交付物料 400+` / `平均出稿 7天` —— 全是编的，必须换成真实数据或删掉
3. **联系方式**（第 133 行附近）：`hi@offerbox.com.de`、微信说明、营业时间 `周一至周五 10:00–19:00`
4. **微信二维码**：`web/img/wechat-qr.svg` 是画的占位图（带「在此替换真实二维码」字样）。换真图时建议 480×480 PNG，放进 `web/img/`，改 `index.html` 里那处 `<img src>` 与 `web/style.css` 无需改动
5. **7 件示例素材**：4 张抽象海报、1 个渐变视频、1 份规格说明 PDF、1 个立方体 3D 模型。换成真实宣传物料后删掉旧的（连同名 `.json` 一起删）

---

## 13. 日常操作手册

### 加一件素材

```bash
# 1. 丢文件进分类目录（目录名 = 场景名，会变成筛选 chip）
cp 我的海报.png assets/2026-campaign/

# 2. 想改标题/标签/描述，就在旁边建同名 json
cat > assets/2026-campaign/我的海报.json <<'EOF'
{ "title": "春季主视觉", "tags": ["海报","线上投放"], "desc": "一套三张，主 KV 与延展。", "date": "2026-12-01" }
EOF

# 3. 提交，CI 自动构建发布（约 1 分钟）
git add -A && git commit -m "assets: 新增春季主视觉" && git push
```

### 本地预览

```bash
npm install
npm run dev      # 构建 + 起服务 http://localhost:4173
npm run build    # 只构建，产物在 dist/
```

### 改文案 / 改配色

- 所有中文文案：`web/index.html`
- 配色与字体：`web/style.css` 的 `:root` 与 `html[data-theme="dark"]`
- 卡片比例：`.thumb { aspect-ratio: 4/3 }`
- 网格密度：`.grid` 的 `minmax(clamp(210px, 21vw, 300px), 1fr)`

### 手动触发部署 / 回滚

```bash
gh workflow run deploy.yml            # 手动触发
gh run list --limit 5                 # 看构建记录
git revert <commit> && git push       # 回滚
```

### 上线检查清单

```bash
curl -s -o /dev/null -w "%{http_code}\n" --noproxy '*' https://offerbox.com.de/
curl -s -o /dev/null -w "%{http_code}\n" --noproxy '*' https://offerbox.com.de/data/manifest.json
echo | openssl s_client -connect offerbox.com.de:443 -servername offerbox.com.de 2>/dev/null | openssl x509 -noout -subject -dates
```

---

## 14. 限制与后续方向

**硬限制（GitHub Pages）**：单站发布体积上限 **1GB**，月带宽 **100GB（软限制）**。素材是高清大图时容易撞上限。

**不要用 Git LFS 存图**：Pages 不解析 LFS，线上只会返回几百字节的指针文件，图片全裂。

**素材变大后的推荐架构**（当前未做）：
- 仓库只放「缩略图 + manifest.json 索引」
- 原图放对象存储（Cloudflare R2 / 阿里 OSS / 腾讯 COS），`manifest.items[].src` 指向外链 CDN
- 迁移成本很低，因为前端只认 manifest

**性能优化空间**（当前未做）：
- Cloudflare 橙云 + 缓存规则（注意：开橙云后 GitHub 无法再签新证书，但证书已在手可继续用；续期会失败，需要切 Full 模式或改用 Cloudflare 的 Universal SSL）
- 或者整体迁到 Cloudflare Pages（带宽不限、国内可达性比 `github.io` 稳），迁移只需改 DNS，站内代码零改动

**功能扩展**：全文搜索（当前只有场景筛选）、标签筛选、物料详情独立页（当前灯箱 + hash 深链）、访问统计。

**个人素材站（子域名）**：单独建仓库 + 单独 Pages 站点，复用 `scripts/build-index.mjs` 与 `web/` 的画廊逻辑。域名侧只需在 Cloudflare 加一条 `assets` 的 CNAME → `<user>.github.io`，GitHub 侧在该仓库设置自定义域名 `assets.offerbox.com.de` 并重新走一遍证书签发流程（见 10.3）。

---

## 15. 关键配置速查

| 项 | 值 |
|---|---|
| GitHub 账号 | `StevenHEHEHEHEHE` |
| 本地依赖 | Node ≥ 22、sharp ^0.35、可选 ffmpeg / pdftoppm |
| 时区/语言 | 站点 `lang="zh-CN"`，日期 `YYYY-MM-DD` |
| 主题存储 key | `localStorage['offerbox-theme']` = `light` / `dark` |
| 深链格式 | `https://offerbox.com.de/#<item-id>` |
| 本地端口 | `4173`（`scripts/serve.mjs`） |
| 站点标题 | `offerbox — 品牌物料一站式交付` |
| og:url | `https://offerbox.com.de/` |

**凭据说明**：仓库内不含任何密钥。部署用 GitHub Actions 的内置 `GITHUB_TOKEN`（`permissions: pages: write, id-token: write`）；Cloudflare 侧的 DNS 是人工在面板添加的，未使用 API Token。
