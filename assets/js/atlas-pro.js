// Atlas Pro: friendlier 3D controls for atlas.html.
// It builds on the page's own script (parts, select, load, camera...) and adds:
// pinch / wheel zoom, inertia, auto-rotate, reset, fullscreen, screenshot,
// part search, hide / isolate, a selection card, a study quiz,
// a loading overlay with retry, a first-visit hint and a remembered organ.

(() => {
  const $ = (id) => document.getElementById(id);
  const frame = document.querySelector('.atlas-view-frame');
  if (!frame || typeof canvas === 'undefined') return;

  const style = document.createElement('style');
  style.textContent = `
    .atlas-view-frame { position: relative; }
    .atlas-tools { position: absolute; left: 10px; top: 10px; z-index: 5; display: grid; gap: 8px; }
    .atlas-tools button, .atlas-card button, .atlas-over button {
      min-height: 44px; min-width: 44px; padding: 0 14px; border: 1px solid rgba(255,255,255,.16);
      border-radius: 999px; background: rgba(8,20,22,.6); color: #eafffb; font: inherit; cursor: pointer;
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      transition: transform .25s, background .25s;
    }
    .atlas-tools button { display: grid; place-items: center; padding: 0; border-radius: 50%; width: 44px; }
    .atlas-tools button.on, .atlas-card button.on { background: #2dd4bf; color: #06151b; }
    .atlas-tools button:active, .atlas-card button:active { transform: scale(.92); }
    .atlas-tools svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .atlas-over {
      position: absolute; inset: 0; z-index: 6; display: grid; place-content: center; justify-items: center; gap: 12px;
      text-align: center; padding: 20px; background: rgba(5,14,16,.72); color: #eafffb;
      -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
    }
    .atlas-over[hidden], .atlas-card[hidden], .atlas-quiz[hidden] { display: none !important; }
    .atlas-spin { width: 44px; height: 44px; border-radius: 50%; border: 3px solid rgba(255,255,255,.18); border-top-color: #2dd4bf; animation: atlasSpin .9s linear infinite; }
    @keyframes atlasSpin { to { transform: rotate(360deg); } }
    .atlas-quiz { position: absolute; right: 10px; left: 64px; bottom: 10px; z-index: 5; padding: 10px 14px; border-radius: 18px;
      background: rgba(8,20,22,.78); color: #eafffb; border: 1px solid rgba(45,212,191,.5); display: flex; gap: 10px; align-items: center; justify-content: space-between; }
    .atlas-quiz.good { border-color: #4ade80; } .atlas-quiz.bad { border-color: #f87171; }
    .atlas-card { margin-top: 10px; padding: 12px; border-radius: 18px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.14); }
    .atlas-card small { display: block; opacity: .65; }
    .atlas-card .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .atlas-search { width: 100%; min-height: 46px; margin: 8px 0; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.06); color: inherit; font: inherit; }
    .atlas-parts-list button.is-hidden { opacity: .4; text-decoration: line-through; }
  `;
  document.head.append(style);

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const mk = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html) el.innerHTML = html; return el; };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ---------- Toolbar ---------- */
  const tools = mk('div', 'atlas-tools');
  const tool = (label, svg, action) => {
    const b = mk('button', '', icon(svg));
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.onclick = () => action(b);
    tools.append(b);
    return b;
  };

  const zoomSlider = $('zoom');
  const setZoom = (value) => {
    zoomSlider.value = clamp(value, Number(zoomSlider.min), Number(zoomSlider.max));
    zoomSlider.dispatchEvent(new Event('input'));
  };

  let auto = false;
  const velocity = { x: 0, y: 0 };
  let hint;

  tool('بازنشانی دید', '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>', () => {
    pivot.rotation.set(0, 0, 0);
    velocity.x = velocity.y = 0;
    setZoom(7);
  });
  tool('چرخش خودکار', '<path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/>', (b) => { auto = !auto; b.classList.toggle('on', auto); });
  tool('تمام‌صفحه', '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else frame.requestFullscreen?.();
  });
  tool('ذخیرهٔ تصویر', '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', () => {
    renderer.render(scene, camera); // draw, then read in the same moment
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'bioatlas.png';
    link.click();
  });
  const quizButton = tool('حالت آزمون', '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2.2M12 17.5h.01"/>', () => (quiz ? stopQuiz() : startQuiz()));
  frame.append(tools);

  /* ---------- Pointer: rotate, pinch, tap, double-tap ---------- */
  const pointers = new Map();
  let pinch = 0;
  let moved = 0;
  let lastTap = 0;
  const gap = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

  canvas.style.touchAction = 'none';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'مدل سه‌بعدی؛ با کلیدهای جهت‌نما بچرخانید و با بهلاوه و منها بزرگ‌نمایی کنید');

  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) moved = 0;
    if (pointers.size === 2) pinch = gap();
    velocity.x = velocity.y = 0;
    hint?.remove();
  };

  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size >= 2) {
      const d = gap();
      setZoom(Number(zoomSlider.value) + (d - pinch) * 0.03);
      pinch = d;
    } else {
      pivot.rotation.y += dx * 0.01;
      pivot.rotation.x = clamp(pivot.rotation.x + dy * 0.01, -1.5, 1.5);
      velocity.x = dx * 0.01;
      velocity.y = dy * 0.01;
    }
  };

  canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size || moved > 8) return;
    if (performance.now() - lastTap < 300) { pivot.rotation.set(0, 0, 0); lastTap = 0; return; }
    lastTap = performance.now();
    pick(e);
  };

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(Number(zoomSlider.value) - e.deltaY * 0.005);
  }, { passive: false });

  canvas.addEventListener('keydown', (e) => {
    const step = 0.12;
    const keys = { ArrowLeft: () => (pivot.rotation.y -= step), ArrowRight: () => (pivot.rotation.y += step), ArrowUp: () => (pivot.rotation.x -= step), ArrowDown: () => (pivot.rotation.x += step), '+': () => setZoom(Number(zoomSlider.value) + 0.5), '-': () => setZoom(Number(zoomSlider.value) - 0.5) };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  });

  function pick(e) {
    const box = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(point, camera);
    const solid = parts.filter((p) => p.mesh.visible && p.mesh.material.opacity === 1);
    const hit = ray.intersectObjects(solid.map((p) => p.mesh)).find((h) => !$('cut').checked || h.point.z <= 0);
    if (hit) select(solid.find((p) => p.mesh === hit.object));
  }

  // Smooth stop after a flick, and the optional slow spin
  (function motion() {
    if (!pointers.size) {
      pivot.rotation.y += velocity.x + (auto ? 0.004 : 0);
      pivot.rotation.x = clamp(pivot.rotation.x + velocity.y, -1.5, 1.5);
      velocity.x *= 0.93;
      velocity.y *= 0.93;
    }
    requestAnimationFrame(motion);
  })();

  // The page only noticed width changes; this also follows height (fullscreen, rotation)
  new ResizeObserver(() => {
    width = view.clientWidth;
    renderer.setSize(view.clientWidth, view.clientHeight);
    camera.aspect = view.clientWidth / Math.max(view.clientHeight, 1);
    camera.updateProjectionMatrix();
  }).observe(view);

  /* ---------- Loading overlay with retry ---------- */
  const over = mk('div', 'atlas-over', '<div class="atlas-spin"></div><b>در حال دریافت مدل…</b><small>مدل‌های اندام بزرگ‌اند؛ بار اول کمی طول می‌کشد.</small>');
  const retry = mk('button', '', 'تلاش دوباره');
  retry.type = 'button';
  retry.hidden = true;
  over.append(retry);
  frame.append(over);

  let currentOrgan = 'قلب';
  retry.onclick = () => load(currentOrgan);
  new MutationObserver(() => {
    const text = $('status').textContent;
    const failed = text.includes('ناموفق');
    over.hidden = !(failed || text.includes('در حال'));
    over.querySelector('.atlas-spin').hidden = failed;
    over.querySelector('b').textContent = failed ? 'دریافت مدل ناموفق بود' : 'در حال دریافت مدل…';
    retry.hidden = !failed;
  }).observe($('status'), { childList: true, characterData: true, subtree: true });
  over.hidden = !$('status').textContent.includes('در حال');

  /* ---------- Parts: search, selection card, hide / isolate ---------- */
  const search = mk('input', 'atlas-search');
  search.type = 'search';
  search.placeholder = 'جست‌وجو در اجزا…';
  search.setAttribute('aria-label', 'جست‌وجو در اجزا');
  $('parts').before(search);
  search.oninput = () => {
    const term = search.value.trim();
    parts.forEach((p) => { p.button.hidden = Boolean(term) && !p.name.includes(term); });
  };

  const card = mk('div', 'atlas-card');
  card.hidden = true;
  $('info').after(card);
  let hidden = new Set();

  const applyHidden = () => {
    parts.forEach((p) => { p.mesh.visible = !hidden.has(p); p.button.classList.toggle('is-hidden', hidden.has(p)); });
    showCard(selected);
  };

  function showCard(part) {
    card.hidden = !part;
    if (!part) return;
    card.textContent = '';
    const title = mk('b'); title.textContent = part.name;
    const english = mk('small'); english.dir = 'ltr'; english.textContent = (part.mesh.name || '').replace(/^(VH|Allen|SBU)_[FM]_/i, '').replace(/_/g, ' ');
    const row = mk('div', 'row');
    const action = (label, fn, on) => { const b = mk('button', on ? 'on' : ''); b.type = 'button'; b.textContent = label; b.onclick = fn; row.append(b); };
    action('جدا کردن', () => { hidden = new Set(parts.filter((p) => p !== part)); applyHidden(); });
    action(hidden.has(part) ? 'نمایش' : 'پنهان کردن', () => { hidden.has(part) ? hidden.delete(part) : hidden.add(part); applyHidden(); });
    if (hidden.size) action('نمایش همه', () => { hidden = new Set(); applyHidden(); });
    card.append(title, english, row);
  }

  const baseSelect = select;
  select = function (part) {
    if (quiz) { answer(part); return; }
    baseSelect(part);
    showCard(selected);
  };

  // A new organ clears everything that belonged to the old one
  const baseBuild = build;
  build = function (...args) {
    stopQuiz();
    hidden = new Set();
    search.value = '';
    card.hidden = true;
    return baseBuild(...args);
  };

  // Remember the organ the student last studied
  const baseLoad = load;
  load = function (organ) {
    currentOrgan = organ;
    try { localStorage.setItem('bio-organ', organ); } catch (e) { /* private mode */ }
    return baseLoad(organ);
  };
  try {
    const saved = localStorage.getItem('bio-organ');
    if (saved && saved !== 'قلب' && ORGANS[saved]) load(saved);
  } catch (e) { /* ignore */ }

  /* ---------- Study quiz ---------- */
  let quiz = null;
  const banner = mk('div', 'atlas-quiz');
  banner.hidden = true;
  frame.append(banner);

  function startQuiz() {
    const pool = parts.filter((p) => !/^بخش /.test(p.name));
    if (pool.length < 2) { banner.hidden = false; banner.textContent = 'برای آزمون، اندامی با چند بخش نام‌دار انتخاب کن.'; setTimeout(() => { banner.hidden = true; }, 2500); return; }
    quiz = { score: 0, total: 0, pool, target: null };
    quizButton.classList.add('on');
    hidden = new Set(); applyHidden();
    ask();
  }

  function ask(note) {
    quiz.target = quiz.pool[Math.floor(Math.random() * quiz.pool.length)];
    banner.className = 'atlas-quiz';
    banner.hidden = false;
    banner.textContent = '';
    const text = mk('span'); text.textContent = `${note ? note + ' — ' : ''}«${quiz.target.name}» کجاست؟  (${quiz.score.toLocaleString('fa')}/${quiz.total.toLocaleString('fa')})`;
    banner.append(text);
  }

  function answer(part) {
    quiz.total++;
    const right = part === quiz.target;
    if (right) quiz.score++;
    ask(right ? 'درست بود ✔' : `نه، این «${part.name}» بود`);
    banner.classList.add(right ? 'good' : 'bad');
  }

  function stopQuiz() {
    if (!quiz) return;
    quiz = null;
    quizButton.classList.remove('on');
    banner.hidden = true;
  }

  /* ---------- First-visit hint ---------- */
  try {
    if (!localStorage.getItem('bio-atlas-hint')) {
      hint = mk('div', 'atlas-over', '<b>راهنما</b><span>کشیدن: چرخش · دو انگشت: بزرگ‌نمایی · لمس: انتخاب بخش · دو ضربه: بازنشانی</span>');
      const ok = mk('button', '', 'متوجه شدم');
      ok.type = 'button';
      ok.onclick = () => { hint.remove(); localStorage.setItem('bio-atlas-hint', '1'); };
      hint.append(ok);
      hint.style.background = 'rgba(5,14,16,.55)';
      frame.append(hint);
    }
  } catch (e) { /* ignore */ }
})();
