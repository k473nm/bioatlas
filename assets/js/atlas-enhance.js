// BioAtlas atlas.html enhancements: deep organ details, organ info panel,
// pinned 3D labels for parts, deep links (?organ= & focus=) and selection events
// for bio-enhance (favorites, compare, share). Uses the inline atlas globals.
(function () {
  "use strict";
  const q = (s, r) => (r || document).querySelector(s);
  const frame = q(".atlas-view-frame");
  const viewEl = document.getElementById("view");
  if (!frame || !viewEl) return;
  const O = window.BIO_ORGANS || {};
  const S = (window.BIO_DATA && window.BIO_DATA.structures) || {};
  const systems = (window.BIO_DATA && window.BIO_DATA.systems) || {};

  /* ---------- Organ info panel ---------- */
  const info = document.createElement("article");
  info.className = "bio-organ-info";
  info.id = "organInfo";
  info.setAttribute("aria-live", "polite");
  const infoP = document.getElementById("info");
  (infoP ? infoP.parentElement : q(".atlas-controls-panel")).append(info);
  let currentOrgan = "قلب";

  function cleanEnglish(name) {
    return String(name || "").replace(/^(VH|Allen|SBU)_[FM]_/i, "").replace(/_/g, " ");
  }
  function organData(name) {
    const o = O[name] || {};
    return { fa: name, en: o.en || "", sys: "organs", d: o.d || "", s: o.s || "", f: o.f || "", facts: o.facts || [], c: o.c || "", look: o.look || "", rel: o.rel || [] };
  }
  function fallbackData(name) {
    if (S[name]) return Object.assign({}, S[name], { fa: name });
    return { fa: name, en: "", sys: "organs", d: "یکی از اندام‌های اطلس سه‌بعدی بدن. مدل را بچرخان و اجزای آن را جداگانه بررسی کن.", s: "", f: "", facts: [], c: "", look: "", rel: [] };
  }
  function renderOrgan(name) {
    const data = organData(name);
    info.replaceChildren();
    const head = document.createElement("div");
    head.append(Object.assign(document.createElement("h3"), { textContent: name }));
    const en = document.createElement("div");
    en.className = "bio-en";
    en.textContent = (data.en || "").toUpperCase();
    head.append(en);
    info.append(head);
    if (window.BioEnhance) {
      const clone = Object.assign({}, data, { facts: (data.facts || []).slice(0, 1).concat((data.facts || []).slice(2)) });
      // keep all facts; BioEnhance.buildDetail renders facts list
      window.BioEnhance.buildDetail(data, info);
      if (name === "پوست") {
        const link = document.createElement("a");
        link.className = "bio-btn";
        link.href = "skin-histology.html";
        link.textContent = "مشاهدهٔ برش میکروسکوپی پوست →";
        link.style.marginTop = "8px";
        info.append(link);
      }
      // move the bio-extra before nothing; actions and source are added by BioEnhance.select
      window.dispatchEvent(new CustomEvent("bio:select", { detail: { t: "organ", id: name, title: name, sub: "اطلس بدن · " + (data.en || ""), href: "atlas.html?organ=" + encodeURIComponent(name), data, anchor: info } }));
    }
  }

  /* ---------- Deep linked part selection ---------- */
  let focusName = "";
  function selectByName(name) {
    if (!name || typeof parts === "undefined") return;
    const hit = parts.find((p) => p.name === name);
    if (hit) { select(hit); const row = q(".atlas-view-frame"); if (row && reduceMotion === false) hit.button.scrollIntoView({ block: "nearest" }); }
  }
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Wrap load / build / select ---------- */
  let pendingOrgan = "قلب";
  const origLoad = load;
  load = function (organ) {
    currentOrgan = organ;
    pendingOrgan = organ;
    renderOrgan(organ);
    try { history.replaceState(null, "", "?organ=" + encodeURIComponent(organ)); } catch (e) { /* ignore */ }
    return origLoad(organ);
  };
  const origBuild = build;
  build = function (...args) {
    const res = origBuild(...args);
    afterBuild(pendingOrgan);
    return res;
  };
  const origSelect = select;
  select = function (part) {
    const res = origSelect(part);
    if (selected) {
      const card = q(".atlas-card") || info;
      const data = { fa: selected.name, en: cleanEnglish(selected.mesh && selected.mesh.name), sys: "organs", d: "این بخش یکی از اجزای «" + currentOrgan + "» در مدل سه‌بعدی است.", s: (O[currentOrgan] && O[currentOrgan].d) || "", f: (O[currentOrgan] && O[currentOrgan].f) || "", facts: [], c: "", rel: [] };
      window.dispatchEvent(new CustomEvent("bio:select", { detail: { t: "part", id: currentOrgan + "|" + selected.name, title: selected.name, sub: currentOrgan + " · اطلس بدن", href: "atlas.html?organ=" + encodeURIComponent(currentOrgan) + "&focus=" + encodeURIComponent(selected.name), data, anchor: card } }));
    } else {
      renderOrgan(currentOrgan);
    }
    return res;
  };

  /* ---------- Pinned labels ---------- */
  const labelLayer = document.createElement("div");
  labelLayer.className = "bio-labels";
  frame.append(labelLayer);
  const tools = document.createElement("div");
  tools.className = "atlas-label-tools";
  tools.style.cssText = "position:absolute;right:10px;top:10px;z-index:5;display:flex;gap:8px;";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "bio-btn bio-view-labels-toggle";
  toggle.textContent = "برچسب‌ها";
  toggle.setAttribute("aria-pressed", "false");
  toggle.title = "نمایش نام اجزا روی مدل";
  tools.append(toggle);
  frame.append(tools);
  let labelsOn = false;
  let labelItems = [];
  let labelRaf = 0;

  function clearLabels() {
    labelLayer.replaceChildren();
    labelItems = [];
  }
  function buildLabels() {
    clearLabels();
    if (typeof parts === "undefined" || !parts.length) return;
    const picked = [];
    parts.slice(0, 16).forEach((p) => picked.push(p));
    const seen = new Set(picked.map((p) => p.name));
    parts.forEach((p) => {
      if (picked.length >= 22) return;
      if (seen.has(p.name)) return;
      if (!/^بخش /.test(p.name)) { picked.push(p); seen.add(p.name); }
    });
    picked.forEach((part) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bio-label small";
      b.textContent = part.name;
      b.style.display = "none";
      b.addEventListener("click", (e) => { e.stopPropagation(); select(part); });
      labelLayer.append(b);
      labelItems.push({ part, el: b });
    });
  }
  function placeLabels() {
    labelRaf = 0;
    if (!labelItems.length || !camera || !renderer) return;
    const w = viewEl.clientWidth, h = viewEl.clientHeight;
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    labelItems.forEach(({ part, el }) => {
      const isSelected = part === selected;
      const ghost = part.mesh.material && part.mesh.material.opacity !== 1;
      const show = part.mesh.visible && !ghost && (labelsOn || isSelected);
      if (!show) { el.style.display = "none"; return; }
      box.setFromObject(part.mesh);
      if (box.isEmpty()) { el.style.display = "none"; return; }
      box.getCenter(center);
      center.project(camera);
      if (center.z > 1 || center.z < -1) { el.style.display = "none"; return; }
      const x = (center.x * 0.5 + 0.5) * w, y = (-center.y * 0.5 + 0.5) * h;
      if (x < -10 || x > w + 10 || y < -10 || y > h + 10) { el.style.display = "none"; return; }
      el.style.display = "";
      el.classList.toggle("small", !isSelected);
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.zIndex = isSelected ? 3 : 1;
    });
  }
  function labelLoop() {
    if (labelRaf) return;
    labelRaf = requestAnimationFrame(function tick() {
      labelRaf = 0;
      if (labelsOn || selected) placeLabels();
      if (labelsOn || selected) labelRaf = requestAnimationFrame(tick);
    });
  }
  toggle.addEventListener("click", () => {
    labelsOn = !labelsOn;
    toggle.classList.toggle("on", labelsOn);
    toggle.setAttribute("aria-pressed", String(labelsOn));
    toggle.textContent = labelsOn ? "برچسب‌ها روشن" : "برچسب‌ها";
    if (labelsOn) labelLoop(); else placeLabels();
  });

  function afterBuild(organ) {
    buildLabels();
    if (labelsOn) labelLoop();
    if (focusName) { const f = focusName; focusName = ""; setTimeout(() => { selectByName(f); labelLoop(); }, 60); }
    const part = selected;
    if (!part) renderOrgan(organ);
  }

  /* ---------- Deep link on start ---------- */
  const params = new URLSearchParams(location.search);
  const wanted = params.get("organ");
  focusName = params.get("focus") || "";
  if (wanted && O[wanted]) setTimeout(() => load(wanted), 60);
  else setTimeout(() => renderOrgan(currentOrgan), 60);
  const canvasEl = renderer && renderer.domElement;
  if (canvasEl) canvasEl.addEventListener("click", () => setTimeout(labelLoop, 0));
})();
