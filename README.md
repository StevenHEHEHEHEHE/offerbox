# offerbox

`offerbox.com.de` 的对外宣传单页。纯静态、零框架，素材放在仓库里，push 即发布。

## 目录

```
assets/                 素材本体（第一层目录 = 展示分类）
  <分类>/<文件>           图片 jpg/png/webp/svg、视频 mp4、文档 pdf、模型 glb
  <分类>/<文件>.json      可选 sidecar，覆盖标题/标签/描述/日期
web/                    前端源码
  index.html            页面结构（文案都在这里改）
  style.css             样式（配色、间距在 :root 里改）
  app.js                物料渲染与灯箱
  img/wechat-qr.svg     微信二维码占位图，替换成真图
scripts/build-index.mjs 扫描素材、生成缩略图与 manifest、装配 dist
scripts/serve.mjs       本地预览
dist/                   构建产物（不入库，由 Actions 部署）
```

## 本地开发

```bash
npm install
npm run dev          # 构建 + 起本地服务 http://localhost:4173
npm run build        # 只构建，产物在 dist/（本地预览用）
npm run build:pages  # 构建到 docs/（分支部署用，提交后自动发布）
```

## 加一件物料

1. 把文件丢进 `assets/<分类>/`，分类名会成为筛选标签，例如 `assets/2026-campaign/`。
2. 想改标题、标签、描述，就在同目录建一个同名 `.json`：

```json
{
  "title": "春季主视觉",
  "tags": ["海报", "线上投放"],
  "desc": "一套三张，主 KV 与延展。",
  "date": "2026-12-01"
}
```

3. 执行 `npm run build:pages` → 提交 → push，站点自动更新。

图片会自动生成 760px 卡片图与 1800px 灯箱图（WebP），视频自动抽首帧做封面。没有 sidecar 时标题取文件名。

## 改文案

页面所有中文文案都在 `web/index.html` 里，带 `<!-- TODO 替换 -->` 标记的是需要你确认的事实性内容（一句话介绍、联系方式、二维码）。首屏三个数字在 `.hero-stats`。

## 替换二维码

把真实二维码图片（建议 480×480 PNG）放到 `web/img/`，然后改 `index.html` 里的：

```html
<img src="img/wechat-qr.svg" alt="微信二维码" ... />
```

把 `src` 换成新文件名即可。

## 部署

当前走 **分支部署**：仓库 Settings → Pages 的 Source 设为 `Deploy from a branch`，分支 `main`、目录 `/docs`。`docs/` 是 `npm run build:pages` 的产物，带 `.nojekyll` 与 `CNAME`，提交即发布。

仓库里另存了一份 CI 版本：`ci/deploy.yml`（只提交源码，由 CI 构建发布）。推送 `.github/workflows/` 需要 GitHub CLI 具备 `workflow` 权限：

```bash
gh auth refresh -s workflow
git mv ci/deploy.yml .github/workflows/deploy.yml
git commit -m "ci: 启用 Actions 部署" && git push
```

推送后把 Pages 的 Source 切成 **GitHub Actions**，之后只提交 `assets/` 与 `web/` 即可，`docs/` 可以从仓库移除。

## 域名解析（Cloudflare）

| 类型 | 名称 | 内容 |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `stevenhehehehehe.github.io` |

Cloudflare 里这几条记录的代理状态选 **DNS only（灰云）**，否则 GitHub 无法签发 Let's Encrypt 证书。解析生效后在 Pages 设置里开启 Enforce HTTPS。走 GitHub Pages 不需要 ICP 备案。

## 限制

GitHub Pages 单站上限 1GB、带宽 100GB/月（软限制）。素材是高清大图时建议压缩后再入库，或改走对象存储只留索引。
