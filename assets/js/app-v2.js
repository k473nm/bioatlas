// BioAtlas anatomy viewer v2: 3D body model with deep Persian details, labels,
// keyboard controls, deep links, favorites and compare through bio-enhance.js.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/addons/loaders/MeshoptDecoder.module.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const stage = $("#viewerStage");
if (!stage) throw new Error("viewer stage not found");

const DEFAULT_DATA = { fa: "", en: "", sys: "organs", d: "", s: "", f: "", facts: [], c: "", rel: [] };
const S = (window.BIO_DATA && window.BIO_DATA.structures) || {};
const systems = (window.BIO_DATA && window.BIO_DATA.systems) || {};
const MODEL_URL = "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";
const PALETTE = { skin: 0xd99b7c, bone: 0xe9dfc4, muscle: 0xb94f5b, artery: 0xd94e58, vein: 0x477fc7, nerve: 0xe5c65d, heart: 0xb83f50, liver: 0x8d5948, lung: 0xc97883, brain: 0xd99aa8, kidney: 0x9b5263, cartilage: 0x79c6b3, tendon: 0xd7c8a4, default: 0x91b8bd };

let renderer, scene, camera, controls, anatomyRoot, frameId, loading = false, selectedNode = null, labelNode = null, labelAnchor = null;
let highlightMeshes = [];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Theme + menu ---------- */
const themeButton = $("#themeToggle");
const menuButton = $("#menuToggle");
const nav = $("#mainNav");
function setTheme(theme) {
  root.dataset.theme = theme;
  if (scene) scene.background = new THREE.Color(theme === "light" ? 0xdcebe8 : 0x122c3b);
  const light = theme === "light";
  if ($(".theme-icon")) $(".theme-icon").textContent = light ? "☾" : "☼";
  if ($(".theme-label")) $(".theme-label").textContent = light ? "حالت تاریک" : "حالت روشن";
  if ($('meta[name="theme-color"]')) $('meta[name="theme-color"]').content = light ? "#f4f8f7" : "#08131d";
  try { localStorage.setItem("bioatlas-theme", theme); } catch (e) { /* ignore */ }
}
let theme = "dark";
try { theme = localStorage.getItem("bioatlas-theme") || "dark"; } catch (e) { /* ignore */ }
setTheme(theme);
if (themeButton) themeButton.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
if (menuButton && nav) {
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
  });
  $$(".main-nav a").forEach((link) => link.addEventListener("click", () => { nav.classList.remove("open"); menuButton.setAttribute("aria-expanded", "false"); }));
}

/* ---------- Helpers ---------- */
function normalizePartName(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function splitKey(key) {
  const m = String(key || "").match(/^(.+?)_([lr])$/);
  return m ? { base: m[1], side: m[2] } : { base: String(key || ""), side: "" };
}
function structureFor(key) {
  const { base, side } = splitKey(key);
  const data = S[base];
  if (!data) return { base, side, data: null, id: key };
  const fa = data.fa + (side ? (side === "l" ? " چپ" : " راست") : "");
  const en = data.en + (side ? " (" + (side === "l" ? "left" : "right") + ")" : "");
  return { base, side, id: key, data: Object.assign({}, data, { fa, en }) };
}
function setStatus(msg) { const n = $("#modelStatus"); if (n) n.textContent = msg; }

/* ---------- Detail panel ---------- */
function renderDetail(info) {
  const detail = $(".structure-detail") || $("#detailFacts") && $("#detailFacts").parentElement;
  const data = info.data || DEFAULT_DATA;
  const title = info.data ? info.data.fa : info.base.replace(/_/g, " ");
  if ($("#detailSystem")) $("#detailSystem").textContent = (systems[data.sys] || "ساختار بدن") + (info.id ? " · " + String(info.id).replace(/_/g, " ") : "");
  if ($("#detailTitle")) $("#detailTitle").textContent = title;
  if ($("#detailDescription")) $("#detailDescription").textContent = data.d || "این بخش یکی از ساختارهای مدل آناتومی است. برای اطلاعات بیشتر ساختارهای دیگر را انتخاب کن.";
  const ul = $("#detailFacts");
  if (ul) { ul.replaceChildren(); (data.facts && data.facts.length ? data.facts.slice(0, 1) : ["این ساختار با بخش‌های دیگر بدن همکاری می‌کند."]).forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.append(li); }); }
  if (!detail) return;
  $$(".bio-extra", detail).forEach((n) => n.remove());
  if (info.data && window.BioEnhance) {
    const clone = Object.assign({}, info.data);
    clone.facts = (info.data.facts || []).slice(1);
    window.BioEnhance.buildDetail(clone, detail);
    window.dispatchEvent(new CustomEvent("bio:select", { detail: { t: "structure", id: info.id, title: info.data.fa, sub: (info.data.en || "") + " · " + (systems[info.data.sys] || ""), href: "anatomy.html?part=" + encodeURIComponent(info.id), data: info.data, anchor: detail } }));
  }
  setStatus("ساختار انتخاب‌شده: " + title);
  try { history.replaceState(null, "", "?part=" + encodeURIComponent(info.id) + location.hash); } catch (e) { /* ignore */ }
}

