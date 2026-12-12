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

const anatomyCatalog=[{"key":"ankle_l","label":"مچ پا چپ","system":"joints","category":"Musculoskeletal"},{"key":"ankle_r","label":"مچ پا راست","system":"joints","category":"Musculoskeletal"},{"key":"elbow_l","label":"آرنج چپ","system":"joints","category":"Musculoskeletal"},{"key":"elbow_r","label":"آرنج راست","system":"joints","category":"Musculoskeletal"},{"key":"hip_l","label":"مفصل ران چپ","system":"joints","category":"Musculoskeletal"},{"key":"hip_r","label":"مفصل ران راست","system":"joints","category":"Musculoskeletal"},{"key":"knee_l","label":"زانو چپ","system":"joints","category":"Musculoskeletal"},{"key":"knee_r","label":"زانو راست","system":"joints","category":"Musculoskeletal"},{"key":"shoulder_l","label":"شانه چپ","system":"joints","category":"Musculoskeletal"},{"key":"shoulder_r","label":"شانه راست","system":"joints","category":"Musculoskeletal"},{"key":"wrist_l","label":"مچ دست چپ","system":"joints","category":"Musculoskeletal"},{"key":"wrist_r","label":"مچ دست راست","system":"joints","category":"Musculoskeletal"},{"key":"abdominal_muscles","label":"عضلات شکم","system":"muscles","category":"Musculoskeletal"},{"key":"back_muscles_l","label":"عضلات پشت چپ","system":"muscles","category":"Musculoskeletal"},{"key":"back_muscles_r","label":"عضلات پشت راست","system":"muscles","category":"Musculoskeletal"},{"key":"calf_l","label":"عضلات ساق چپ","system":"muscles","category":"Musculoskeletal"},{"key":"calf_r","label":"عضلات ساق راست","system":"muscles","category":"Musculoskeletal"},{"key":"chest_muscles_l","label":"عضلات سینه چپ","system":"muscles","category":"Musculoskeletal"},{"key":"chest_muscles_r","label":"عضلات سینه راست","system":"muscles","category":"Musculoskeletal"},{"key":"deltoid_l","label":"عضله دلتوئید چپ","system":"muscles","category":"Musculoskeletal"},{"key":"deltoid_r","label":"عضله دلتوئید راست","system":"muscles","category":"Musculoskeletal"},{"key":"diaphragm","label":"دیافراگم","system":"muscles","category":"Respiratory"},{"key":"foot_muscles_l","label":"عضلات پا چپ","system":"muscles","category":"Musculoskeletal"},{"key":"foot_muscles_r","label":"عضلات پا راست","system":"muscles","category":"Musculoskeletal"},{"key":"forearm_muscles_l","label":"عضلات ساعد چپ","system":"muscles","category":"Musculoskeletal"},{"key":"forearm_muscles_r","label":"عضلات ساعد راست","system":"muscles","category":"Musculoskeletal"},{"key":"gluteal_l","label":"عضلات سرینی چپ","system":"muscles","category":"Musculoskeletal"},{"key":"gluteal_r","label":"عضلات سرینی راست","system":"muscles","category":"Musculoskeletal"},{"key":"hamstrings_l","label":"عضلات پشت ران چپ","system":"muscles","category":"Musculoskeletal"},{"key":"hamstrings_r","label":"عضلات پشت ران راست","system":"muscles","category":"Musculoskeletal"},{"key":"hand_muscles_l","label":"عضلات دست چپ","system":"muscles","category":"Musculoskeletal"},{"key":"hand_muscles_r","label":"عضلات دست راست","system":"muscles","category":"Musculoskeletal"},{"key":"iliopsoas_l","label":"عضله ایلیوپسواس چپ","system":"muscles","category":"Musculoskeletal"},{"key":"iliopsoas_r","label":"عضله ایلیوپسواس راست","system":"muscles","category":"Musculoskeletal"},{"key":"adductors_l","label":"عضلات نزدیک‌کننده ران چپ","system":"muscles","category":"Musculoskeletal"},{"key":"adductors_r","label":"عضلات نزدیک‌کننده ران راست","system":"muscles","category":"Musculoskeletal"},{"key":"intercostals_l","label":"عضلات بین‌دنده‌ای چپ","system":"muscles","category":"Respiratory"},{"key":"intercostals_r","label":"عضلات بین‌دنده‌ای راست","system":"muscles","category":"Respiratory"},{"key":"neck_muscles_l","label":"عضلات گردن چپ","system":"muscles","category":"Musculoskeletal"},{"key":"neck_muscles_r","label":"عضلات گردن راست","system":"muscles","category":"Musculoskeletal"},{"key":"pelvic_floor","label":"کف لگن","system":"muscles","category":"Renal / Urinary"},{"key":"quadriceps_l","label":"عضلات چهارسر ران چپ","system":"muscles","category":"Musculoskeletal"},{"key":"quadriceps_r","label":"عضلات چهارسر ران راست","system":"muscles","category":"Musculoskeletal"},{"key":"rotator_cuff_l","label":"عضلات چرخاننده شانه چپ","system":"muscles","category":"Musculoskeletal"},{"key":"rotator_cuff_r","label":"عضلات چرخاننده شانه راست","system":"muscles","category":"Musculoskeletal"},{"key":"shin_muscles_l","label":"عضلات جلوی ساق چپ","system":"muscles","category":"Musculoskeletal"},{"key":"shin_muscles_r","label":"عضلات جلوی ساق راست","system":"muscles","category":"Musculoskeletal"},{"key":"shoulder_muscles_l","label":"عضلات کمربند شانه‌ای چپ","system":"muscles","category":"Musculoskeletal"},{"key":"shoulder_muscles_r","label":"عضلات کمربند شانه‌ای راست","system":"muscles","category":"Musculoskeletal"},{"key":"trapezius_l","label":"عضله ذوزنقه‌ای چپ","system":"muscles","category":"Musculoskeletal"},{"key":"trapezius_r","label":"عضله ذوزنقه‌ای راست","system":"muscles","category":"Musculoskeletal"},{"key":"upper_arm_muscles_l","label":"عضلات بازو چپ","system":"muscles","category":"Musculoskeletal"},{"key":"upper_arm_muscles_r","label":"عضلات بازو راست","system":"muscles","category":"Musculoskeletal"},{"key":"cranial_nerves","label":"اعصاب جمجمه‌ای","system":"nerves","category":"Neurological"},{"key":"spinal_cord","label":"نخاع","system":"nerves","category":"Neurological"},{"key":"adrenal_l","label":"غده فوق‌کلیوی چپ","system":"organs","category":"Endocrine"},{"key":"adrenal_r","label":"غده فوق‌کلیوی راست","system":"organs","category":"Endocrine"},{"key":"appendix","label":"آپاندیس","system":"organs","category":"Digestive"},{"key":"brain","label":"مغز","system":"organs","category":"Neurological"},{"key":"brainstem","label":"ساقه مغز","system":"organs","category":"Neurological"},{"key":"bronchi","label":"نایژه‌ها","system":"organs","category":"Respiratory"},{"key":"cerebellum","label":"مخچه","system":"organs","category":"Neurological"},{"key":"esophagus","label":"مری","system":"organs","category":"Digestive"},{"key":"eye_l","label":"چشم چپ","system":"organs","category":"Eye / Sensory"},{"key":"eye_r","label":"چشم راست","system":"organs","category":"Eye / Sensory"},{"key":"gallbladder","label":"کیسه صفرا","system":"organs","category":"Digestive"},{"key":"heart","label":"قلب","system":"organs","category":"Cardiovascular"},{"key":"kidney_l","label":"کلیه چپ","system":"organs","category":"Renal / Urinary"},{"key":"kidney_r","label":"کلیه راست","system":"organs","category":"Renal / Urinary"},{"key":"colon","label":"Large Intestine (Colon)","system":"organs","category":"Digestive"},{"key":"larynx","label":"Larynx (Voice Box)","system":"organs","category":"Respiratory"},{"key":"liver","label":"کبد","system":"organs","category":"Digestive"},{"key":"lung_l","label":"شش چپ","system":"organs","category":"Respiratory"},{"key":"lung_r","label":"شش راست","system":"organs","category":"Respiratory"},{"key":"reproductive","label":"Male Reproductive Organs","system":"organs","category":"Reproductive"},{"key":"pancreas","label":"لوزالمعده","system":"organs","category":"Endocrine"},{"key":"pharynx","label":"Pharynx (Throat)","system":"organs","category":"Oral / ENT"},{"key":"pituitary","label":"Pituitary Gland","system":"organs","category":"Endocrine"},{"key":"prostate","label":"Prostate","system":"organs","category":"Reproductive"},{"key":"salivary_glands","label":"Salivary Glands","system":"organs","category":"Oral / ENT"},{"key":"small_intestine","label":"روده باریک","system":"organs","category":"Digestive"},{"key":"spleen","label":"طحال","system":"organs","category":"Immune / Lymphatic"},{"key":"stomach","label":"معده","system":"organs","category":"Digestive"},{"key":"thymus","label":"Thymus","system":"organs","category":"Immune / Lymphatic"},{"key":"tongue","label":"Tongue","system":"organs","category":"Oral / ENT"},{"key":"trachea","label":"نای","system":"organs","category":"Respiratory"},{"key":"ureter_l","label":"Ureter (L) چپ","system":"organs","category":"Renal / Urinary"},{"key":"ureter_r","label":"Ureter (R) راست","system":"organs","category":"Renal / Urinary"},{"key":"bladder","label":"Urinary Bladder","system":"organs","category":"Renal / Urinary"},{"key":"spine_cervical","label":"Cervical Spine (Neck)","system":"skeleton","category":"Musculoskeletal"},{"key":"clavicle_l","label":"Collarbone (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"clavicle_r","label":"Collarbone (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"foot_l","label":"Foot (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"foot_r","label":"Foot (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"forearm_l","label":"Forearm Bones (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"forearm_r","label":"Forearm Bones (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"hand_l","label":"Hand (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"hand_r","label":"Hand (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"mandible","label":"Jaw (Mandible)","system":"skeleton","category":"Musculoskeletal"},{"key":"patella_l","label":"کشکک زانو چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"patella_r","label":"کشکک زانو راست","system":"skeleton","category":"Musculoskeletal"},{"key":"spine_lumbar","label":"Lumbar Spine (Lower Back)","system":"skeleton","category":"Musculoskeletal"},{"key":"pelvis","label":"لگن","system":"skeleton","category":"Musculoskeletal"},{"key":"ribs_l","label":"دنده‌ها چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"ribs_r","label":"دنده‌ها راست","system":"skeleton","category":"Musculoskeletal"},{"key":"lower_leg_l","label":"Shin Bones (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"lower_leg_r","label":"Shin Bones (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"scapula_l","label":"Shoulder Blade (L) چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"scapula_r","label":"Shoulder Blade (R) راست","system":"skeleton","category":"Musculoskeletal"},{"key":"skull","label":"جمجمه","system":"skeleton","category":"Musculoskeletal"},{"key":"sternum","label":"جناغ سینه","system":"skeleton","category":"Musculoskeletal"},{"key":"teeth","label":"Teeth & Gums","system":"skeleton","category":"Oral / ENT"},{"key":"femur_l","label":"استخوان ران چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"femur_r","label":"استخوان ران راست","system":"skeleton","category":"Musculoskeletal"},{"key":"spine_thoracic","label":"Thoracic Spine","system":"skeleton","category":"Musculoskeletal"},{"key":"humerus_l","label":"استخوان بازو چپ","system":"skeleton","category":"Musculoskeletal"},{"key":"humerus_r","label":"استخوان بازو راست","system":"skeleton","category":"Musculoskeletal"},{"key":"skin","label":"پوست","system":"skin","category":"Skin"},{"key":"aorta","label":"آئورت","system":"vessels","category":"Cardiovascular"},{"key":"arteries_abdomen","label":"Arteries — Abdomen","system":"vessels","category":"Cardiovascular"},{"key":"arteries_thorax","label":"Arteries — Chest","system":"vessels","category":"Cardiovascular"},{"key":"arteries_head","label":"Arteries — Head & Neck","system":"vessels","category":"Cardiovascular"},{"key":"arteries_arm_l","label":"Arteries — Left Arm چپ","system":"vessels","category":"Cardiovascular"},{"key":"arteries_leg_l","label":"Arteries — Left Leg چپ","system":"vessels","category":"Cardiovascular"},{"key":"arteries_pelvis","label":"Arteries — Pelvis","system":"vessels","category":"Cardiovascular"},{"key":"arteries_arm_r","label":"Arteries — Right Arm راست","system":"vessels","category":"Cardiovascular"},{"key":"arteries_leg_r","label":"Arteries — Right Leg راست","system":"vessels","category":"Cardiovascular"},{"key":"carotid_l","label":"Carotid Artery (L) چپ","system":"vessels","category":"Cardiovascular"},{"key":"carotid_r","label":"Carotid Artery (R) راست","system":"vessels","category":"Cardiovascular"},{"key":"coronary_arteries","label":"Coronary Arteries","system":"vessels","category":"Cardiovascular"},{"key":"vena_cava_inferior","label":"Inferior Vena Cava","system":"vessels","category":"Cardiovascular"},{"key":"pulmonary_vessels","label":"Pulmonary Vessels","system":"vessels","category":"Cardiovascular"},{"key":"vena_cava_superior","label":"Superior Vena Cava","system":"vessels","category":"Cardiovascular"},{"key":"veins_abdomen","label":"Veins — Abdomen","system":"vessels","category":"Cardiovascular"},{"key":"veins_thorax","label":"Veins — Chest","system":"vessels","category":"Cardiovascular"},{"key":"veins_arm_l","label":"Veins — Left Arm چپ","system":"vessels","category":"Cardiovascular"},{"key":"veins_leg_l","label":"Veins — Left Leg چپ","system":"vessels","category":"Cardiovascular"},{"key":"veins_pelvis","label":"Veins — Pelvis","system":"vessels","category":"Cardiovascular"},{"key":"veins_arm_r","label":"Veins — Right Arm راست","system":"vessels","category":"Cardiovascular"},{"key":"veins_leg_r","label":"Veins — Right Leg راست","system":"vessels","category":"Cardiovascular"}];
const anatomyInfo={"heart":["قلب اندامی ماهیچه‌ای است که خون را در دستگاه گردش خون به حرکت درمی‌آورد.","قلب چهار حفره دارد: دو دهلیز و دو بطن.","دریچه‌ها به یک‌طرفه ماندن جریان خون کمک می‌کنند."],"liver":["کبد در سوخت‌وساز مواد غذایی و پالایش بسیاری از مواد نقش دارد.","کبد صفرا تولید می‌کند که به گوارش چربی‌ها کمک می‌کند.","گلوکز اضافی می‌تواند به شکل گلیکوژن در کبد ذخیره شود."],"small_intestine":["روده باریک محل اصلی جذب مواد غذایی گوارش‌یافته است.","از دوازدهه، تهی‌روده و درازروده تشکیل می‌شود.","پرزها سطح جذب را افزایش می‌دهند."],"large_intestine":["روده بزرگ آب و برخی املاح را جذب می‌کند و در تشکیل مدفوع نقش دارد.","شامل بخش‌های صعودی، عرضی و نزولی است.","میکروارگانیسم‌های مفید در آن زندگی می‌کنند."],"stomach":["معده غذا را با حرکات ماهیچه‌ای و شیره معده مخلوط می‌کند.","اسید و آنزیم‌ها به آغاز گوارش پروتئین کمک می‌کنند.","غذا به‌تدریج وارد روده باریک می‌شود."],"brain":["مغز اطلاعات را پردازش و فعالیت‌هایی مانند حافظه، احساس و حرکت را هماهنگ می‌کند.","مخ، مخچه و ساقه مغز از بخش‌های مهم آن هستند.","مغز از طریق نخاع و اعصاب با بدن ارتباط دارد."],"lung":["شش‌ها محل تبادل اکسیژن و کربن‌دی‌اکسید هستند.","شش راست معمولاً سه لوب و شش چپ دو لوب دارد.","تبادل گازها در کیسه‌های هوایی انجام می‌شود."],"kidney":["کلیه خون را پالایش و در تنظیم آب و املاح بدن نقش دارد.","واحد عملکردی کلیه نفرون است.","کلیه در تنظیم فشار خون نیز نقش دارد."],"pancreas":["لوزالمعده در گوارش و تنظیم قند خون نقش دارد.","آنزیم‌های گوارشی آن به روده باریک ترشح می‌شوند.","انسولین و گلوکاگون را تولید می‌کند."],"spleen":["طحال در پالایش خون و فعالیت‌های ایمنی نقش دارد.","برخی سلول‌های خونی فرسوده را از گردش خارج می‌کند.","بخشی از دستگاه لنفاوی است."],"gallbladder":["کیسه صفرا صفرای ساخته‌شده در کبد را ذخیره می‌کند.","صفرا پس از ورود غذا به روده باریک می‌ریزد.","صفرا به گوارش چربی‌ها کمک می‌کند."],"trachea":["نای مجرای عبور هوا به سوی نایژه‌هاست.","حلقه‌های غضروفی دیواره آن را باز نگه می‌دارند.","مخاط و مژک‌ها به پاک‌سازی هوا کمک می‌کنند."],"aorta":["آئورت بزرگ‌ترین سرخرگ بدن است و خون را از قلب به گردش عمومی می‌برد.","شاخه‌های آن اندام‌های مختلف را خون‌رسانی می‌کنند.","دیواره کشسان آن فشار خون را تحمل می‌کند."],"skull":["جمجمه از مغز محافظت می‌کند و چارچوب استخوانی سر و صورت را می‌سازد.","استخوان‌های جمجمه با درزهای محکم به هم متصل‌اند.","فک پایین هنگام جویدن حرکت می‌کند."],"spinal_cord":["نخاع بخشی از دستگاه عصبی مرکزی است.","پیام‌ها را میان مغز و بدن منتقل می‌کند.","برخی پاسخ‌های بازتابی از طریق نخاع هماهنگ می‌شوند."]};
const systemFa={"joints":"مفصل‌ها","muscles":"عضلات","nerves":"اعصاب","organs":"اندام‌های داخلی","vessels":"رگ‌های خونی","skeleton":"اسکلت","skin":"پوست"};
const alias={lung_l:"شش چپ",lung_r:"شش راست",kidney_l:"کلیه چپ",kidney_r:"کلیه راست",eye_l:"چشم چپ",eye_r:"چشم راست",ankle_l:"مچ پای چپ",ankle_r:"مچ پای راست",elbow_l:"آرنج چپ",elbow_r:"آرنج راست",hip_l:"مفصل ران چپ",hip_r:"مفصل ران راست",knee_l:"زانو چپ",knee_r:"زانو راست",shoulder_l:"شانه چپ",shoulder_r:"شانه راست",wrist_l:"مچ دست چپ",wrist_r:"مچ دست راست"};
function normalizePartName(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function showPart(part){if(!part)return;const base=part.key.replace(/_[lr]$/,"");const facts=anatomyInfo[base];const system=systemFa[part.system]||part.category||"ساختار بدن";$("#detailTitle").textContent=alias[part.key]||part.label;$("#detailSystem").textContent=system;$("#detailDescription").textContent=facts?facts[0]:part.label+" بخشی از "+system+" است و در عملکرد طبیعی بدن نقش دارد.";const ul=$("#detailFacts");ul.replaceChildren();(facts?facts.slice(1):["این ساختار با بخش‌های دیگر بدن همکاری می‌کند.","گروه: "+system]).forEach((t,i)=>{const li=document.createElement("li");li.textContent=(i?"نکته تکمیلی: ":"نکته علمی: ")+t;ul.append(li);});setStatus("ساختار انتخاب‌شده: "+(alias[part.key]||part.label));}
function renderPartList(){const box=$("#structureResults");if(!box)return;const q=$("#structureSearch").value.trim().toLocaleLowerCase("fa");const found=anatomyCatalog.filter(p=>(p.label+" "+(alias[p.key]||"")+" "+p.category+" "+(systemFa[p.system]||"")).toLocaleLowerCase("fa").includes(q));box.replaceChildren();found.forEach(p=>{const b=document.createElement("button");b.type="button";b.textContent=(alias[p.key]||p.label)+" · "+(systemFa[p.system]||p.category);b.addEventListener("click",()=>showPart(p));box.append(b);});if(!found.length){const empty=document.createElement("p");empty.className="structure-empty";empty.textContent="ساختاری با این نام پیدا نشد.";box.append(empty);}}
$("#structureSearch")?.addEventListener("input",renderPartList);renderPartList();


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
      if (!hit) return;
      let node = hit.object;
      let part = null;
      while (node && node !== anatomyRoot) {
        const name = normalizePartName(node.name);
        part = anatomyCatalog.find(item => normalizePartName(item.key) === name);
        if (part) break;
        node = node.parent;
      }
      if (!part) {
        const raw = hit.object.name || "ساختار انتخاب‌شده";
        part = anatomyCatalog.find(item => normalizePartName(item.key).includes(normalizePartName(raw)) || normalizePartName(raw).includes(normalizePartName(item.key)));
        if (!part) part = {key:"selected_part",label:raw.replaceAll("_"," "),system:"organs",category:"ساختار مدل"};
      }
      showPart(part);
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
