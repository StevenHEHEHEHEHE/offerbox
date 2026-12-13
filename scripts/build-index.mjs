#!/usr/bin/env node
/**
 * offerbox 构建脚本
 * ------------------------------------------------------------------
 * 扫描 assets/ 下的素材，生成缩略图与 data/manifest.json，并把可发布的
 * 静态文件装配到 dist/。
 *
 * 约定：
 *   assets/<分类>/<任意层级>/<文件名>      素材本体，第一层目录即「分类」
 *   assets/<分类>/xxx.json                 可选 sidecar，覆盖标题/标签/描述等
 *   assets/links.json                      外链收藏，数组形式，无需素材文件
 *
 * 支持类型：图片 / 视频 / PDF / 3D 模型 / 外链
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// 输出目录默认 dist（CI 部署用），可用 --out <dir> 覆盖以便本地试验
const outIdx = process.argv.indexOf('--out');
const OUT =
  outIdx > -1 ? path.resolve(ROOT, process.argv[outIdx + 1]) : path.join(ROOT, 'dist');
const P = {
  assets: path.join(ROOT, 'assets'),
  web: path.join(ROOT, 'web'),
  dist: OUT,
};
const THUMB_DIR = path.join(P.dist, 'assets', 'thumbs');
const SITE_TITLE = 'offerbox';
const SITE_DOMAIN = 'offerbox.com.de';

const TYPE_RULES = [
  { type: 'image', label: '图片', ext: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg', '.bmp'] },
  { type: 'video', label: '视频', ext: ['.mp4', '.webm', '.mov', '.m4v'] },
  { type: 'pdf', label: '文档', ext: ['.pdf'] },
  { type: 'model', label: '3D', ext: ['.glb', '.gltf'] },
];

const typeOf = (file) => {
  const ext = path.extname(file).toLowerCase();
  for (const r of TYPE_RULES) if (r.ext.includes(ext)) return { type: r.type, label: r.label, ext };
  return null;
};

const slugify = (rel) =>
  rel
    .replace(/\.[^.]+$/, '')
    .split(/[/\\]+/)
    .filter(Boolean)
    .map((s) =>
      s
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\u4e00-\u9fa5.-]+/g, '')
        .toLowerCase()
    )
    .join('-') || 'item';

const humanSize = (bytes) => {
  if (!bytes) return '';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n >= 10 || i === 0 ? Math.round(n) : n.toFixed(1)} ${u[i]}`;
};

async function walk(dir, base = '', includeHidden = false) {
  const out = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (!includeHidden && e.name.startsWith('.')) continue;
    const abs = path.join(dir, e.name);
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(abs, rel, includeHidden)));
    else out.push({ abs, rel });
  }
  return out;
}

/** 可选依赖：sharp 缺失时降级为不生成缩略图（页面仍可用） */
let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('! 未安装 sharp，将跳过图片/视频缩略图生成（npm i -D sharp）');
}

let hasFfmpeg = false;
try {
  await run('ffmpeg', ['-version']);
  hasFfmpeg = true;
} catch {
  console.warn('! 未检测到 ffmpeg，视频将无法抽取首帧封面');
}

let hasPdftoppm = false;
try {
  await run('pdftoppm', ['-v']);
  hasPdftoppm = true;
} catch {
  /* 可选 */
}

async function imageInfo(abs) {
  if (!sharp) return {};
  try {
    const m = await sharp(abs).metadata();
    return { width: m.width, height: m.height };
  } catch {
    return {};
  }
}

async function makeThumbs(abs, slug) {
  if (!sharp) return {};
  const card = path.join(THUMB_DIR, `${slug}-card.webp`);
  const full = path.join(THUMB_DIR, `${slug}-full.webp`);
  try {
    const ext = path.extname(abs).toLowerCase();
    const isVector = ext === '.svg';
    // 矢量图按高密度栅格化，避免缩略图发虚
    const base = () => (isVector ? sharp(abs, { density: 220 }) : sharp(abs));
    await base()
      .resize({ width: 760, withoutEnlargement: !isVector })
      .webp({ quality: 82 })
      .toFile(card);
    await base()
      .resize({ width: 1800, withoutEnlargement: !isVector })
      .webp({ quality: 88 })
      .toFile(full);
    return { card: `${slug}-card.webp`, full: `${slug}-full.webp` };
  } catch (e) {
    console.warn(`  · 缩略图失败 ${path.basename(abs)}: ${e.message}`);
    return {};
  }
}