/* ---------- Selection + highlight + label ---------- */
function clearHighlight() {
  highlightMeshes.forEach((m) => { const mats = Array.isArray(m.material) ? m.material : [m.material]; mats.forEach((mat) => { if (mat && mat.emissive) mat.emissive.setHex(0x000000); }); });
  highlightMeshes = [];
  if (labelAnchor && labelAnchor.parentNode) labelAnchor.parentNode.removeChild(labelAnchor);
  labelAnchor = null; labelNode = null;
}
function findNodes(key) {
  if (!anatomyRoot) return [];
  const { base, side } = splitKey(key);
  const want = [normalizePartName(base + (side ? "_" + side : "")), normalizePartName(base)];
  const found = [];
  anatomyRoot.traverse((o) => { if (o.isMesh && o.name && want.includes(normalizePartName(o.name))) found.push(o); });
  return found;
}
function selectStructure(key) {
  const info = structureFor(key);
  renderDetail(info);
  clearHighlight();
  const nodes = findNodes(key);
  if (nodes.length) {
    highlightMeshes = nodes;
    nodes.forEach((m) => { const mats = Array.isArray(m.material) ? m.material : [m.material]; mats.forEach((mat) => { if (mat && mat.emissive) mat.emissive.setHex(0x3a2c08); }); });
    labelNode = nodes[0];
    makeLabel(info.data ? info.data.fa : info.base);
  }
}
function makeLabel(text) {
  let layer = $(".bio-labels", stage);
  if (!layer) { layer = document.createElement("div"); layer.className = "bio-labels"; stage.append(layer); }
  labelAnchor = document.createElement("button");
  labelAnchor.type = "button";
  labelAnchor.className = "bio-label";
  labelAnchor.textContent = text;
  labelAnchor.addEventListener("click", () => { const { base } = splitKey(currentKey); selectStructure(currentKey); if (base) setStatus("ساختار انتخاب‌شده: " + text); });
  layer.append(labelAnchor);
}
let currentKey = "";
function updateLabel() {
  if (!labelAnchor || !labelNode || !camera || !renderer) return;
  const box = new THREE.Box3().setFromObject(labelNode);
  if (box.isEmpty()) { labelAnchor.style.display = "none"; return; }
  const c = box.getCenter(new THREE.Vector3());
  c.y = box.max.y + 0.02;
  c.project(camera);
  if (c.z > 1 || c.z < -1) { labelAnchor.style.display = "none"; return; }
  const w = stage.clientWidth, h = stage.clientHeight;
  const x = (c.x * 0.5 + 0.5) * w, y = (-c.y * 0.5 + 0.5) * h;
  if (x < -20 || x > w + 20 || y < 0 || y > h + 20) { labelAnchor.style.display = "none"; return; }
  labelAnchor.style.display = "";
  labelAnchor.style.left = x + "px";
  labelAnchor.style.top = y + "px";
}

/* ---------- Layers ---------- */
function updateLayers() {
  if (!anatomyRoot) return;
  $$("[data-layer]").forEach((input) => { const layer = anatomyRoot.getObjectByName(input.dataset.layer); if (layer) layer.visible = input.checked; });
  setStatus("لایه‌ها به‌روز شد");
}

