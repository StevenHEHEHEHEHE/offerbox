# offerboxweb — 跨会话进度与交接上下文

> 最后更新：2026-12-28

## 当前目标
- 在已上线的 offerbox.com.de 宣传单页基础上继续开发（具体需求待用户给出）。

## 已完成
- 初始化 `AGENTS.md` 与 `.agents/memory/` 长期记忆结构。
- 网站已上线：建仓 → Actions 构建 → Pages 部署 → 绑定域名 → HTTPS 全链路跑通（详见 `offerbox-建站全记录.md`）。
- 2026-12-02：读完建站文档，补全 AGENTS.md 速览与全部记忆文件；新增 `CLAUDE.md` 供 Claude Code 使用。

## 未完成 / 阻塞点
1. ~~文档入库~~：2026-12-02 经用户确认，规则、记忆与建站文档已提交并推送（`fe9c0b7`），部署成功、线上 200。gh 已在 Claude 终端面板登录（含 `workflow` scope）。注意：仓库是 public，记忆文件里不要写密钥或学员隐私。
2. **2026-12-02 页面已按 Offer盒子求职服务全面改版（未提交、未推送）**，剩余占位：
   - 微信二维码 `web/img/wechat-qr.svg` 仍是占位图（建议换成 480×480 PNG）
   - 邮箱 `hi@offerbox.com.de` 是否真实可收信未确认
   - 画廊仍是 7 件示例素材，分类名为 `poster-2026` 等英文占位
3. **根目录 10 张宣传图（.jpg）未跟踪**：其中含「稳录取 / 不录全退 / 假一赔三」等承诺和公司 Logo，若放进画廊会与网站文案合规决策冲突，需用户决定是否放、放哪些。
4. 可选：迁移 Cloudflare Pages / 素材外置对象存储 / 搜索与标签筛选 / 访问统计 / 个人素材子域名站（见文档第 14 节）。

## 「上新服务」板块第二版（2026-12-28，预览）
- 分支 StevenHEHEHEHEHE/platform-section-v2，仅本地提交，未推送、未合并、未部署。
- 第三版：两张卡片每 5 秒自动切换（web/app.js 的 initAutoplay，进度条动画即计时器）；情报站画面是 web/img/platform/{d,m}-*.webp 静态截图，情报站改版后需重截。
- 情报是写死在 web/index.html 的静态 demo；介绍视频地址填 web/app.js 的 INTRO_VIDEO_URL；选岗/填表/跟进三处示意界面待换真实截图（替换 .pf-ui 为 img）。

## 下次接手第一步
- 确认用户要做的具体页面需求；改代码前先 `git pull` 同步远端。
