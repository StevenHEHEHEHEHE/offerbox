/* ------------------------------------------------------------------
   offerbox 前端
   数据源只有 data/manifest.json；无框架、无构建步骤。
------------------------------------------------------------------ */

const $ = (sel, root = document) => root.querySelector(sel);

const TYPE_ORDER = ['image', 'video', 'pdf', 'model', 'link'];
const MODEL_VIEWER_CDN =
  'https://cdn.jsdelivr.net/npm/@google/model-viewer@3/dist/model-viewer.min.js';

const state = { all: [], view: [], col: 'all', idx: -1 };

const el = {
  nav: $('#nav'),
  grid: $('#grid'),
  empty: $('#empty'),
  count: $('#count'),
  colChips: $('#colChips'),
  themeBtn: $('#themeBtn'),
  lb: $('#lb'),
  lbStage: $('#lbStage'),
  lbTitle: $('#lbTitle'),
  lbMeta: $('#lbMeta'),
  lbDesc: $('#lbDesc'),
  lbOpen: $('#lbOpen'),
  lbIndex: $('#lbIndex'),
  lbPrev: $('#lbPrev'),
  lbNext: $('#lbNext'),
  lbClose: $('#lbClose'),
};

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pad = (n) => String(n).padStart(2, '0');

const metaOf = (it) => {
  const bits = [
    it.collection,
    it.ext && it.ext !== 'url' ? it.ext.toUpperCase() : '',
    it.sizeText,
    it.width && it.height ? `${it.width}×${it.height}` : '',
    it.duration ? `${it.duration}s` : '',
  ];
  return bits.filter(Boolean).join('  ·  ');
};

/* ---------------- 主题 ---------------- */

const THEME_KEY = 'offerbox-theme';
const applyTheme = (t) => {
  document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0C0E1F' : '#EEF0F7');
};
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
el.themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  localStorage.setItem(THEME_KEY, next);
});

/* ---------------- 导航 ---------------- */

const onScroll = () => el.nav.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------------- 入场动画 ---------------- */

function initReveal() {
  const nodes = [...document.querySelectorAll('.reveal')];
  if (!('IntersectionObserver' in window)) return nodes.forEach((n) => n.classList.add('is-in'));

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const sibs = [...(e.target.parentElement?.children || [])].filter((c) => c.classList.contains('reveal'));
        const i = Math.max(0, sibs.indexOf(e.target));
        e.target.style.transitionDelay = `${Math.min(i, 6) * 70}ms`;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  nodes.forEach((n) => io.observe(n));
}

/* ---------------- 数据 ---------------- */

async function boot() {
  let manifest;
  try {
    manifest = await fetch('data/manifest.json', { cache: 'no-store' }).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  } catch (e) {
    el.count.textContent = '案例索引加载失败，请先运行 npm run build';
    console.error(e);
    return;
  }

  state.all = (manifest.items || []).map((it) => ({
    ...it,
    hay: [it.title, it.collection, it.desc, ...(it.tags || [])].join(' ').toLowerCase(),
  }));

  renderChips();
  applyFilter();
  initReveal();

  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (hash && !hash.startsWith('section-')) {
    const i = state.view.findIndex((it) => it.id === hash);
    if (i > -1) open(i, false);
  }
}

/* ---------------- 场景筛选 ---------------- */

function renderChips() {
  const colCount = {};
  for (const it of state.all) colCount[it.collection] = (colCount[it.collection] || 0) + 1;
  const cols = Object.entries(colCount).sort((a, b) => b[1] - a[1]);

  el.colChips.innerHTML = [{ key: 'all', label: '全部案例', n: state.all.length }]
    .concat(cols.map(([k, n]) => ({ key: k, label: k, n })))
    .map(
      (c) =>
        `<button class="chip" type="button" data-col="${esc(c.key)}" aria-pressed="${state.col === c.key}">${esc(
          c.label
        )}<span class="n">${c.n}</span></button>`
    )
    .join('');
}

function applyFilter() {
  state.view = state.all.filter((it) => state.col === 'all' || it.collection === state.col);
  renderGrid();
}