/* ---------- Search list in sidebar ---------- */
function renderList() {
  const box = $("#structureResults");
  const input = $("#structureSearch");
  if (!box || !input) return;
  const q = input.value.trim().toLocaleLowerCase("fa");
  const seen = new Set();
  const rows = [];
  Object.keys(S).forEach((k) => { const s = S[k]; const hay = (s.fa + " " + (s.en || "") + " " + (systems[s.sys] || "")).toLocaleLowerCase("fa"); if (!q || q.split(/\s+/).every((w) => hay.includes(w))) rows.push({ key: k, label: s.fa, sys: systems[s.sys] || "ساختار" }); });
  if (q && !rows.length) {
    const r2 = []; Object.keys(S).forEach((k) => { const s = S[k]; const hay = ((s.d || "") + " " + (s.f || "")).toLocaleLowerCase("fa"); if ((s.fa + " " + (s.en || "") + " " + (systems[s.sys] || "")).toLocaleLowerCase("fa").includes(q) || hay.includes(q)) { if (!r2.includes(k)) r2.push(k); } });
    r2.forEach((k) => { const s = S[k]; rows.push({ key: k, label: s.fa, sys: systems[s.sys] || "ساختار" }); });
  }
  box.replaceChildren();
  rows.forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = r.label + " · " + r.sys;
    b.dataset.key = r.key;
    b.addEventListener("click", () => { currentKey = r.key; selectStructure(r.key); });
    box.append(b);
  });
  if (!rows.length) { const p = document.createElement("p"); p.className = "structure-empty"; p.textContent = "ساختاری با این نام پیدا نشد."; box.append(p); }
}
const searchInput = $("#structureSearch");
if (searchInput) {
  let t = null;
  searchInput.addEventListener("input", () => { clearTimeout(t); t = setTimeout(renderList, 90); });
  renderList();
}

/* ---------- Keyboard + camera controls ---------- */
function rotateCamera(dAz, dPol) {
  if (!camera || !controls) return;
  const off = camera.position.clone().sub(controls.target);
  const sph = new THREE.Spherical().setFromVector3(off);
  sph.theta += dAz;
  sph.phi = Math.min(Math.PI * 0.92, Math.max(0.2, sph.phi + dPol));
  off.setFromSpherical(sph);
  camera.position.copy(controls.target).add(off);
  controls.update();
}
function zoomCamera(factor) {
  if (!camera || !controls) return;
  const off = camera.position.clone().sub(controls.target);
  const len = Math.min(7.6, Math.max(2.2, off.length() * factor));
  off.setLength(len);
  camera.position.copy(controls.target).add(off);
  controls.update();
}

