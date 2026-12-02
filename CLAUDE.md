# CLAUDE.md — Claude Code 项目入口

> 唯一规则源是 `AGENTS.md`（与 Antigravity 等其他 Agent 共用）。本文件只做导入和 Claude Code 适配，改规则请改 `AGENTS.md`。

@AGENTS.md

---

## Claude Code 适配说明

- **长期记忆**只写 `.agents/memory/`，按 AGENTS.md 中的索引按需读取；不要写进 Claude Code 自带的 auto-memory 目录（在 C 盘，违反铁律 2）。更新记忆时同时改文件头的「最后更新」日期。
- **建站细节**以 `offerbox-建站全记录.md` 为准，记忆文件只是摘要；两者冲突时以实际代码和线上状态为准，并修正对应文档。
- **对外操作需先确认**：`git push`（会直接触发线上部署）、修改 GitHub Pages 设置、改 Cloudflare DNS，都要先征得用户同意。
- **关联项目**：BossHunter（`E:/workbuddy文件/2026-11-09-19-28-50/BossHunter`）通过同一 zone 下的 `*.offerbox.com.de` Tunnel 记录提供学员站，两个项目互不修改对方的 DNS 记录。