function renderGrid() {
  const frag = document.createDocumentFragment();
  state.view.forEach((it, i) => frag.appendChild(card(it, i)));
  el.grid.replaceChildren(frag);

  el.count.textContent = `${state.col === 'all' ? '全部' : state.col} — ${state.view.length} 条`;
  el.empty.hidden = state.view.length > 0;
  el.grid.hidden = state.view.length === 0;
  initReveal();
}

function shortType(it) {
  return { pdf: 'PDF', model: 'GLB', link: 'URL', video: 'MP4' }[it.type] || (it.ext || '').toUpperCase();
}

function hostOf(it) {
  try {
    return new URL(it.url || it.src).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function card(it, i) {
  const node = document.createElement('article');
  node.className = 'card';
  node.tabIndex = 0;
  node.dataset.i = String(i);
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', `查看 ${it.title}`);

  const thumb = it.thumb
    ? `<img src="${esc(it.thumb)}" alt="${esc(it.title)}" loading="lazy" decoding="async" />`
    : `<div class="thumb-fallback"><span class="ft">${esc(shortType(it))}</span><span class="fl">${esc(
        it.type === 'link' ? hostOf(it) : it.collection
      )}</span></div>`;

  node.innerHTML = `
    <div class="thumb">
      ${thumb}
      ${it.type !== 'image' ? `<span class="badge">${esc(it.typeLabel)}</span>` : ''}
      ${it.type === 'video' && it.thumb ? `<span class="play" aria-hidden="true">▶</span>` : ''}
    </div>
    <div class="cap">
      <h3>${esc(it.title)}</h3>
      <p class="meta">${esc(metaOf(it))}</p>
    </div>`;
  return node;
}

el.colChips.addEventListener('click', (e) => {
  const b = e.target.closest('[data-col]');
  if (!b) return;
  state.col = b.dataset.col;
  renderChips();
  applyFilter();
  el.colChips.querySelector(`[data-col="${CSS.escape(state.col)}"]`)?.focus();
});

$('#resetBtn').addEventListener('click', () => {
  state.col = 'all';
  renderChips();
  applyFilter();
});

/* ---------------- 网格交互 ---------------- */

el.grid.addEventListener('click', (e) => {
  const c = e.target.closest('.card');
  if (c) open(Number(c.dataset.i));
});

el.grid.addEventListener('keydown', (e) => {
  const c = e.target.closest('.card');
  if (!c) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    open(Number(c.dataset.i));
  }
});

/* ---------------- 灯箱 ---------------- */

let mvPromise = null;
function loadModelViewer() {
  if (customElements.get('model-viewer')) return Promise.resolve(true);
  if (mvPromise) return mvPromise;
  mvPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = MODEL_VIEWER_CDN;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
    setTimeout(() => resolve(!!customElements.get('model-viewer')), 6000);
  });
  return mvPromise;
}

function linkPanel(it, hint) {
  const box = document.createElement('div');
  box.className = 'mv-fallback';
  box.innerHTML = `<strong style="font-weight:500;color:var(--ink);font-size:15px">${esc(
    hostOf(it) || '外链'
  )}</strong><span style="word-break:break-all;max-width:46ch">${esc(it.url || it.src)}</span><span>${esc(hint)}</span>`;
  return box;
}

async function buildStage(it) {
  el.lbStage.replaceChildren();
  const frag = document.createDocumentFragment();

  if (it.type === 'image') {
    const img = new Image();
    img.src = it.full || it.src;
    img.alt = it.title;
    img.decoding = 'async';
    frag.appendChild(img);
  } else if (it.type === 'video') {
    const v = document.createElement('video');
    v.src = it.src;
    v.controls = true;
    v.autoplay = true;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'metadata';
    frag.appendChild(v);
  } else if (it.type === 'pdf') {
    const f = document.createElement('iframe');
    f.src = `${it.src}#view=FitH`;
    f.title = it.title;
    frag.appendChild(f);
  } else if (it.type === 'model') {
    const ok = await loadModelViewer();
    if (ok) {
      const mv = document.createElement('model-viewer');
      mv.setAttribute('src', it.src);
      mv.setAttribute('alt', it.title);
      mv.setAttribute('camera-controls', '');
      mv.setAttribute('auto-rotate', '');
      mv.setAttribute('shadow-intensity', '0.6');
      mv.setAttribute('environment-image', 'neutral');
      mv.setAttribute('touch-action', 'pan-y');
      frag.appendChild(mv);
    } else {
      frag.appendChild(linkPanel(it, '3D 预览组件未能加载（可能被网络拦截），可下载后本地查看'));
    }
  } else {
    frag.appendChild(linkPanel(it, '外部链接，点击下方按钮在新窗口打开'));
  }

  el.lbStage.appendChild(frag);
}

