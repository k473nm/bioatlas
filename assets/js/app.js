import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
let renderer, scene, camera, controls, anatomyRoot, frameId, resizeObserver, resizeHandler;
let loading = false;
const themeButton = $("#themeToggle");
const menuButton = $("#menuToggle");
const nav = $("#mainNav");

function setTheme(theme) {
  root.dataset.theme = theme;
  if (scene) scene.background = new THREE.Color(theme === "light" ? 0xdcebe8 : 0x122c3b);
  const light = theme === "light";
  $(".theme-icon").textContent = light ? "☾" : "☼";
  $(".theme-label").textContent = light ? "حالت تاریک" : "حالت روشن";
  $('meta[name="theme-color"]').content = light ? "#f4f8f7" : "#08131d";
  try { localStorage.setItem("bioatlas-theme", theme); } catch {}
}
let theme = "dark";
try { theme = localStorage.getItem("bioatlas-theme") || "dark"; } catch {}
setTheme(theme);
themeButton.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
});
$$(".main-nav a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "باز کردن منو");
}));

const partContent = {
  cartilage: ["۰۱ / ۰۴", "غضروف مفصلی", "لایه‌ای از بافت همبند صاف و انعطاف‌پذیر است که سطح انتهایی استخوان‌ها را در بسیاری از مفصل‌های متحرک می‌پوشاند. غضروف، اصطکاک را کاهش می‌دهد و فشار واردشده را پخش می‌کند.", "غضروف مفصلی رگ خونی مستقیم ندارد و مواد غذایی را عمدتاً از مایع مفصلی دریافت می‌کند."],
  ligament: ["۰۲ / ۰۴", "رباط", "رباط نوار یا دسته‌ای از بافت همبند متراکم است که معمولاً استخوان را به استخوان متصل می‌کند. رباط‌ها به هدایت حرکت و محدودکردن حرکت بیش از اندازه مفصل کمک می‌کنند.", "رباط با زردپی (تاندون) فرق دارد؛ زردپی معمولاً عضله را به استخوان متصل می‌کند."],
  capsule: ["۰۳ / ۰۴", "کپسول مفصلی", "کپسول مفصلی مانند پوششی پیرامون فضای مفصل زلاله‌ای قرار می‌گیرد. لایه بیرونی آن از بافت همبند محکم تشکیل شده و لایه درونی آن غشای زلاله‌ای است.", "کپسول به نگهداری و پایداری مفصل کمک می‌کند و فضای مفصلی را در بر می‌گیرد."],
  fluid: ["۰۴ / ۰۴", "مایع مفصلی", "مایع زلاله‌ای درون حفره مفصل زلاله‌ای قرار دارد. این مایع به روان‌سازی سطوح مفصلی کمک می‌کند و در تغذیه غضروف مفصلی نقش دارد.", "مایع مفصلی اصطکاک را کم می‌کند؛ اما به معنی حذف کامل اصطکاک نیست."]
};
$$(".part-tab").forEach(button => button.addEventListener("click", () => {
  $$(".part-tab").forEach(tab => {
    const active = tab === button;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  const part = partContent[button.dataset.part];
  $("#partIndex").textContent = part[0];
  $("#partTitle").textContent = part[1];
  $("#partText").textContent = part[2];
  $("#partFact").textContent = part[3];
}));

const modelUrl = "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";

function setStatus(message) { $("#modelStatus").textContent = message; }
function cleanup() {
  if (frameId) cancelAnimationFrame(frameId);
  if (resizeObserver) resizeObserver.disconnect();
  if (resizeHandler) {
    window.removeEventListener("resize", resizeHandler);
    resizeHandler = null;
  }
  if (controls) controls.dispose();
  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
  }
  renderer = scene = camera = controls = anatomyRoot = null;
}
function updateLayers() {
  if (!anatomyRoot) return;
  $$("[data-layer]").forEach(input => {
    const layer = anatomyRoot.getObjectByName(input.dataset.layer);
    if (layer) layer.visible = input.checked;
  });
}
async function loadAnatomy() {
  if (loading) return;
  loading = true;
  $("#viewerFallback").hidden = true;
  $("#viewerLoading").hidden = false;
  cleanup();
  const stage = $("#viewerStage");
  try {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(root.dataset.theme === "light" ? 0xdcebe8 : 0x122c3b);
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(0, 1.15, 4.5);
    const isSmallScreen = window.matchMedia("(max-width: 700px)").matches;
    renderer = new THREE.WebGLRenderer({
      antialias: !isSmallScreen,
      alpha: false,
      powerPreference: isSmallScreen ? "low-power" : "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.2 : 1.6));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.setAttribute("aria-label", "مدل تعاملی سه‌بعدی آناتومی بدن انسان");
    renderer.domElement.setAttribute("role", "img");
    stage.prepend(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xd8f5ef, 0x314454, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x63e0c1, 1.5);
    rim.position.set(-4, 2, -3);
    scene.add(rim);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = true;
    controls.dampingFactor = .065;
    controls.minDistance = 2.1;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI * .94;
    controls.enablePan = false;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(modelUrl, event => {
      if (event.total) setStatus("دریافت مدل: " + Math.round(event.loaded / event.total * 100) + "٪");
    });
    anatomyRoot = gltf.scene;
    scene.add(anatomyRoot);
    const anatomyPalette = {
      skin: 0xd99b7c, bone: 0xe9dfc4, muscle: 0xb94f5b,
      artery: 0xd94e58, vein: 0x477fc7, nerve: 0xe5c65d,
      heart: 0xb83f50, liver: 0x8d5948, lung: 0xc97883,
      brain: 0xd99aa8, kidney: 0x9b5263, cartilage: 0x79c6b3,
      tendon: 0xd7c8a4, default: 0x91b8bd
    };
    const classifyPart = name => {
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
    anatomyRoot.traverse(object => {
      if (!object.isMesh || !object.material) return;
      let node = object, category = "default";
      while (node) {
        const candidate = classifyPart(node.name || "");
        if (candidate !== "default") { category = candidate; break; }
        node = node.parent;
      }
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const tinted = materials.map(material => {
        const copy = material.clone();
        if (copy.color) copy.color.setHex(anatomyPalette[category]);
        copy.roughness = Math.max(copy.roughness ?? 0.65, 0.48);
        copy.metalness = Math.min(copy.metalness ?? 0, 0.08);
        copy.needsUpdate = true;
        return copy;
      });
      object.material = Array.isArray(object.material) ? tinted : tinted[0];
    });
    updateLayers();
    $("#viewerLoading").hidden = true;
    setStatus("مدل سه‌بعدی آماده است • برای انتخاب ساختار روی مدل کلیک کن");

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    renderer.domElement.addEventListener("click", event => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(anatomyRoot, true).find(item => item.object.isMesh);
      if (hit) setStatus("ساختار انتخاب‌شده: " + (hit.object.name || "بخش آناتومی").replaceAll("_", " "));
    });
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    resizeHandler = () => {
      if (!renderer || !camera) return;
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resizeHandler);
      resizeObserver.observe(stage);
    } else {
      window.addEventListener("resize", resizeHandler, { passive: true });
    }
  } catch (error) {
    console.error("BioAtlas 3D model error:", error);
    cleanup();
    $("#viewerLoading").hidden = true;
    $("#viewerFallback").hidden = false;
    setStatus("بارگذاری مدل با مشکل روبه‌رو شد");
  } finally {
    loading = false;
  }
}
if ($("#viewerStage")) {
$$("[data-layer]").forEach(input => input.addEventListener("change", updateLayers));
$("#resetView").addEventListener("click", () => {
  if (!camera || !controls) return;
  camera.position.set(0, 1.15, 4.5);
  controls.target.set(0, .95, 0);
  controls.update();
});
$("#fullscreenView").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await $("#viewerStage").requestFullscreen();
    else await document.exitFullscreen();
  } catch (error) { console.warn("Fullscreen unavailable", error); }
});
$("#retryModel").addEventListener("click", loadAnatomy);
if ("requestIdleCallback" in window) requestIdleCallback(loadAnatomy, { timeout: 1200 });
else window.addEventListener("load", loadAnatomy, { once: true });
}
window.addEventListener("beforeunload", cleanup);
