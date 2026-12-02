# offerboxweb — 跨会话进度与交接上下文

> 最后更新：2026-12-02

## 当前目标
- 在已上线的 offerbox.com.de 宣传单页基础上继续开发（具体需求待用户给出）。

## 已完成
- 初始化 `AGENTS.md` 与 `.agents/memory/` 长期记忆结构。
- 网站已上线：建仓 → Actions 构建 → Pages 部署 → 绑定域名 → HTTPS 全链路跑通（详见 `offerbox-建站全记录.md`）。
- 2026-12-02：读完建站文档，补全 AGENTS.md 速览与全部记忆文件；新增 `CLAUDE.md` 供 Claude Code 使用。

## 未完成 / 阻塞点
1. **本地文档是否入库未定**：仓库已 clone 到本目录（HEAD `65323da`），`npm ci --no-bin-links` + `npm run build` 验证通过（7 件素材、10 张缩略图）。`AGENTS.md`、`CLAUDE.md`、`.agents/`、建站文档仍是未跟踪文件；仓库是 public，其中含账号名和 DNS 细节，提交前需用户确认。本机 gh 未登录，push 前需要先 `gh auth login`。
2. **上线前占位内容未替换**（`web/index.html` 中标有 `<!-- TODO 替换 -->`）：
   - 首屏一句话介绍
   - 首屏三个数字 60+ / 400+ / 7天：**编造数据，对外展示有虚假宣传风险**，必须换成真实数据或删除
   - 联系方式（邮箱 `hi@offerbox.com.de` 是否真实可收信未确认）、营业时间
   - 微信二维码 `web/img/wechat-qr.svg` 是占位图（建议换成 480×480 PNG）
   - 7 件示例素材（删除时连同名 `.json` 一起删）
3. **站点定位待确认**：文档写的定位是「品牌物料一站式交付」，与 BossHunter 的「Offer盒子投递工具」不是同一业务，需要用户确认 offerbox.com.de 到底宣传哪个。
4. 可选：迁移 Cloudflare Pages / 素材外置对象存储 / 搜索与标签筛选 / 访问统计 / 个人素材子域名站（见文档第 14 节）。

## 下次接手第一步
- 确认用户要做的具体页面需求；改代码前先 `git pull` 同步远端。