function open(i, push = true) {
  if (i < 0 || i >= state.view.length) return;
  state.idx = i;
  const it = state.view[i];

  buildStage(it);
  el.lbTitle.textContent = it.title;
  el.lbMeta.textContent = [metaOf(it), it.date].filter(Boolean).join('   ·   ');
  el.lbDesc.textContent = it.desc || '';
  el.lbDesc.hidden = !it.desc;
  el.lbOpen.href = it.url || it.src;
  el.lbOpen.textContent = it.type === 'link' ? '在新窗口打开 ↗' : '打开原文件 ↗';
  el.lbIndex.textContent = `${pad(i + 1)} / ${pad(state.view.length)}`;
  el.lbPrev.disabled = i === 0;
  el.lbNext.disabled = i === state.view.length - 1;

  el.lb.hidden = false;
  document.body.classList.add('is-locked');
  el.lbClose.focus({ preventScroll: true });

  if (push) history.pushState({ id: it.id }, '', `#${encodeURIComponent(it.id)}`);
}

function close(silent = false) {
  if (el.lb.hidden) return;
  el.lb.hidden = true;
  document.body.classList.remove('is-locked');
  const back = state.idx;
  state.idx = -1;
  el.lbStage.replaceChildren();
  if (!silent) history.replaceState(null, '', location.pathname + location.search);
  if (back > -1) el.grid.querySelector(`.card[data-i="${back}"]`)?.focus({ preventScroll: true });
}

el.lbClose.addEventListener('click', () => close());
el.lbPrev.addEventListener('click', () => open(state.idx - 1, false));
el.lbNext.addEventListener('click', () => open(state.idx + 1, false));
el.lb.addEventListener('click', (e) => {
  if (e.target === el.lb || e.target.classList.contains('lb-inner') || e.target.classList.contains('lb-stage')) close();
});

document.addEventListener('keydown', (e) => {
  if (el.lb.hidden) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft') open(state.idx - 1, false);
  if (e.key === 'ArrowRight') open(state.idx + 1, false);
});

window.addEventListener('popstate', () => {
  const id = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!id || id.startsWith('section-')) return close(true);
  const i = state.view.findIndex((it) => it.id === id);
  if (i > -1) open(i, false);
  else close(true);
});

/* ---------------- 首屏宣传视频控制 ---------------- */

function initHeroVideo() {
  const video = $('#heroVideo');
  const playBtn = $('#heroPlayBtn');
  const muteBtn = $('#heroMuteBtn');
  const muteText = $('#heroMuteText');
  if (!video || !playBtn || !muteBtn) return;

  const syncPlay = () => {
    const paused = video.paused;
    playBtn.setAttribute('aria-label', paused ? '播放视频' : '暂停视频');
    playBtn.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';
  };

  const syncMute = () => {
    const on = !video.muted;
    muteBtn.setAttribute('aria-pressed', String(on));
    muteBtn.setAttribute('aria-label', on ? '关闭声音' : '开启原声');
    muteBtn.querySelector('svg').innerHTML = on
      ? '<path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
    if (muteText) muteText.textContent = on ? '静音' : '开启声音';
  };

  playBtn.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });

  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.paused) video.play().catch(() => {});
    syncMute();
  });

  video.addEventListener('play', syncPlay);
  video.addEventListener('pause', syncPlay);
  syncPlay();
  syncMute();
}

/* ---------------- 上新服务 ---------------- */

/** 介绍视频地址：填上后「即将上线」占位会变成可点击的链接 */
const INTRO_VIDEO_URL = '';