async function makeVideoPoster(abs, slug) {
  if (!hasFfmpeg || !sharp) return {};
  const tmp = path.join(THUMB_DIR, `${slug}-frame.jpg`);
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', abs, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', tmp]);
  } catch {
    try {
      // 视频不足 1 秒时从头取帧
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', abs, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', tmp]);
    } catch {
      return {};
    }
  }
  const t = await makeThumbs(tmp, slug);
  await fs.unlink(tmp).catch(() => {});
  return t;
}

async function probeDuration(abs) {
  if (!hasFfmpeg) return null;
  try {
    const { stdout } = await run('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', abs,
    ]);
    const d = parseFloat(stdout.trim());
    return Number.isFinite(d) ? Math.round(d) : null;
  } catch {
    return null;
  }
}

async function makePdfPoster(abs, slug) {
  if (!hasPdftoppm || !sharp) return {};
  const prefix = path.join(THUMB_DIR, `${slug}-pg`);
  try {
    await run('pdftoppm', ['-png', '-r', '110', '-f', '1', '-l', '1', abs, prefix]);
    const f = (await fs.readdir(THUMB_DIR)).find((n) => n.startsWith(`${slug}-pg`) && n.endsWith('.png'));
    if (!f) return {};
    const png = path.join(THUMB_DIR, f);
    const t = await makeThumbs(png, slug);
    await fs.unlink(png).catch(() => {});
    return t;
  } catch {
    return {};
  }
}

async function readSidecar(abs) {
  const side = abs.replace(/\.[^.]+$/, '.json');
  try {
    return JSON.parse(await fs.readFile(side, 'utf8'));
  } catch {
    return {};
  }
}

function classifyDir(relDir) {
  return relDir ? relDir.split('/')[0] : '未分类';
}

async function buildItem({ abs, rel }) {
  const hit = typeOf(rel);
  if (!hit) return null;
  const side = await readSidecar(abs);
  const stat = await fs.stat(abs);
  const slug = slugify(rel);
  const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
  const collection = side.collection || classifyDir(dir);

  let thumbs = {};
  let extra = {};

  if (hit.type === 'image') {
    extra = await imageInfo(abs);
    thumbs = await makeThumbs(abs, slug);
  } else if (hit.type === 'video') {
    thumbs = await makeVideoPoster(abs, slug);
    const d = await probeDuration(abs);
    if (d) extra.duration = d;
  } else if (hit.type === 'pdf') {
    thumbs = await makePdfPoster(abs, slug);
  } else if (hit.type === 'model') {
    // glb/gltf 无法直接栅格化，缩略图由 sidecar 的 thumb 字段提供，否则走排版占位
    if (side.thumb) thumbs = { card: side.thumb, full: side.thumb };
  }

  const baseName = path.basename(rel).replace(/\.[^.]+$/, '');
  const title = side.title || baseName.replace(/[-_]+/g, ' ');

  return {
    id: side.id || slug,
    type: hit.type,
    typeLabel: hit.label,
    title,
    collection,
    tags: Array.isArray(side.tags) ? side.tags : [...new Set([collection, hit.type])],
    desc: side.desc || '',
    date: side.date || stat.mtime.toISOString().slice(0, 10),
    src: `assets/${rel}`,
    thumb: thumbs.card ? `assets/thumbs/${thumbs.card}` : side.thumb || (hit.type === 'image' ? `assets/${rel}` : null),
    full: thumbs.full ? `assets/thumbs/${thumbs.full}` : side.thumb || `assets/${rel}`,
    ext: hit.ext.replace('.', ''),
    size: stat.size,
    sizeText: humanSize(stat.size),
    width: extra.width || side.width || null,
    height: extra.height || side.height || null,
    duration: extra.duration || null,
    url: side.url || null,
  };
}

