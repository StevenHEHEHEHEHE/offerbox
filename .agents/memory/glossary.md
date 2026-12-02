# offerboxweb — 业务术语与缩写对照表

> 记录项目特有的领域名词、缩写与代码命名映射。最后更新：2026-12-02

| 术语 / 缩写 | 含义 | 代码中对应名称 / 备注 |
| :--- | :--- | :--- |
| 宣传单页 | 本仓库，apex 域名 `offerbox.com.de` 的对外宣传站 | 仓库 `StevenHEHEHEHEHE/offerbox` |
| 个人素材站 | 未来的子域名站点，单独仓库 | 暂定 `assets.offerbox.com.de` |
| 分类 / 场景 | 素材所属组，前端显示为筛选 chip | `collection`，默认取 `assets/` 第一层目录名 |
| sidecar | 素材旁的同名 `.json`，覆盖元数据 | `title` / `tags` / `desc` / `date` / `thumb` / `url` 等 |
| manifest | 构建生成的唯一数据源 | `data/manifest.json`，前端只读 `items[]` |
| 灯箱 | 点击卡片后的全屏预览层 | `.lb`；按 `type` 分派 image/video/pdf/model/link |
| 灰云 / 橙云 | Cloudflare DNS only / 反向代理 | 本站 apex、www 必须灰云 |
| Tunnel 记录 | BossHunter 学员站的 `*.offerbox.com.de` CNAME → `*.cfargotunnel.com` | 橙云，属于另一个项目，勿动 |
| 占位内容 | 标了 `<!-- TODO 替换 -->` 的待替换文案和素材 | 见 handoff.md |
