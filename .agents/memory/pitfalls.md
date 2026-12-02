# offerboxweb — 环境坑点与排错记录

> 遇到非显而易见的环境问题、历史 Bug 或第三方库坑点，解决后立即记录。
> 最后更新：2026-12-02　｜　完整 12 条见 `offerbox-建站全记录.md` 第 11 节，这里只留最容易重犯的。

## 部署 / 域名

### [证书] 配好 DNS 后 GitHub 迟迟不签证书
- **现象**：仍是 `CN=*.github.io`；设 `https_enforced` 报 `The certificate does not exist yet`。
- **解决方案**：通过 Pages API 先把 `cname` 设为 `""`，等 3 秒再设回 `offerbox.com.de`，20–30 秒后签发；然后再设 `https_enforced:true`（返回 204）。命令见文档 10.3。
- **预防措施**：apex / www 保持灰云；新增子域名站点同样走这套流程。

### [DNS] 同 zone 混有 BossHunter Tunnel 记录
- **风险**：在 Cloudflare 面板批量改动或清理时，误删 `*.offerbox.com.de` 的 Tunnel 记录会让 BossHunter 学员站全部打不开。
- **预防措施**：只动 apex `@` 的 A 记录与 `www`；改前先截图或导出记录。

### [CI] Actions 相关
- 必须手动安装 ffmpeg，否则视频封面静默降级。
- `setup-node` 开了 `cache: npm`，仓库必须有 `package-lock.json`。
- 连续 push 时上一次构建被取消属正常（`cancel-in-progress`）。
- gh token 缺 `workflow` scope 会推不了工作流文件：`gh auth refresh -s workflow`。

### [网络] 本机代理导致 push / curl 失败
- **现象**：`git push` 报 `schannel: server closed abruptly` / `CONNECT tunnel failed, response 502`；curl 访问自家域名 502。
- **根因**：本机代理（`127.0.0.1:53981`）到 `github.com` 及本站的链路故障，`api.github.com` 正常。
- **解决方案**：curl 加 `--noproxy '*'` 验证；push 不通时曾用 Git Data API 绕过（trees → commits → refs）。
- **⚠️ 风险**：这样做之后本地与远端的 commit 哈希会不同，事后必须 `git fetch && git reset --hard origin/main`，会丢掉本地未推送的改动。执行前先确认本地没有未提交或未推送的改动。

### [本机] `npm ci` 报 ENOTSUP symlink（2026-12-02）
- **现象**：`ENOTSUP: operation not supported on socket, symlink ... node_modules/.bin/semver`。
- **根因**：Agent shell 挂载的 D 盘不支持创建符号链接。
- **解决方案**：`npm ci --no-bin-links`，之后 `npm run build` 正常（构建脚本直接用 `node` 调用，不依赖 `.bin`）。

## 前端

| 现象 | 解法 |
|---|---|
| 灯箱遮罩在首屏常驻 | 全局 `[hidden] { display: none !important; }` |
| 灯箱图片高度约束失效 | 不在 grid 中用百分比，改纯 `max-height: 74vh` |
| 移动端横向滚动 | 网格 `minmax(0, 1fr)` + 卡片 `min-width: 0` |
| SVG 缩略图发虚 | `sharp(abs, { density: 220 })` |
| 缩略图在 Pages 上 404 | 目录不能以 `.` 开头（Jekyll 会忽略），并输出 `.nojekyll` |

## 记录模板

### [分类] 问题简述（YYYY-MM-DD）
- **现象**：具体报错或异常表现
- **根因**：触发原因
- **解决方案**：已验证有效的处理方式
- **预防措施**：后续如何避免再踩
