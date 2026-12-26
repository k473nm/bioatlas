// BioAtlas shared enhancements for every page.
// Needs window.BIO_DATA (structure details) and window.BIO_ORGANS (organ atlas).
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = window.BIO_DATA || { structures: {}, systems: {}, sources: {}, reviewed: "" };
  const S = D.structures || {};
  const O = window.BIO_ORGANS || {};
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const FAV_KEY = "bioatlas-favs-v1";
  const HDL_KEY = "bioatlas-hint-v1";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function read(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* private mode */ } }
  function norm(t) { return String(t || "").toLowerCase().replace(/ي|ى/g, "ی").replace(/ك/g, "ک").replace(/[‌‏‎]/g, " ").replace(/[ًٌٍَُِّْ]/g, "").replace(/\s+/g, " ").trim(); }

  /* ---------- Toast + skip link ---------- */
  const toastNode = el("div", "bio-toast");
  toastNode.setAttribute("role", "status");
  toastNode.setAttribute("aria-live", "polite");
  document.body.append(toastNode);
  let toastTimer = null;
  function toast(msg) {
    toastNode.textContent = msg;
    toastNode.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastNode.classList.remove("show"), 2400);
  }
  if (!$(".skip-link") && $("#main")) {
    const skip = el("a", "skip-link", "رفتن به محتوای اصلی");
    skip.href = "#main";
    document.body.prepend(skip);
  }

  /* ---------- Favorites ---------- */
  function favs() { const v = read(FAV_KEY, []); return Array.isArray(v) ? v : []; }
  function isFav(item) { return favs().some((f) => f.t === item.t && f.id === item.id); }
  function toggleFav(item) {
    const list = favs();
    const at = list.findIndex((f) => f.t === item.t && f.id === item.id);
    if (at >= 0) { list.splice(at, 1); write(FAV_KEY, list); toast("از نشان‌شده‌ها حذف شد"); }
    else { list.unshift({ t: item.t, id: item.id, title: item.title, sub: item.sub || "", href: item.href || "" }); write(FAV_KEY, list); toast("به نشان‌شده‌ها اضافه شد ★"); }
    return at < 0;
  }

  /* ---------- Detail enrichment (structure blocks) ---------- */
  function block(title, body, cls) {
    const b = el("div", "bio-block");
    b.append(el("h5", "", title));
    if (Array.isArray(body)) {
      const ul = el("ul");
      body.forEach((t) => { if (t) ul.append(el("li", cls || "", t)); });
      b.append(ul);
    } else if (body) {
      b.append(el("p", cls || "", body));
    } else return null;
    return b;
  }
  function buildDetail(data, mount) {
    $$(".bio-extra", mount || document).forEach((n) => n.remove());
    if (!data) return;
    const wrap = el("div", "bio-extra");
    wrap.append(block("تعریف", data.d));
    wrap.append(block("ساختار و آناتومی", data.s));
    wrap.append(block("عملکرد", data.f));
    wrap.append(block("نکات کلیدی", data.facts));
    if (data.c) wrap.append(block("نکتهٔ کاربردی و بالینی", data.c, "bio-clinical"));
    if (data.look) wrap.append(block("در مدل چه ببینیم؟", data.look));
    if (data.rel && data.rel.length && window.BioEnhance && window.BioEnhance.related) {
      const rel = el("div", "bio-block");
      rel.append(el("h5", "", "ساختارهای مرتبط"));
      const chips = el("div", "bio-chips");
      data.rel.forEach((k) => {
        const s = S[k];
        if (!s && !O[k]) return;
        const b = el("button", "", s ? s.fa : k);
        b.type = "button";
        b.addEventListener("click", () => window.BioEnhance.related(k));
        chips.append(b);
      });
      rel.append(chips);
      if (chips.children.length) wrap.append(rel);
    }
    (mount || document.querySelector(".structure-detail") || document.body).append(wrap);
  }

  /* ---------- Actions: favorite, compare, share ---------- */
  let current = null;
  let compareA = null;

  function absolute(href) { try { return new URL(href || location.href, location.href).href; } catch (e) { return href || location.href; } }
  async function share(item) {
    const url = absolute(item.href || location.href);
    try {
      if (navigator.share) { await navigator.share({ title: "زیست‌نگار — " + item.title, text: item.sub || item.title, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("لینک کپی شد"); }
    catch (e) { window.prompt("لینک این بخش:", url); }
  }

  function openCompare() {
    if (!compareA) return;
    const box = $("#bioCompare");
    const body = $(".bio-modal-box", box);
    $$("table, .bio-modal-close", body).forEach((n) => n.remove());
    const a = compareA.data || {}, b = (current && current.data) || {};
    const table = el("table");
    const rows = [["", compareA.title, current.title], ["تعریف", a.d, b.d], ["ساختار و آناتومی", a.s, b.s], ["عملکرد", a.f, b.f], ["نکات کلیدی", (a.facts || []).join(" · "), (b.facts || []).join(" · ")], ["نکتهٔ بالینی", a.c, b.c]];
    rows.forEach((r, i) => {
      const tr = el("tr");
      r.forEach((c, j) => { const cell = el(i === 0 ? "th" : (j === 0 ? "th" : "td"), "", c || "—"); tr.append(cell); });
      table.append(tr);
    });
    body.append(table);
    const close = el("button", "bio-btn bio-modal-close", "بستن");
    close.type = "button";
    close.addEventListener("click", () => box.classList.remove("open"));
    body.append(close);
    box.classList.add("open");
  }

  function ensureCompareBox() {
    if ($("#bioCompare")) return;
    const m = el("div", "bio-modal");
    m.id = "bioCompare";
    const box = el("div", "bio-modal-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "مقایسهٔ دو ساختار");
    box.append(el("h3", "", "مقایسهٔ دو ساختار"));
    m.append(box);
    m.addEventListener("click", (e) => { if (e.target === m) m.classList.remove("open"); });
    document.body.append(m);
  }

  function renderActions(item) {
    $$(".bio-actions, .bio-source").forEach((n) => n.remove());
    const anchor = item.anchor;
    if (!anchor) return;
    const bar = el("div", "bio-actions");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "کارهای این ساختار");

    const fav = el("button", "");
    fav.type = "button";
    const paintFav = () => { const on = isFav(item); fav.setAttribute("aria-pressed", String(on)); fav.textContent = on ? "★ نشان‌شده" : "☆ نشان‌کردن"; };
    paintFav();
    fav.addEventListener("click", () => { toggleFav(item); paintFav(); });
    bar.append(fav);

    const cmp = el("button", "", compareA && compareA.t === item.t && compareA.id === item.id ? "⇄ در مقایسه" : "⇄ مقایسه");
    cmp.type = "button";
    cmp.addEventListener("click", () => {
      if (compareA && compareA.t === item.t && compareA.id === item.id) { compareA = null; toast("از مقایسه برداشته شد"); renderActions(item); return; }
      if (!compareA) { compareA = item; toast("«" + item.title + "» برای مقایسه انتخاب شد؛ ساختار دوم را انتخاب کن"); renderActions(item); return; }
      ensureCompareBox();
      openCompare();
    });
    bar.append(cmp);

    const shareBtn = el("button", "", "🔗 اشتراک و لینک");
    shareBtn.type = "button";
    shareBtn.addEventListener("click", () => share(item));
    bar.append(shareBtn);

    anchor.append(bar);
    if (item.data) {
      const srcName = page === "atlas.html" ? "atlas" : (item.t === "bone" || item.t === "structure" ? (item.t === "bone" ? "skeleton" : "anatomy") : "anatomy");
      const src = el("p", "bio-source", "منبع: " + (D.sources[srcName] || "Open Anatomy 3D") + " • آخرین بازبینی: " + (D.reviewed || "—") + " • برای آموزش عمومی، نه تشخیص پزشکی");
      anchor.append(src);
    }
  }

  function select(item) {
    if (!item) return;
    if (!item.href) item.href = location.pathname + location.search + location.hash;
    if (!item.anchor) item.anchor = $(".structure-detail") || $(".skeleton-detail-card") || $("#organInfo");
    current = item;
    renderActions(item);
  }
  window.addEventListener("bio:select", (e) => select(e.detail));

  /* ---------- Global search ---------- */
  let searchItems = null;
  function searchIndex() {
    if (searchItems) return searchItems;
    const list = [];
    const sys = D.systems || {};
    Object.keys(S).forEach((k) => { const s = S[k]; list.push({ label: s.fa, sub: (s.en || "") + (sys[s.sys] ? " · " + sys[s.sys] : ""), href: "anatomy.html?part=" + k, type: "structure", key: k, hay: norm(s.fa + " " + (s.en || "") + " " + (sys[s.sys] || "") + " " + (s.d || "")) }); });
    Object.keys(O).forEach((k) => { const o = O[k]; list.push({ label: k, sub: "اطلس بدن · " + (o.en || ""), href: "atlas.html?organ=" + encodeURIComponent(k), type: "organ", hay: norm(k + " " + (o.en || "") + " " + (o.d || "")) }); });
    [["صفحهٔ اصلی", "index.html", "خانه، بخش‌ها و منابع"], ["دانشنامهٔ آناتومی سه‌بعدی", "anatomy.html", "مدل بدن، لایه‌ها و ساختارها"], ["اطلس دستگاه اسکلتی", "skeleton.html", "استخوان‌ها، مفصل‌ها و ماهیچه‌ها"], ["اطلس سه‌بعدی بدن", "atlas.html", "۱۹ اندام با مدل سه‌بعدی"], ["برش میکروسکوپی پوست", "skin-histology.html", "لایه‌ها و ساختارهای میکروسکوپی پوست"], ["مفصل‌ها", "skeleton.html#boneExplorer", "انواع مفصل و حرکت"], ["ماهیچه‌ها و حرکت", "skeleton.html#muscles", "ماهیچه‌های اسکلتی"], ["منابع و اعتبار علمی", "index.html#sources", "Open Anatomy 3D و HuBMAP"]].forEach(([label, href, sub]) => list.push({ label, sub, href, type: "page", hay: norm(label + " " + sub) }));
    [["استخوان ران", "femur"], ["استخوان بازو", "humerus"], ["استخوان پیشانی", "frontal"], ["فک پایین", "mandible"], ["ترقوه", "clavicle"], ["کتف", "scapula"], ["جناغ سینه", "sternum"], ["مهره‌های گردنی", "cervical"], ["مهره‌های کمری", "lumbar"], ["دنده‌ها", "ribs"], ["لگن", "pelvis"], ["درشت‌نی", "tibia"], ["نازک‌نی", "fibula"], ["کشکک زانو", "patella"]].forEach(([fa, en]) => list.push({ label: fa, sub: en + " · دستگاه اسکلتی", href: "skeleton.html?bone=" + encodeURIComponent(fa), type: "bone", hay: norm(fa + " " + en) }));
    searchItems = list;
    return list;
  }

  let searchBox = null, searchInput = null, searchResults = null, activeIdx = -1;
  function buildSearch() {
    const overlay = el("div", "bio-search");
    overlay.id = "bioSearch";
    const box = el("div", "bio-search-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "جست‌وجوی سراسری");
    const input = el("input");
    input.type = "search";
    input.placeholder = "جست‌وجو در ساختارها، اندام‌ها، استخوان‌ها و صفحه‌ها…";
    input.setAttribute("aria-label", "جست‌وجوی سراسری");
    input.autocomplete = "off";
    const res = el("div", "bio-search-results");
    res.id = "bioSearchResults";
    res.setAttribute("role", "listbox");
    const foot = el("div", "bio-search-foot", "↑↓ حرکت • Enter انتخاب • Esc بستن • Ctrl+K باز کردن جست‌وجو");
    box.append(input, res, foot);
    overlay.append(box);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeSearch(); });
    document.body.append(overlay);
    searchBox = overlay; searchInput = input; searchResults = res;
    input.addEventListener("input", () => renderSearch(input.value));
    input.addEventListener("keydown", (e) => {
      const btns = $$("button, a", res);
      if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = Math.min(btns.length - 1, activeIdx + 1); paintActive(btns); }
      else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); paintActive(btns); }
      else if (e.key === "Enter") { e.preventDefault(); if (btns[activeIdx < 0 ? 0 : activeIdx]) btns[activeIdx < 0 ? 0 : activeIdx].click(); }
      else if (e.key === "Escape") closeSearch();
    });
  }
  function paintActive(btns) { btns.forEach((b, i) => b.classList.toggle("active", i === activeIdx)); if (btns[activeIdx]) btns[activeIdx].scrollIntoView({ block: "nearest" }); }
  function renderSearch(q) {
    activeIdx = -1;
    searchResults.textContent = "";
    const term = norm(q);
    const add = (it) => {
      const a = el("a");
      a.href = it.href;
      a.setAttribute("role", "option");
      const span = el("span", "", it.label);
      const small = el("small", "", it.sub || "");
      a.append(span, small);
      a.addEventListener("click", (e) => {
        if (it.type === "structure" && page === "anatomy.html") { e.preventDefault(); closeSearch(); window.dispatchEvent(new CustomEvent("bio:pick", { detail: { key: it.key } })); }
        else if (it.type === "organ" && page === "atlas.html") { e.preventDefault(); closeSearch(); const key = decodeURIComponent(it.href.split("organ=")[1] || ""); window.dispatchEvent(new CustomEvent("bio:pick", { detail: { organ: key } })); }
      });
      searchResults.append(a);
    };
    const group = (name, count) => { const g = el("div", "group"); g.append(el("span", "", name), el("span", "", String(count).toLocaleString("fa"))); searchResults.append(g); };
    if (!term) {
      const f = favs();
      if (f.length) { group("نشان‌شده‌های من", f.length); f.slice(0, 8).forEach((it) => add({ label: it.title, sub: it.sub || "", href: it.href })); }
      const pages = searchIndex().filter((i) => i.type === "page");
      group("صفحه‌ها", pages.length);
      pages.forEach(add);
      return;
    }
    const words = term.split(" ");
    const found = searchIndex().filter((i) => words.every((w) => i.hay.includes(w)));
    if (!found.length) { searchResults.append(el("p", "bio-search-empty", "چیزی پیدا نشد. نام ساختار یا اندام را به فارسی یا انگلیسی بنویس.")); return; }
    const sec = [ ["structure", "ساختارهای آناتومی"], ["organ", "اندام‌های اطلس بدن"], ["bone", "استخوان‌ها"], ["page", "صفحه‌ها"] ];
    sec.forEach(([type, name]) => { const arr = found.filter((i) => i.type === type); if (!arr.length) return; group(name, arr.length); arr.slice(0, type === "structure" ? 8 : 5).forEach(add); });
  }
  function openSearch() {
    if (!searchBox) buildSearch();
    searchBox.classList.add("open");
    renderSearch(searchInput.value);
    setTimeout(() => searchInput.focus(), 30);
  }
  function closeSearch() { if (searchBox) searchBox.classList.remove("open"); }
  function ensureSearchButton() {
    const header = $(".site-header");
    if (!header || $(".bio-search-btn")) return;
    const btn = el("button", "bio-search-btn");
    btn.type = "button";
    btn.setAttribute("aria-label", "جست‌وجوی سراسری");
    btn.append(el("span", "", "🔍 جست‌وجو"), el("kbd", "", "Ctrl K"));
    btn.addEventListener("click", openSearch);
    const theme = $(".theme-toggle", header);
    if (theme) theme.before(btn); else header.append(btn);
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || "")) && !e.target.isContentEditable) { const inp = searchInput; if (inp && searchBox && searchBox.classList.contains("open")) return; e.preventDefault(); openSearch(); }
    else if (e.key === "Escape") { closeSearch(); const c = $("#bioCompare.open"); if (c) c.classList.remove("open"); }
  });

  /* ---------- Guided tour ---------- */
  function setLayer(name, on) { const i = $('[data-layer="' + name + '"]'); if (i && i.checked !== on) { i.checked = on; i.dispatchEvent(new Event("change", { bubbles: true })); } }
  const TOURS = {
    "anatomy.html": [
      { sel: ".lab-page-intro", title: "۱. دانشنامهٔ آناتومی", text: "اینجا می‌توانی بدن را با مدل سه‌بعدی ببینی. در چند قدم یاد می‌گیری چطور از آن استفاده کنی." },
      { sel: ".layer-list", title: "۲. لایه‌های بدن", text: "هر لایه را روشن یا خاموش کن. برای دیدن اندام‌های داخلی، پوست و عضلات را خاموش کن.", act: () => { setLayer("skin", false); setLayer("muscles", false); setLayer("organs", true); } },
      { sel: "#structureSearch", title: "۳. جست‌وجوی ساختار", text: "نام هر ساختار را با فارسی یا انگلیسی بنویس تا سریع پیدایش کنی و پروندهٔ کاملش را ببینی." },
      { sel: "#viewerStage", title: "۴. کنترل مدل", text: "با کشیدن بچرخان، با دو انگشت یا چرخ ماوس بزرگ‌نمایی کن و روی هر بخش بزن تا انتخاب شود. کلیدهای جهت‌نما هم مدل را می‌چرخانند.", act: () => { setLayer("muscles", true); } },
      { sel: "#detailTitle", title: "۵. پروندهٔ ساختار", text: "تعریف، ساختار، عملکرد، نکات کلیدی و نکتهٔ بالینی هر ساختار اینجا نمایش داده می‌شود. می‌توانی آن را نشان کنی یا با ساختار دیگری مقایسه کنی." }
    ],
    "atlas.html": [
      { sel: "#organs", title: "۱. انتخاب اندام", text: "بین ۱۹ اندام از مغز و قلب تا پوست و رحم یکی را انتخاب کن." },
      { sel: ".atlas-view-frame", title: "۲. مدل سه‌بعدی", text: "مدل را بچرخان، بزرگ‌نمایی کن و روی هر جز بزن تا نامش را ببینی. با ابزارهای گوشهٔ مدل تصویر ذخیره کن یا تمام‌صفحه بگیر." },
      { sel: "#stage", title: "۳. مرحلهٔ تشریح", text: "با این لغزنده می‌توانی بخش‌ها را محو کنی تا لایه‌های عمقی‌تر را ببینی." },
      { sel: "#parts", title: "۴. فهرست اجزا", text: "فهرست همهٔ اجزای اندام را ببین، جست‌وجو کن یا با دکمهٔ جدا کردن یک جزء را تنها بررسی کن." },
      { sel: "#organInfo", title: "۵. پروندهٔ اندام", text: "اینجا تعریف، ساختار، عملکرد و نکات کلیدی اندام را می‌خوانی و می‌توانی آن را نشان کنی یا مقایسه کنی." }
    ],
    "skeleton.html": [
      { sel: "#skeletonStage", title: "۱. مدل اسکلت", text: "اسکلت را بچرخان و روی استخوان‌ها بزن. با دکمه‌های زیر مدل، ماهیچه‌ها را هم نشان بده یا زاویه را بازنشانی کن." },
      { sel: "#showMuscles", title: "۲. ماهیچه‌ها", text: "با این دکمه لایهٔ ماهیچه‌ها را روی اسکلت روشن یا خاموش کن." },
      { sel: "#boneSearch", title: "۳. جست‌وجوی استخوان", text: "نام استخوان را جست‌وجو کن یا با فیلترها بخش محوری و ضمیمه‌ای را جدا ببین." },
      { sel: ".skeleton-detail-card", title: "۴. پروندهٔ استخوان", text: "نوع، تعداد، ناحیه و نقش هر استخوان را اینجا می‌خوانی. می‌توانی آن را نشان کنی یا لینکش را بفرستی." }
    ]
  };
  const tourState = { steps: [], i: 0, box: null, hit: null };
  function tourPaint() {
    const t = tourState.steps[tourState.i];
    if (!t) return endTour();
    if (tourState.hit) tourState.hit.classList.remove("bio-tour-hit");
    const target = $(t.sel);
    tourState.hit = target;
    if (target) { target.classList.add("bio-tour-hit"); if (!reduce) target.scrollIntoView({ behavior: "smooth", block: "center" }); else target.scrollIntoView({ block: "center" }); }
    if (t.act) { try { t.act(); } catch (e) { /* ignore */ } }
    const b = tourState.box;
    $("b", b).textContent = t.title;
    $("p", b).textContent = t.text;
    $(".count", b).textContent = (tourState.i + 1).toLocaleString("fa") + " از " + tourState.steps.length.toLocaleString("fa");
    $(".prev", b).hidden = tourState.i === 0;
    $(".next", b).textContent = tourState.i === tourState.steps.length - 1 ? "پایان تور" : "بعدی ←";
  }
  function endTour() { if (tourState.hit) tourState.hit.classList.remove("bio-tour-hit"); if (tourState.box) tourState.box.hidden = true; tourState.hit = null; }
  function startTour() {
    const steps = TOURS[page];
    if (!steps) return;
    tourState.steps = steps; tourState.i = 0;
    if (!tourState.box) {
      const b = el("div", "bio-tour");
      b.setAttribute("role", "dialog");
      b.setAttribute("aria-label", "تور راهنما");
      b.hidden = true;
      const title = el("b"); const p = el("p"); const row = el("div", "row");
      const prev = el("button", "bio-btn prev", "→ قبلی"); prev.type = "button"; prev.addEventListener("click", () => { if (tourState.i > 0) { tourState.i--; tourPaint(); } });
      const next = el("button", "bio-btn next", "بعدی ←"); next.type = "button"; next.addEventListener("click", () => { if (tourState.i < tourState.steps.length - 1) { tourState.i++; tourPaint(); } else endTour(); });
      const close = el("button", "bio-btn", "بستن"); close.type = "button"; close.addEventListener("click", endTour);
      const count = el("span", "count");
      row.append(prev, next, count, close);
      b.append(title, p, row);
      document.body.append(b);
      tourState.box = b;
    }
    tourState.box.hidden = false;
    tourPaint();
  }
  function ensureTourButton() {
    if (!TOURS[page] || $(".bio-tour-btn")) return;
    const btn = el("button", "bio-btn bio-tour-btn", "✦ تور راهنما");
    btn.type = "button";
    btn.addEventListener("click", startTour);
    const host = $(".viewer-actions") || $(".atlas-meta") || $(".section-wrap") || document.body;
    host.append(btn);
  }

  /* ---------- First-visit gesture hints ---------- */
  function ensureHint() {
    const stage = $("#viewerStage") || $("#skeletonStage");
    if (!stage || stage.dataset.bioHint) return;
    stage.dataset.bioHint = "1";
    if (read(HDL_KEY, false)) return;
    const h = el("div", "bio-hint");
    h.setAttribute("role", "note");
    const txt = page === "anatomy.html"
      ? "بکش تا مدل بچرخد • دو انگشت یا چرخ ماوس: بزرگ‌نمایی • یک لمس: انتخاب ساختار • کلیدهای جهت‌نما: چرخش • + و −: بزرگ‌نمایی"
      : "بکش تا اسکلت بچرخد • دو انگشت یا چرخ ماوس: بزرگ‌نمایی • روی استخوان‌ها بزن یا از فهرست انتخاب کن";
    h.append(el("span", "", txt));
    const ok = el("button", "", "متوجه شدم");
    ok.type = "button";
    ok.addEventListener("click", () => { h.hidden = true; write(HDL_KEY, true); });
    h.append(ok);
    stage.append(h);
  }

  /* ---------- Offline update check ---------- */
  function ensureUpdateUi() {
    if (!("serviceWorker" in navigator) || $(".bio-update-btn")) return;
    const btn = el("button", "bio-update-btn", "↻ بررسی به‌روزرسانی");
    btn.type = "button";
    btn.setAttribute("aria-label", "بررسی نسخهٔ جدید برنامه");
    const bar = el("div", "bio-update-bar");
    bar.setAttribute("role", "status");
    bar.append(el("span", "", "نسخهٔ جدید آماده است. برای دریافت آخرین تغییرها به‌روزرسانی کن."));
    const go = el("button", "", "به‌روزرسانی");
    go.type = "button";
    bar.append(go);
    document.body.append(btn, bar);
    let reg = null, hadController = !!navigator.serviceWorker.controller, reloading = false;
    const paint = () => { if (reg && reg.waiting) { bar.classList.add("show"); btn.textContent = "نسخهٔ جدید آماده است"; } };
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadController) { hadController = true; return; } if (reloading) return; reloading = true; location.reload(); });
    navigator.serviceWorker.ready.then((r) => { reg = r; paint(); if (r.waiting) paint(); }).catch(() => {});
    btn.addEventListener("click", async () => {
      try {
        const r = await navigator.serviceWorker.getRegistration();
        if (!r) { toast("سرویس‌ورکر فعال نیست"); return; }
        reg = r;
        btn.disabled = true; btn.textContent = "در حال بررسی…";
        await r.update();
        if (r.waiting) paint();
        else { btn.textContent = "برنامه به‌روز است ✓"; setTimeout(() => { btn.textContent = "↻ بررسی به‌روزرسانی"; }, 2400); }
      } catch (e) { btn.textContent = "بررسی انجام نشد"; setTimeout(() => { btn.textContent = "↻ بررسی به‌روزرسانی"; }, 2400); }
      finally { btn.disabled = false; }
    });
    go.addEventListener("click", () => { if (reg && reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" }); else location.reload(); });
  }

  /* ---------- Skeleton bridging: selection event + deep link ---------- */
  function skeletonBridge() {
    if (page !== "skeleton.html") return;
    const title = $("#boneTitle");
    if (!title) return;
    const placeholder = "یک استخوان را انتخاب کن";
    let last = "";
    const emit = () => {
      const name = title.textContent.trim();
      if (!name || name === placeholder || name === last) return;
      last = name;
      const card = $(".skeleton-detail-card");
      const data = { fa: name, en: "", sys: "skeleton", d: $("#boneDescription") ? $("#boneDescription").textContent.trim() : "", s: "نوع: " + ($("#boneType") ? $("#boneType").textContent : "—") + " · تعداد در بدن: " + ($("#boneCount") ? $("#boneCount").textContent : "—") + " · " + ($("#boneDivision") ? $("#boneDivision").textContent : "") + " · ناحیه: " + ($("#boneRegion") ? $("#boneRegion").textContent : "—"), f: $("#boneFunction") ? $("#boneFunction").textContent.trim() : "", facts: $("#boneNote") ? [$("#boneNote").textContent.trim()] : [], c: "" };
      document.dispatchEvent(new CustomEvent("bio:bone", { detail: { name, data } }));
      window.dispatchEvent(new CustomEvent("bio:select", { detail: { t: "bone", id: name, title: name, sub: "استخوان‌های اسکلت · " + data.s.split(" · ")[0], href: "/skeleton.html?bone=" + encodeURIComponent(name), data, anchor: card } }));
    };
    new MutationObserver(emit).observe(title, { childList: true, characterData: true, subtree: true });
    emit();
    // Deep link: ?bone=<name>
    const q = new URLSearchParams(location.search).get("bone");
    if (q) setTimeout(() => {
      const input = $("#boneSearch");
      if (!input) return;
      input.value = q;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(() => {
        const btns = $$("#boneGroups .bone-item");
        const hit = btns.find((b) => norm(b.textContent).includes(norm(q)));
        if (hit) { hit.click(); input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); }
        else toast("استخوانی با این نام پیدا نشد؛ از فهرست زیر انتخاب کن");
      }, 180);
    }, 350);
  }

  /* ---------- Public API ---------- */
  window.BioEnhance = {
    toast,
    select,
    buildDetail,
    detailFor: (key) => S[key] || null,
    organFor: (key) => O[key] || null,
    favs,
    related(key) {
      if (S[key]) {
        if (page === "anatomy.html") window.dispatchEvent(new CustomEvent("bio:pick", { detail: { key } }));
        else location.href = "/anatomy.html?part=" + key;
      } else if (O[key]) {
        if (page === "atlas.html") window.dispatchEvent(new CustomEvent("bio:pick", { detail: { organ: key } }));
        else location.href = "/atlas.html?organ=" + encodeURIComponent(key);
      }
    }
  };

  function init() {
    ensureSearchButton();
    ensureTourButton();
    ensureHint();
    ensureUpdateUi();
    skeletonBridge();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
