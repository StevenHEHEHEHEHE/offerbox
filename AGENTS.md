# offerboxweb — Agent 工作指南

## 五条铁律

1. **不确定目标就直接问，严禁乱改**：需求、范围或边界不明确时先澄清，禁止猜测性改动。
2. **文件与 Skill 统一归档，禁塞系统盘**：项目归档于 `D:\Dev\Projects\`，通用 Skill/插件归档于 `D:\Dev\AgentKit\`，禁止把项目文件或临时产物塞进 C 盘。
3. **先去 GitHub 找成熟方案微调，别硬写**：遇到通用功能、工具链或成熟模式，优先调研现成开源方案并微调集成，避免重复造轮子。
4. **最小最直接代码解决，不加多余配置**：用最少、最直接的代码解决问题，拒绝过度抽象与无关配置。
5. **关闭迎合模式：先查漏洞、直接指出风险**：不要顺着说好话，先审查潜在缺陷、边界条件与架构风险，直白指出问题。

## 项目长期记忆索引（`.agents/memory/`）

> **原则**：禁止把长文档塞进本文件。以下记忆文档按需读取，只在相关场景下按需加载。

| 遇到什么场景 | 去读哪个文件 | 何时更新沉淀 |
| :--- | :--- | :--- |
| 理解模块划分、数据流、核心入口 | [.agents/memory/architecture.md](.agents/memory/architecture.md) | 架构调整、新增核心模块或关键入口变更后 |
| 评估技术选型、质疑为什么这样设计 | [.agents/memory/decisions.md](.agents/memory/decisions.md) | 做出重要技术选型或架构拍板后（防止下次改回去） |
| 遇到环境报错、奇怪 Bug、部署踩坑 | [.agents/memory/pitfalls.md](.agents/memory/pitfalls.md) | 解决非显而易见的坑点或环境问题后立即记录 |
| 碰到项目缩写、领域/业务专有名词 | [.agents/memory/glossary.md](.agents/memory/glossary.md) | 引入新的业务概念、缩写或状态定义时 |
| 跨会话接手长任务、确认未完成项 | [.agents/memory/handoff.md](.agents/memory/handoff.md) | 阶段性暂停或长任务结束前更新当前进度与下一步 |

## 项目速览

- **是什么**：offerbox.com.de 对外宣传单页（apex 域名），宣传 Offer盒子求职服务（2026-12-02 改版，原「品牌物料」定位作废）。完整交接文档：[offerbox-建站全记录.md](offerbox-建站全记录.md)，改动前先读相关章节。
- **仓库**：https://github.com/StevenHEHEHEHEHE/offerbox （public，分支 `main`，push 即由 GitHub Actions 部署到 Pages）。本目录即仓库工作区（2026-12-02 已 clone）；规则、记忆与建站文档已入库，仓库公开，**不要写入密钥或学员隐私**。
- **技术栈**：纯静态 HTML + CSS + 原生 JS（ES Module），零框架零打包；构建脚本 Node ≥ 22 + sharp，可选 ffmpeg / pdftoppm。
- **启动 / 测试命令**：`npm ci --no-bin-links`（本机 D 盘不支持符号链接，见 pitfalls）→ `npm run dev`（构建并起服务 http://localhost:4173）；`npm run build`（产物 `dist/`，不提交）。上线检查见建站文档第 13 节。

## 硬约束（改动前必看）

- 同一 Cloudflare zone 里有十几条 `*.offerbox.com.de` 的 Tunnel 记录（橙云，BossHunter 学员站在用），**改 DNS 时绝不能误删或改动**。apex 与 `www` 必须保持灰云（DNS only）。
- 不要引入框架/打包链，不要用 Git LFS 存素材，不要恢复 `docs/` + 分支部署（已废弃）。
- 个人素材站将来走**子域名 + 独立仓库**，不要塞进本仓库。
