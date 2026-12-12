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
      const objectName = (object.name || "").toLowerCase();
      if (/penis|genital|scrot|testis|testicle|reproductive|external genital/.test(objectName)) object.visible = false;
    });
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

    const detailCatalog = [
      [/skull|cranium/,"جمجمه","استخوان‌بندی","جمجمه از استخوان‌هایی تشکیل شده که از مغز محافظت می‌کنند و چارچوب صورت را می‌سازند.",["از مغز در برابر ضربه محافظت می‌کند.","استخوان‌های جمجمه در بیشتر بخش‌ها با درزهای محکم به هم متصل‌اند."]],
      [/vertebr|spine|spinal column/,"ستون مهره‌ها","استخوان‌بندی","ستون مهره‌ها محور نگهدارندهٔ تنه است و از مهره‌هایی تشکیل می‌شود که طناب نخاعی را محافظت می‌کنند.",["در حفظ وضعیت بدن نقش دارد.","به خم‌شدن و چرخش تنه کمک می‌کند."]],
      [/rib|sternum/,"قفسهٔ سینه","استخوان‌بندی","دنده‌ها و جناغ، قفسهٔ سینه را می‌سازند و از قلب و شش‌ها محافظت می‌کنند.",["حرکت قفسهٔ سینه در تنفس نقش دارد.","بیشتر دنده‌ها از راه غضروف به جناغ متصل می‌شوند."]],
      [/pelvis|hip bone/,"لگن","استخوان‌بندی","لگن حلقه‌ای استخوانی در پایین تنه است که وزن بالاتنه را منتقل و از اندام‌های درون لگن محافظت می‌کند.",["مفصل ران در دو سوی لگن قرار دارد.","از استخوان‌های لگنی و استخوان خاجی تشکیل می‌شود."]],
      [/femur/,"استخوان ران","استخوان‌بندی","استخوان ران، استخوان بلند بخش بالایی پا است و در مفصل ران و زانو شرکت می‌کند.",["از استخوان‌های بسیار محکم بدن است.","عضلات زیادی به آن متصل می‌شوند."]],
      [/tibia/,"درشت‌نی","استخوان‌بندی","درشت‌نی استخوان بزرگ‌تر ساق پا است و بخش مهمی از وزن بدن را تحمل می‌کند.",["در سمت داخلی ساق قرار دارد.","در تشکیل مفصل زانو و مچ پا مشارکت دارد."]],
      [/fibula/,"نازک‌نی","استخوان‌بندی","نازک‌نی در سمت خارجی ساق قرار دارد و به پایداری مچ پا و اتصال عضلات کمک می‌کند.",["نسبت به درشت‌نی بار وزنی کمتری تحمل می‌کند.","در کنار درشت‌نی قرار گرفته است."]],
      [/humerus/,"استخوان بازو","استخوان‌بندی","استخوان بازو بین شانه و آرنج قرار دارد و در حرکت اندام فوقانی نقش دارد.",["در مفصل شانه و آرنج شرکت می‌کند.","عضلات متعددی به آن متصل‌اند."]],
      [/radius/,"زند زبرین","استخوان‌بندی","یکی از دو استخوان ساعد است که در سمت شست قرار دارد و در چرخش ساعد مشارکت می‌کند.",["در حرکت چرخشی کف دست نقش دارد.","در مفصل مچ دست شرکت می‌کند."]],
      [/ulna/,"زند زیرین","استخوان‌بندی","یکی از دو استخوان ساعد است و در تشکیل مفصل آرنج نقش مهمی دارد.",["در سمت انگشت کوچک قرار دارد.","با استخوان بازو مفصل می‌شود."]],
      [/patella/,"کشکک زانو","استخوان‌بندی","کشکک استخوان کوچکی در جلوی زانو است که از مفصل محافظت می‌کند و بازده مکانیکی عضلهٔ چهارسر را افزایش می‌دهد.",["درون زردپی عضلهٔ چهارسر قرار دارد.","به باز و صاف‌شدن زانو کمک می‌کند."]],
      [/heart|cardiac/,"قلب","دستگاه گردش خون","قلب اندامی عضلانی و توخالی است که با انقباض منظم، خون را در رگ‌ها به جریان می‌اندازد.",["چهار حفره دارد: دو دهلیز و دو بطن.","دریچه‌ها از برگشت خون جلوگیری می‌کنند."]],
      [/lung|pulmon/,"شش‌ها","دستگاه تنفس","شش‌ها اندام‌های اصلی تبادل گاز هستند. در کیسه‌های هوایی، اکسیژن وارد خون و کربن‌دی‌اکسید از خون خارج می‌شود.",["شش راست معمولاً سه لوب دارد.","شش چپ به دلیل جایگاه قلب کمی کوچک‌تر است."]],
      [/brain|cerebr/,"مغز","دستگاه عصبی","مغز مرکز اصلی پردازش اطلاعات عصبی است و در حرکت، حافظه، یادگیری و تنظیم فعالیت‌های بدن نقش دارد.",["مخ، مخچه و ساقهٔ مغز از بخش‌های مهم آن هستند.","از راه نخاع و اعصاب با بدن ارتباط دارد."]],
      [/liver/,"کبد","دستگاه گوارش","کبد در سوخت‌وساز مواد غذایی، ذخیرهٔ انرژی و ساخت صفرا نقش دارد.",["در تنظیم مواد موجود در خون نقش دارد.","صفرا به هضم چربی‌ها کمک می‌کند."]],
      [/kidney|renal/,"کلیه","دستگاه دفع","کلیه‌ها خون را پالایش می‌کنند و با ساخت ادرار به تنظیم آب و نمک‌های بدن کمک می‌کنند.",["واحد ساختاری و عملکردی کلیه نفرون است.","کلیه‌ها در دو سوی ستون مهره‌ها قرار دارند."]],
      [/stomach|gastric/,"معده","دستگاه گوارش","معده غذا را موقتاً نگه می‌دارد، با حرکات عضلانی مخلوط می‌کند و با شیرهٔ معده به گوارش آن کمک می‌کند.",["محیط اسیدی معده در گوارش پروتئین‌ها نقش دارد.","غذا به‌تدریج وارد رودهٔ باریک می‌شود."]],
      [/intestin|colon|bowel/,"روده‌ها","دستگاه گوارش","رودهٔ باریک بخش عمدهٔ جذب مواد غذایی را انجام می‌دهد و رودهٔ بزرگ در جذب آب نقش دارد.",["رودهٔ باریک شامل دوازدهه، تهی‌روده و درازروده است.","میکروارگانیسم‌های مفید در رودهٔ بزرگ زندگی می‌کنند."]],
      [/muscl|biceps|triceps|deltoid|quadriceps|gluteal/,"عضلهٔ اسکلتی","دستگاه حرکتی","عضلات اسکلتی با انقباض و از راه زردپی‌ها به استخوان نیرو وارد می‌کنند و حرکت ارادی را ممکن می‌سازند.",["برای انقباض به انرژی شیمیایی سلول نیاز دارند.","بسیاری از عضلات به صورت گروه‌های هماهنگ کار می‌کنند."]],
      [/arter|aorta/,"سرخرگ","دستگاه گردش خون","سرخرگ‌ها خون را از قلب به سوی اندام‌ها می‌برند. دیوارهٔ آن‌ها نسبتاً ضخیم و کشسان است.",["همهٔ سرخرگ‌ها خون پر اکسیژن حمل نمی‌کنند؛ سرخرگ ششی استثناست.","سرخرگ‌ها به شاخه‌های باریک‌تر تقسیم می‌شوند."]],
      [/vein|venous/,"سیاهرگ","دستگاه گردش خون","سیاهرگ‌ها خون را از بافت‌ها به قلب بازمی‌گردانند. بسیاری از آن‌ها دریچه‌هایی دارند.",["همهٔ سیاهرگ‌ها خون کم‌اکسیژن ندارند؛ سیاهرگ‌های ششی استثنا هستند.","حرکت عضلات به بازگشت خون کمک می‌کند."]],
      [/nerve|neural|spinal cord/,"عصب","دستگاه عصبی","عصب دسته‌ای از رشته‌های عصبی است که پیام‌ها را میان دستگاه عصبی مرکزی و اندام‌های بدن منتقل می‌کند.",["برخی پیام‌ها حسی و برخی حرکتی‌اند.","نخاع بخشی از دستگاه عصبی مرکزی است."]],
      [/cartilage/,"غضروف","بافت همبند","غضروف بافت همبند انعطاف‌پذیری است که در سطح مفصل‌ها، بینی، گوش و بخش‌هایی از دستگاه تنفس دیده می‌شود.",["غضروف مفصلی اصطکاک را کاهش می‌دهد.","غضروف رگ خونی مستقیم ندارد."]],
      [/tendon/,"زردپی (تاندون)","دستگاه حرکتی","زردپی بافت همبند محکمی است که معمولاً عضله را به استخوان متصل می‌کند.",["زردپی با رباط تفاوت دارد.","نیروی عضله را به استخوان منتقل می‌کند."]],
      [/ligament/,"رباط","دستگاه حرکتی","رباط معمولاً استخوان را به استخوان متصل می‌کند و به پایداری مفصل کمک می‌کند.",["رباط صلیبی و جانبی از رباط‌های مهم زانو هستند.","کشیدگی رباط می‌تواند باعث پیچ‌خوردگی مفصل شود."]],
      [/skin|epiderm|dermis/,"پوست","دستگاه پوششی","پوست پوشش بیرونی بدن است و از بدن در برابر عوامل محیطی محافظت می‌کند؛ همچنین در تنظیم دما و دریافت محرک‌های حسی نقش دارد.",["پوست از روپوست و درم تشکیل شده است.","غدد عرق و گیرنده‌های حسی در پوست وجود دارند."]]
    ];
    let selectedMesh = null, oldGlow = [];
    function inspectMesh(mesh) {
      if (selectedMesh) {
        const previous = Array.isArray(selectedMesh.material) ? selectedMesh.material : [selectedMesh.material];
        previous.forEach((mat, i) => { if (mat.emissive) mat.emissive.setHex(oldGlow[i] || 0); });
      }
      selectedMesh = mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      oldGlow = mats.map(mat => mat.emissive ? mat.emissive.getHex() : 0);
      mats.forEach(mat => { if (mat.emissive) mat.emissive.setHex(0x20bfa9); });
      let node = mesh, names = [];
      while (node && node !== anatomyRoot) { if (node.name) names.push(node.name.replaceAll("_", " ")); node = node.parent; }
      const rawName = names.join(" / ");
      const info = detailCatalog.find(item => item[0].test(rawName));
      $("#detailTitle").textContent = info ? info[1] : (names[0] || "ساختار آناتومیکی");
      $("#detailDescription").textContent = info ? info[3] : "این بخش یکی از اجزای مدل آناتومی بدن است. با روشن و خاموش کردن لایه‌ها و چرخاندن مدل، جایگاه و ارتباط آن را با ساختارهای اطراف بررسی کن.";
      const facts = $("#detailFacts");
      facts.replaceChildren();
      const rows = [["دسته‌بندی", info ? info[2] : "مدل سه‌بعدی"], ...(info ? info[4].map((v,i)=>[i ? "نکتهٔ تکمیلی" : "نکتهٔ آموزشی",v]) : [["راهنمای بررسی","مدل را بچرخان و لایه‌های دیگر را نیز امتحان کن."]])];
      rows.forEach(([label,value]) => { const row=document.createElement("div"), b=document.createElement("b"), span=document.createElement("span"); b.textContent=label; span.textContent=value; row.append(b,span); facts.append(row); });
      setStatus("ساختار انتخاب‌شده: " + (rawName || "بخش آناتومی"));
    }
    const bounds = new THREE.Box3().setFromObject(anatomyRoot);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const coverShape = new THREE.Shape();
    const coverW = size.x * 0.19, coverH = size.y * 0.105;
    coverShape.moveTo(-coverW*.42, coverH*.5); coverShape.lineTo(coverW*.42, coverH*.5);
    coverShape.lineTo(coverW*.29, -coverH*.5); coverShape.lineTo(-coverW*.29, -coverH*.5); coverShape.closePath();
    const modestyCover = new THREE.Mesh(new THREE.ShapeGeometry(coverShape), new THREE.MeshBasicMaterial({color: root.dataset.theme === "light" ? 0x285e62 : 0x173f4a, side: THREE.DoubleSide, depthTest: true}));
    modestyCover.name = "educational-modesty-cover";
    modestyCover.position.set(center.x, bounds.min.y + size.y*.445, bounds.max.z + size.z*.012);
    modestyCover.renderOrder = 20;
    anatomyRoot.add(modestyCover);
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
      if (hit) inspectMesh(hit.object);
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