function initPlatform() {
  const slot = $('#pfVideo');
  if (slot && INTRO_VIDEO_URL) {
    const a = Object.assign(document.createElement('a'), {
      className: slot.className,
      href: INTRO_VIDEO_URL,
      target: '_blank',
      rel: 'noopener',
      textContent: '看 95 秒介绍',
    });
    slot.replaceWith(a);
  }

  document.querySelectorAll('#platform [role="tablist"]').forEach(initTabs);
  document.querySelectorAll('#platform [data-autoplay]').forEach(initAutoplay);
}

/** 标签切换；每次选中派发 pf:select，自动切换据此重新计时 */
function initTabs(list) {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  list.pfSelect = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-on', on);
    });
    // 横滑时只滚标签栏本身，不用 scrollIntoView（它会带动页面）
    if (list.scrollWidth > list.clientWidth) {
      const a = tab.getBoundingClientRect();
      const b = list.getBoundingClientRect();
      list.scrollBy({ left: a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
    }
    list.dispatchEvent(new CustomEvent('pf:select', { bubbles: true }));
  };
  list.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) list.pfSelect(tab);
  });
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(e.target);
    if (i < 0) return;
    const n = tabs.length;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const tab = tabs[(to + n) % n];
    list.pfSelect(tab);
    tab.focus({ preventScroll: true });
  });
}

/** 自动切换：5 秒的进度条动画就是计时器，暂停 = 暂停动画 */
function initAutoplay(card) {
  const main = card.querySelector('.pf-tabs');
  const tabs = [...main.querySelectorAll('[role="tab"]')];
  const button = card.querySelector('.pf-pause');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const why = { user: false, hover: false, keyboard: false, offscreen: true, hold: false };
  let holdTimer;

  const update = () => card.classList.toggle('pf-paused', document.hidden || Object.values(why).some(Boolean));
  const restart = () => {
    const bar = main.querySelector('[aria-selected="true"] .pf-bar');
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
  };
  const release = () => {
    clearTimeout(holdTimer);
    why.hold = false;
    update();
  };
  // 停 10 秒再走完整 5 秒，合计至少 15 秒
  const hold = () => {
    release();
    why.hold = true;
    holdTimer = setTimeout(release, 10000);
    restart();
    update();
  };

  card.addEventListener('animationend', (e) => {
    if (e.animationName !== 'pf-progress') return;
    main.pfSelect(tabs[(tabs.indexOf(e.target.parentElement) + 1) % tabs.length]);
  });
  card.addEventListener('pf:select', (e) => {
    if (e.target === main) restart();
    else hold(); // 情报里的行业标签
  });
  card.addEventListener('click', (e) => {
    if (e.target.closest('.pf-pause')) {
      why.user = !why.user;
      button.setAttribute('aria-pressed', String(why.user));
      button.setAttribute('aria-label', why.user ? '继续自动切换' : '暂停自动切换');
      release();
    } else if (e.pointerType === 'touch') hold();
    else if (e.target.closest('[role="tab"]')?.parentElement.closest('.pf-tabs') === main) release();
  });
  card.addEventListener('pointerenter', (e) => {
    why.hover = e.pointerType === 'mouse';
    update();
  });
  card.addEventListener('pointerleave', () => {
    why.hover = false;
    update();
  });
  card.addEventListener('pointerdown', () => {
    why.keyboard = false;
    update();
  });
  card.addEventListener('focusin', (e) => {
    why.keyboard = e.target.matches(':focus-visible');
    update();
  });
  card.addEventListener('keydown', () => {
    why.keyboard = true;
    update();
  });
  card.addEventListener('focusout', (e) => {
    if (card.contains(e.relatedTarget)) return;
    why.keyboard = false;
    update();
  });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(
    ([entry]) => {
      why.offscreen = !entry.isIntersecting;
      update();
    },
    { rootMargin: '-25% 0px' }
  ).observe(card);

  const enable = () => {
    card.classList.toggle('pf-auto', !reduce.matches);
    button.hidden = reduce.matches;
  };
  reduce.addEventListener('change', enable);
  update();
  enable();
}

initPlatform();
initHeroVideo();
boot();
