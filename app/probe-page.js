// 在 ChatGPT 页面里跑。只看结构：标签、标志、大小、颜色。不读任何文字。
(() => {
  const okv = v => (/^[A-Za-z_-]{0,28}$/.test(v) ? v : v === '' ? '' : '*'); // 带数字的多半是编号，一律打码
  const vis = e => {
    const b = e.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const R = e => {
    const b = e.getBoundingClientRect();
    return [b.x, b.y, b.width, b.height].map(Math.round);
  };
  const DEAD = '[data-app-shell-active-page="false"] *,[inert] *,[hidden] *';
  const label = b => {
    const l = b.getAttribute('aria-label') || '';
    return l.length < 24 && !/[.\d/]/.test(l) ? l : l ? '*' : '';
  };
  const roots = () =>
    [...document.querySelectorAll('[data-codex-composer-root]')].filter(e => !e.matches(DEAD) && vis(e));
  globalThis.__probe = {
    // 谁盖住了房间：面积大、又不透明的，连同 ::before ::after 一起查
    cover() {
      const out = [],
        A = innerWidth * innerHeight;
      for (const e of document.querySelectorAll('body *')) {
        if (e.closest('#xm-root')) continue;
        const b = e.getBoundingClientRect();
        if (b.width * b.height < A * 0.03) continue;
        for (const ps of [null, '::before', '::after']) {
          const s = getComputedStyle(e, ps);
          if (ps && (s.content === 'none' || s.content === 'normal')) continue;
          const a = s.backgroundColor,
            op = !/, 0\)$|\/ 0\)$|transparent/.test(a);
          if (op || s.backgroundImage !== 'none' || s.backdropFilter !== 'none') {
            const at = {};
            for (const k of e.attributes) if (k.name.startsWith('data-')) at[k.name] = okv(k.value);
            out.push({
              t: e.tagName.toLowerCase() + (ps || ''),
              b: R(e),
              bg: a,
              im: s.backgroundImage.slice(0, 80),
              bf: s.backdropFilter,
              op: s.opacity,
              p: s.position,
              z: s.zIndex,
              at,
              c: String(e.className).slice(0, 160),
            });
          }
        }
      }
      return out;
    },
    // 看某一块的细部结构。同样不读文字
    sub(q) {
      if (q === 'cover') return this.cover();
      return [...document.querySelectorAll(q)]
        .filter(vis)
        .slice(0, 4)
        .map(r => {
          const out = [],
            walk = (e, d) => {
              if (out.length > 260 || d > 22) return;
              if (vis(e)) {
                const s = getComputedStyle(e),
                  at = {};
                for (const a of e.attributes)
                  if (/^(data-|role|aria-(current|pressed|checked|selected|expanded|value)|type)/.test(a.name))
                    at[a.name] = /^aria-value(now|max|min)$/.test(a.name) ? a.value.slice(0, 6) : okv(a.value);
                out.push({
                  d,
                  t: e.tagName.toLowerCase(),
                  b: R(e),
                  at,
                  c: String(e.className.baseVal ?? e.className).slice(0, 150),
                  bg: s.backgroundColor,
                  fg: s.color,
                  p: s.position,
                  z: s.zIndex,
                  o: s.overflowY,
                  r: s.borderRadius,
                  pad: s.padding,
                  txt: [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) ? 1 : 0,
                });
              }
              if (e.tagName !== 'svg') for (const k of e.children) walk(k, d + 1);
            };
          walk(r, 0);
          return out;
        });
    },
    tree() {
      const out = [],
        walk = (e, d) => {
          if (out.length > 700 || d > 26) return;
          const b = R(e),
            big = b[2] * b[3] > 30000 && b[2] > 60,
            mark = [...e.attributes].some(a =>
              /^data-(app-shell|codex|sidebar|composer|thread|chatgpt|turn|above|content)/.test(a.name),
            );
          if (big || (mark && vis(e))) {
            const s = getComputedStyle(e),
              at = {};
            for (const a of e.attributes)
              if (a.name.startsWith('data-') || a.name === 'role') at[a.name] = okv(a.value);
            out.push({
              d,
              t: e.tagName.toLowerCase(),
              b,
              at,
              c: String(e.className.baseVal ?? e.className).slice(0, 140),
              bg: s.backgroundColor,
              im: s.backgroundImage === 'none' ? 0 : 1,
              p: s.position,
              z: s.zIndex,
              o: s.overflowY,
              bf: s.backdropFilter === 'none' ? 0 : 1,
            });
          }
          if (e.tagName !== 'svg') for (const k of e.children) walk(k, d + 1);
        };
      walk(document.body, 0);
      return out;
    },
    info() {
      const h = {};
      for (const a of document.documentElement.attributes) h[a.name] = okv(a.value);
      return { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, html: h };
    },
    state() {
      const n = q => [...document.querySelectorAll(q)].filter(e => !e.matches(DEAD) && vis(e)).length,
        r = roots();
      return {
        page: r.some(
          e => e.matches('[data-composer-placement=home]') || e.querySelector('[data-composer-placement=home]'),
        )
          ? 'home'
          : r.length
            ? 'chat'
            : 'other',
        composers: r.length,
        buttons: r
          .flatMap(e =>
            [...e.querySelectorAll('button')]
              .filter(vis)
              .map(b => [label(b), okv(b.dataset.testid || ''), b.type, b.disabled ? 'off' : 'on'].join('|')),
          )
          .slice(0, 24),
        streaming: n('[data-content-streaming=true]') + n('[data-w-streaming]'),
        finishing: n('[data-turn-finishing]'),
        busy: n('main [aria-busy=true]'),
        approval: n('[data-codex-approval-surface]'),
        request: n('[data-codex-composer-request-navigation]'),
        turns: n('[data-turn-key],[data-chatgpt-conversation-turn]'),
        sideCollapsed: !n('[data-sidebar-navigation-root]'),
        focus: document.hasFocus(),
        hidden: document.hidden,
      };
    },
  };
  return true;
})();