async function buildLinks() {
  let raw;
  try {
    raw = JSON.parse(await fs.readFile(path.join(P.assets, 'links.json'), 'utf8'));
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw.map((l, i) => ({
    id: l.id || `link-${i + 1}`,
    type: 'link',
    typeLabel: '外链',
    title: l.title || l.url,
    collection: l.collection || '外链收藏',
    tags: Array.isArray(l.tags) ? l.tags : ['link'],
    desc: l.desc || '',
    date: l.date || new Date().toISOString().slice(0, 10),
    src: l.url,
    thumb: l.cover || null,
    full: l.cover || null,
    ext: 'url',
    size: 0,
    sizeText: '',
    width: null,
    height: null,
    duration: null,
    url: l.url,
  }));
}

async function copyDir(from, to, filter) {
  await fs.cp(from, to, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(from, src).split(path.sep).join('/');
      if (rel.startsWith('thumbs')) return false;
      return filter(rel, src);
    },
  });
}

/** 清理 dist：整体删除失败时退化为逐文件清理（部分环境会拦截递归删除） */
async function cleanDist() {
  try {
    await fs.rm(P.dist, { recursive: true, force: true });
    return;
  } catch {
    /* 走兜底 */
  }
  await fs.mkdir(P.dist, { recursive: true });
  const entries = await walk(P.dist, "", true);
  for (const f of entries.reverse()) {
    await fs.unlink(f.abs).catch(() => {});
  }
}

async function main() {
  const t0 = Date.now();
  await cleanDist();
  await fs.mkdir(THUMB_DIR, { recursive: true });

  const files = await walk(P.assets);
  const items = [];

  for (const f of files) {
    if (f.rel === 'links.json') continue;
    if (f.rel.toLowerCase().endsWith('.json')) continue; // sidecar 不是素材
    const item = await buildItem(f);
    if (item) {
      items.push(item);
      process.stdout.write(`  + ${item.typeLabel} ${item.title}\n`);
    }
  }

  const links = await buildLinks();
  for (const l of links) process.stdout.write(`  + 外链 ${l.title}\n`);
  items.push(...links);

  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));

  const byType = {};
  const collections = {};
  for (const it of items) {
    byType[it.type] = (byType[it.type] || 0) + 1;
    collections[it.collection] = (collections[it.collection] || 0) + 1;
  }

  const manifest = {
    site: { title: SITE_TITLE, domain: SITE_DOMAIN },
    generatedAt: new Date().toISOString(),
    stats: { total: items.length, byType, collections },
    typeLabels: Object.fromEntries(TYPE_RULES.map((r) => [r.type, r.label]).concat([['link', '外链']])),
    items,
  };

  // 装配 dist
  await copyDir(P.web, P.dist, () => true);
  await fs.cp(P.assets, path.join(P.dist, 'assets'), {
    recursive: true,
    filter: (src) => !path.relative(P.assets, src).split(path.sep).join('/').startsWith('thumbs'),
  });
  await fs.mkdir(path.join(P.dist, 'data'), { recursive: true });
  await fs.writeFile(path.join(P.dist, 'data', 'manifest.json'), JSON.stringify(manifest, null, 2));
  await fs.writeFile(path.join(P.dist, 'CNAME'), `${SITE_DOMAIN}\n`);
  // 关闭 Jekyll，避免分支部署时忽略带下划线的文件
  await fs.writeFile(path.join(P.dist, '.nojekyll'), '');

  console.log(
    `\n✓ 构建完成：${items.length} 件素材（${Object.entries(byType).map(([k, v]) => `${manifest.typeLabels[k]} ${v}`).join(' / ')}）→ ${path.relative(ROOT, P.dist)}/  用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`
  );
}

main().catch((e) => {
  console.error('构建失败：', e);
  process.exit(1);
});