/* ---------- Model loading ---------- */
function cleanup() {
  if (frameId) cancelAnimationFrame(frameId);
  if (controls) controls.dispose();
  if (renderer) { renderer.dispose(); renderer.domElement.remove(); }
  renderer = scene = camera = controls = anatomyRoot = null;
  clearHighlight();
}
async function loadAnatomy() {
  if (loading) return;
  loading = true;
  if ($("#viewerFallback")) $("#viewerFallback").hidden = true;
  if ($("#viewerLoading")) $("#viewerLoading").hidden = false;
  cleanup();
  try {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(root.dataset.theme === "light" ? 0xdcebe8 : 0x122c3b);
    const width = Math.max(1, stage.clientWidth), height = Math.max(1, stage.clientHeight);
    camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(0, 1.15, 4.5);
    const small = window.matchMedia("(max-width: 700px)").matches;
    renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: false, powerPreference: small ? "low-power" : "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.2 : 1.6));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.setAttribute("aria-label", "مدل تعاملی سه‌بعدی آناتومی بدن انسان؛ با کلیدهای جهت‌نما بچرخانید و با بهلاوه و منها بزرگ‌نمایی کنید");
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.tabIndex = 0;
    stage.prepend(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xd8f5ef, 0x314454, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x63e0c1, 1.5); rim.position.set(-4, 2, -3); scene.add(rim);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = !reduceMotion;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.1;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.enablePan = false;
    controls.update();

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(MODEL_URL, (ev) => { if (ev.total) setStatus("دریافت مدل: " + Math.round((ev.loaded / ev.total) * 100) + "٪"); });
    anatomyRoot = gltf.scene;
    scene.add(anatomyRoot);

    const classify = (name) => {
      const n = name.toLowerCase().replaceAll("_", " ");
      if (/skin|epiderm|dermis/.test(n)) return "skin";
      if (/bone|skeleton|skull|femur|tibia|fibula|humer|vertebr|rib|pelvis|patella/.test(n)) return "bone";
      if (/muscl/.test(n)) return "muscle";
      if (/arter|aorta/.test(n)) return "artery";
      if (/vein|venous/.test(n)) return "vein";
      if (/nerve|neural|spinal cord/.test(n)) return "nerve";
      if (/heart|cardiac/.test(n)) return "heart";
      if (/liver/.test(n)) return "liver";
      if (/lung|pulmon/.test(n)) return "lung";
      if (/brain|cerebr/.test(n)) return "brain";
      if (/kidney|renal/.test(n)) return "kidney";
      if (/cartilage/.test(n)) return "cartilage";
      if (/tendon|ligament/.test(n)) return "tendon";
      return "default";
    };
    anatomyRoot.traverse((object) => {
      if (!object.isMesh || !object.material) return;
      let node = object, category = "default";
      while (node) { const c = classify(node.name || ""); if (c !== "default") { category = c; break; } node = node.parent; }
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      const tinted = mats.map((mat) => { const copy = mat.clone(); if (copy.color) copy.color.setHex(PALETTE[category]); if (copy.emissive) copy.emissive.setHex(0x000000); copy.roughness = Math.max(copy.roughness == null ? 0.65 : copy.roughness, 0.48); copy.metalness = Math.min(copy.metalness || 0, 0.08); copy.needsUpdate = true; return copy; });
      object.material = Array.isArray(object.material) ? tinted : tinted[0];
    });
    updateLayers();
    if ($("#viewerLoading")) $("#viewerLoading").hidden = true;
    setStatus("مدل سه‌بعدی آماده است • روی هر بخش بزن یا از فهرست انتخاب کن");

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    renderer.domElement.addEventListener("click", (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(anatomyRoot, true).find((i) => i.object.isMesh && i.object.visible);
      if (!hit) return;
      let node = hit.object, key = "";
      while (node && node !== anatomyRoot && !key) {
        const n = String(node.name || "");
        const cand = [{ key: n }, splitKey(n)];
        for (const c of cand) {
          if (!c || !c.base) continue;
          if (S[c.base]) { key = c.base + (c.side ? "_" + c.side : ""); break; }
        }
        const logical = n.toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (!key && S[logical]) key = logical;
        if (!key && S[logical.replace(/_[lr]$/, "")]) key = logical.replace(/_[lr]$/, "") + (logical.match(/_[lr]$/) ? logical.slice(-2) : "");
        node = node.parent;
      }
      if (!key) {
        const raw = hit.object.name || "selected_part";
        const nk = Object.keys(S).find((k) => normalizePartName(raw).includes(normalizePartName(k)) || normalizePartName(k).includes(normalizePartName(raw)));
        key = nk || raw;
      }
      currentKey = key;
      selectStructure(key);
    });

    renderer.domElement.addEventListener("keydown", (e) => {
      const step = 0.12;
      const map = { ArrowLeft: () => rotateCamera(-step, 0), ArrowRight: () => rotateCamera(step, 0), ArrowUp: () => rotateCamera(0, -step), ArrowDown: () => rotateCamera(0, step), "+": () => zoomCamera(0.9), "=": () => zoomCamera(0.9), "-": () => zoomCamera(1.1), _: () => zoomCamera(1.1), r: () => resetView(), R: () => resetView() };
      const fn = map[e.key];
      if (fn) { e.preventDefault(); fn(); }
    });

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      updateLabel();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => { if (!renderer || !camera) return; const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); };
    if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(stage); else window.addEventListener("resize", onResize, { passive: true });

    // Deep link: ?part=key or #part=key
    const params = new URLSearchParams(location.search);
    const hashPart = (location.hash.match(/part=([^&]+)/) || [])[1];
    const wanted = params.get("part") || (hashPart ? decodeURIComponent(hashPart) : "");
    if (wanted) { currentKey = wanted; selectStructure(wanted); }
  } catch (error) {
    console.error("BioAtlas 3D model error:", error);
    cleanup();
    if ($("#viewerLoading")) $("#viewerLoading").hidden = true;
    if ($("#viewerFallback")) $("#viewerFallback").hidden = false;
    setStatus("بارگذاری مدل با مشکل روبه‌رو شد");
  } finally { loading = false; }
}
function resetView() {
  if (!camera || !controls) return;
  camera.position.set(0, 1.15, 4.5);
  controls.target.set(0, 0.95, 0);
  controls.update();
}

/* ---------- Wire up ---------- */
$$("[data-layer]").forEach((input) => input.addEventListener("change", updateLayers));
if ($("#resetView")) $("#resetView").addEventListener("click", resetView);
if ($("#fullscreenView")) $("#fullscreenView").addEventListener("click", async () => {
  try { if (!document.fullscreenElement) await stage.requestFullscreen(); else await document.exitFullscreen(); } catch (e) { /* ignore */ }
});
if ($("#retryModel")) $("#retryModel").addEventListener("click", loadAnatomy);
window.addEventListener("bio:pick", (e) => { const key = e.detail && e.detail.key; if (!key) return; currentKey = key; selectStructure(key); });
window.addEventListener("beforeunload", cleanup);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { if ("requestIdleCallback" in window) requestIdleCallback(loadAnatomy, { timeout: 1200 }); else setTimeout(loadAnatomy, 300); });
else if ("requestIdleCallback" in window) requestIdleCallback(loadAnatomy, { timeout: 1200 }); else setTimeout(loadAnatomy, 300);
