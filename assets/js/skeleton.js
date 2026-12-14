import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const DATA={"boneGroups":[{"id":"cranium","name":"استخوان‌های جمجمه","division":"axial","region":"سر","type":"پهن و نامنظم","count":8,"desc":"کاسهٔ جمجمه از مغز محافظت می‌کند. استخوان‌های آن با درزهای تقریباً ثابت به هم متصل‌اند.","bones":[["استخوان پیشانی","Frontal","پهن",1,"بخش پیشانی و سقف حدقهٔ چشم را می‌سازد."],["استخوان آهیانه","Parietal","پهن",2,"بخش بزرگی از سقف و دیوارهٔ طرفی جمجمه را تشکیل می‌دهد."],["استخوان گیجگاهی","Temporal","نامنظم",2,"در طرفین جمجمه قرار دارد و بخش‌هایی از گوش را در بر می‌گیرد."],["استخوان پس‌سری","Occipital","پهن",1,"بخش پشتی و پایینی جمجمه را می‌سازد و سوراخ بزرگ آن محل گذر نخاع است."],["استخوان پروانه‌ای","Sphenoid","نامنظم",1,"در قاعدهٔ جمجمه قرار دارد و با چندین استخوان دیگر مفصل می‌شود."],["استخوان غربالی","Ethmoid","نامنظم",1,"در بخش بالایی حفرهٔ بینی و میان دو حدقه قرار دارد."]]},{"id":"face","name":"استخوان‌های صورت","division":"axial","region":"سر و صورت","type":"عمدتاً نامنظم","count":14,"desc":"چهارده استخوان صورت چارچوب بینی، گونه‌ها، کام و فک را می‌سازند.","bones":[["فک بالا","Maxilla","نامنظم",2,"بخش مرکزی فک بالا، بخشی از کام سخت و جایگاه دندان‌های بالایی را می‌سازد."],["استخوان گونه","Zygomatic","نامنظم",2,"برجستگی گونه و بخشی از دیوارهٔ حدقه را تشکیل می‌دهد."],["استخوان بینی","Nasal","پهن",2,"پل استخوانی بینی را می‌سازد."],["استخوان اشکی","Lacrimal","پهن",2,"استخوان کوچکی در دیوارهٔ داخلی حدقهٔ چشم است."],["استخوان کامی","Palatine","نامنظم",2,"بخش پشتی کام سخت را تشکیل می‌دهد."],["شاخک بینی پایینی","Inferior nasal concha","نامنظم",2,"به افزایش سطح مخاط و هدایت جریان هوای بینی کمک می‌کند."],["استخوان خیش","Vomer","پهن",1,"بخش پایینی تیغهٔ استخوانی بینی را می‌سازد."],["فک پایین","Mandible","نامنظم",1,"استخوان متحرک فک است و دندان‌های پایینی را نگه می‌دارد."]]},{"id":"ear","name":"استخوانچه‌های گوش میانی","division":"axial","region":"گوش","type":"نامنظم","count":6,"desc":"سه استخوانچهٔ بسیار کوچک در هر گوش میانی، ارتعاشات صوتی را منتقل می‌کنند.","bones":[["چکشی","Malleus","نامنظم",2,"ارتعاش پردهٔ صماخ را دریافت می‌کند."],["سندانی","Incus","نامنظم",2,"ارتعاش را از چکشی به رکابی منتقل می‌کند."],["رکابی","Stapes","نامنظم",2,"ارتعاش را به پنجرهٔ بیضی گوش داخلی انتقال می‌دهد."]]},{"id":"hyoid","name":"استخوان لامی","division":"axial","region":"گردن","type":"نامنظم","count":1,"desc":"استخوانی نعل‌اسبی در گردن که با استخوان‌های دیگر مفصل مستقیم ندارد.","bones":[["استخوان لامی","Hyoid","نامنظم",1,"به نگهداری زبان و حرکات بلع و گفتار کمک می‌کند."]]},{"id":"cervical","name":"مهره‌های گردنی","division":"axial","region":"ستون مهره‌ها","type":"نامنظم","count":7,"desc":"هفت مهرهٔ گردنی در ناحیهٔ گردن قرار دارند. دو مهرهٔ نخست، اطلس و آسه، ساختار ویژه‌ای دارند.","bones":[["مهرهٔ اطلس (C1)","Atlas","نامنظم",1,"جمجمه را نگه می‌دارد و در حرکت سر به بالا و پایین نقش دارد."],["مهرهٔ آسه (C2)","Axis","نامنظم",1,"زائدهٔ دندانی آن محور چرخش سر را فراهم می‌کند."],["مهره‌های C3 تا C7","Cervical vertebrae","نامنظم",5,"از گردن پشتیبانی می‌کنند و از بخش گردنی نخاع محافظت می‌کنند."]]},{"id":"thoracic","name":"مهره‌های سینه‌ای","division":"axial","region":"قفسهٔ سینه","type":"نامنظم","count":12,"desc":"دوازده مهرهٔ سینه‌ای با دنده‌ها ارتباط مفصلی دارند و دیوارهٔ پشتی قفسهٔ سینه را می‌سازند.","bones":[["مهره‌های T1 تا T12","Thoracic vertebrae","نامنظم",12,"محل اتصال دنده‌ها هستند و از نخاع محافظت می‌کنند."]]},{"id":"lumbar","name":"مهره‌های کمری","division":"axial","region":"کمر","type":"نامنظم","count":5,"desc":"پنج مهرهٔ کمری بزرگ‌ترند و بخش مهمی از وزن بالاتنه را تحمل می‌کنند.","bones":[["مهره‌های L1 تا L5","Lumbar vertebrae","نامنظم",5,"وزن بالاتنه را تحمل می‌کنند و امکان خم و راست شدن تنه را فراهم می‌سازند."]]},{"id":"sacrum","name":"استخوان خاجی","division":"axial","region":"پشت لگن","type":"نامنظم","count":1,"desc":"از جوش خوردن پنج مهرهٔ خاجی تشکیل می‌شود و ستون مهره‌ها را به لگن متصل می‌کند.","bones":[["استخوان خاجی","Sacrum","نامنظم",1,"نیرو را از ستون مهره‌ها به کمربند لگنی منتقل می‌کند."]]},{"id":"coccyx","name":"دنبالچه","division":"axial","region":"انتهای ستون مهره‌ها","type":"نامنظم","count":1,"desc":"معمولاً از جوش خوردن چهار مهرهٔ کوچک تشکیل می‌شود و انتهای ستون مهره‌هاست.","bones":[["دنبالچه","Coccyx","نامنظم",1,"محل اتصال برخی رباط‌ها و ماهیچه‌های کف لگن است."]]},{"id":"ribs","name":"دنده‌ها","division":"axial","region":"قفسهٔ سینه","type":"پهن","count":24,"desc":"دوازده جفت دنده قفسهٔ سینه را می‌سازند و از قلب و شش‌ها محافظت می‌کنند.","bones":[["دنده‌های حقیقی (۱ تا ۷)","True ribs","پهن",14,"هفت جفت نخست از طریق غضروف دنده‌ای مستقیماً به جناغ متصل می‌شوند."],["دنده‌های کاذب (۸ تا ۱۰)","False ribs","پهن",6,"سه جفت بعدی از راه غضروف دندهٔ بالاتر به جناغ ارتباط غیرمستقیم دارند."],["دنده‌های شناور (۱۱ و ۱۲)","Floating ribs","پهن",4,"دو جفت پایینی در جلو به جناغ متصل نیستند."]]},{"id":"sternum","name":"استخوان جناغ","division":"axial","region":"جلوی قفسهٔ سینه","type":"پهن","count":1,"desc":"استخوانی پهن در مرکز جلوی قفسهٔ سینه که غضروف دنده‌ها به آن متصل می‌شوند.","bones":[["جناغ سینه","Sternum","پهن",1,"از دسته، تنه و زائدهٔ خنجری تشکیل شده و از اندام‌های قفسهٔ سینه محافظت می‌کند."]]},{"id":"clavicle","name":"ترقوه","division":"appendicular","region":"کمربند شانه‌ای","type":"دراز","count":2,"desc":"دو استخوان S شکل که جناغ را به کتف متصل می‌کنند و شانه را از تنه دور نگه می‌دارند.","bones":[["ترقوهٔ راست","Right clavicle","دراز",1,"نیرو را از اندام فوقانی به اسکلت محوری منتقل می‌کند."],["ترقوهٔ چپ","Left clavicle","دراز",1,"به پایداری کمربند شانه‌ای کمک می‌کند."]]},{"id":"scapula","name":"کتف","division":"appendicular","region":"کمربند شانه‌ای","type":"پهن","count":2,"desc":"دو استخوان مثلثی و پهن در پشت قفسهٔ سینه که محل اتصال چندین ماهیچه‌اند.","bones":[["کتف راست","Right scapula","پهن",1,"حفرهٔ گلنوئید آن با سر استخوان بازو مفصل می‌شود."],["کتف چپ","Left scapula","پهن",1,"در حرکت هماهنگ شانه و بازو نقش دارد."]]},{"id":"humerus","name":"استخوان بازو","division":"appendicular","region":"اندام فوقانی","type":"دراز","count":2,"desc":"استخوان بلند میان شانه و آرنج است.","bones":[["استخوان بازوی راست","Right humerus","دراز",1,"سر کروی آن با کتف مفصل شانه را تشکیل می‌دهد."],["استخوان بازوی چپ","Left humerus","دراز",1,"در مفصل آرنج با زند زبرین و زند زیرین ارتباط دارد."]]},{"id":"radius","name":"زند زبرین (رادیوس)","division":"appendicular","region":"ساعد","type":"دراز","count":2,"desc":"استخوان طرف شست در ساعد است و در چرخش ساعد و حرکت مچ نقش مهمی دارد.","bones":[["زند زبرین راست","Right radius","دراز",1,"در سمت شست قرار دارد و در چرخش کف دست نقش دارد."],["زند زبرین چپ","Left radius","دراز",1,"با استخوان‌های مچ دست مفصل می‌شود."]]},{"id":"ulna","name":"زند زیرین (اولنا)","division":"appendicular","region":"ساعد","type":"دراز","count":2,"desc":"استخوان طرف انگشت کوچک در ساعد است و بخش مهمی از مفصل آرنج را می‌سازد.","bones":[["زند زیرین راست","Right ulna","دراز",1,"زائدهٔ آرنجی آن برجستگی آرنج را تشکیل می‌دهد."],["زند زیرین چپ","Left ulna","دراز",1,"در مفصل آرنج با استخوان بازو ارتباط دارد."]]},{"id":"carpals","name":"استخوان‌های مچ دست","division":"appendicular","region":"دست","type":"کوتاه","count":16,"desc":"هر مچ دست هشت استخوان کوتاه دارد که در دو ردیف قرار گرفته‌اند.","bones":[["ناوی","Scaphoid","کوتاه",2,"در ردیف نزدیک به ساعد و سمت شست قرار دارد."],["هلالی","Lunate","کوتاه",2,"با زند زبرین در مفصل مچ دست ارتباط دارد."],["هرمی","Triquetrum","کوتاه",2,"در سمت انگشت کوچک مچ قرار دارد."],["نخودی","Pisiform","کنجدی",2,"استخوانی کوچک درون تاندون ماهیچهٔ خم‌کنندهٔ مچ است."],["ذوزنقه‌ای بزرگ","Trapezium","کوتاه",2,"با استخوان کف دستی شست مفصل زینی تشکیل می‌دهد."],["ذوزنقه‌ای کوچک","Trapezoid","کوتاه",2,"پایهٔ استخوان کف دستی انگشت اشاره را پشتیبانی می‌کند."],["بزرگ","Capitate","کوتاه",2,"بزرگ‌ترین استخوان مچ دست است."],["قلاب‌دار","Hamate","کوتاه",2,"دارای زائده‌ای قلاب‌مانند در سمت کف دست است."]]},{"id":"metacarpals","name":"استخوان‌های کف دست","division":"appendicular","region":"دست","type":"دراز","count":10,"desc":"در هر دست پنج استخوان کف دستی وجود دارد که مچ را به بندهای انگشتان متصل می‌کنند.","bones":[["استخوان‌های کف دستی I تا V","Metacarpals I–V","دراز",10,"از سمت شست تا انگشت کوچک شماره‌گذاری می‌شوند و چارچوب کف دست را می‌سازند."]]},{"id":"hand_phalanges","name":"بندهای انگشتان دست","division":"appendicular","region":"دست","type":"دراز","count":28,"desc":"هر دست ۱۴ بند انگشت دارد؛ شست دو بند و هر یک از چهار انگشت دیگر سه بند دارند.","bones":[["بندهای نزدیک","Proximal phalanges","دراز",10,"به استخوان‌های کف دستی متصل‌اند."],["بندهای میانی","Middle phalanges","دراز",8,"در چهار انگشت وجود دارند؛ شست بند میانی ندارد."],["بندهای انتهایی","Distal phalanges","دراز",10,"در نوک انگشتان قرار دارند و بستر ناخن را پشتیبانی می‌کنند."]]},{"id":"pelvis","name":"استخوان‌های لگن","division":"appendicular","region":"کمربند لگنی","type":"نامنظم","count":2,"desc":"هر استخوان لگن در بزرگسالی از جوش خوردن سه بخش خاصره، نشیمنگاهی و شرمگاهی تشکیل می‌شود.","bones":[["استخوان لگن راست","Right hip bone","نامنظم",1,"با استخوان خاجی و استخوان ران ارتباط دارد و وزن تنه را منتقل می‌کند."],["استخوان لگن چپ","Left hip bone","نامنظم",1,"حفرهٔ حقه‌ای آن با سر استخوان ران مفصل می‌شود."]]},{"id":"femur","name":"استخوان ران","division":"appendicular","region":"اندام تحتانی","type":"دراز","count":2,"desc":"استخوان ران بلندترین و از نیرومندترین استخوان‌های بدن است.","bones":[["استخوان ران راست","Right femur","دراز",1,"سر آن در حفرهٔ حقه‌ای لگن قرار می‌گیرد و مفصل ران را می‌سازد."],["استخوان ران چپ","Left femur","دراز",1,"نیروهای وزن بدن را هنگام ایستادن و راه‌رفتن منتقل می‌کند."]]},{"id":"patella","name":"کشکک زانو","division":"appendicular","region":"زانو","type":"کنجدی","count":2,"desc":"کشکک بزرگ‌ترین استخوان کنجدی بدن است و درون تاندون چهارسر ران قرار دارد.","bones":[["کشکک راست","Right patella","کنجدی",1,"از جلوی مفصل زانو محافظت می‌کند و بازوی اهرمی ماهیچهٔ چهارسر را افزایش می‌دهد."],["کشکک چپ","Left patella","کنجدی",1,"درون تاندون ماهیچهٔ چهارسر ران قرار دارد."]]},{"id":"tibia","name":"درشت‌نی (تیبیا)","division":"appendicular","region":"ساق پا","type":"دراز","count":2,"desc":"استخوان بزرگ‌تر و داخلی ساق پا که بخش عمدهٔ وزن بدن را تحمل می‌کند.","bones":[["درشت‌نی راست","Right tibia","دراز",1,"در تشکیل مفصل زانو و مچ پا شرکت دارد."],["درشت‌نی چپ","Left tibia","دراز",1,"در سمت داخلی ساق پا قرار دارد."]]},{"id":"fibula","name":"نازک‌نی (فیبولا)","division":"appendicular","region":"ساق پا","type":"دراز","count":2,"desc":"استخوان باریک‌تر و خارجی ساق پا که در پایداری مچ پا نقش دارد.","bones":[["نازک‌نی راست","Right fibula","دراز",1,"قوزک خارجی مچ پا را می‌سازد."],["نازک‌نی چپ","Left fibula","دراز",1,"با درشت‌نی در بالا و استخوان قاپ در پایین ارتباط دارد."]]},{"id":"tarsals","name":"استخوان‌های مچ پا","division":"appendicular","region":"پا","type":"کوتاه","count":14,"desc":"هر پا هفت استخوان مچ دارد که وزن بدن را دریافت و به کف پا منتقل می‌کنند.","bones":[["قاپ","Talus","کوتاه",2,"وزن بدن را از درشت‌نی به پا منتقل می‌کند."],["پاشنه","Calcaneus","کوتاه",2,"بزرگ‌ترین استخوان مچ پا و محل اتصال تاندون آشیل است."],["ناوی","Navicular","کوتاه",2,"در سمت داخلی پا و جلوی استخوان قاپ قرار دارد."],["مکعبی","Cuboid","کوتاه",2,"در سمت خارجی پا قرار دارد."],["میخی داخلی","Medial cuneiform","کوتاه",2,"با استخوان کف‌پایی نخست ارتباط دارد."],["میخی میانی","Intermediate cuneiform","کوتاه",2,"در ردیف میانی استخوان‌های مچ پا قرار دارد."],["میخی خارجی","Lateral cuneiform","کوتاه",2,"با استخوان کف‌پایی سوم مفصل می‌شود."]]},{"id":"metatarsals","name":"استخوان‌های کف پا","division":"appendicular","region":"پا","type":"دراز","count":10,"desc":"در هر پا پنج استخوان کف‌پایی میان مچ و بندهای انگشتان قرار دارند.","bones":[["استخوان‌های کف‌پایی I تا V","Metatarsals I–V","دراز",10,"قوس‌های پا را پشتیبانی می‌کنند و در انتقال نیرو هنگام راه‌رفتن نقش دارند."]]},{"id":"foot_phalanges","name":"بندهای انگشتان پا","division":"appendicular","region":"پا","type":"دراز","count":28,"desc":"هر پا ۱۴ بند انگشت دارد؛ شست پا دو بند و چهار انگشت دیگر هرکدام سه بند دارند.","bones":[["بندهای نزدیک","Proximal phalanges","دراز",10,"به استخوان‌های کف‌پایی متصل‌اند."],["بندهای میانی","Middle phalanges","دراز",8,"در چهار انگشت کوچک‌تر وجود دارند."],["بندهای انتهایی","Distal phalanges","دراز",10,"در انتهای انگشتان پا قرار دارند."]]}],"joints":[["لولایی","Hinge","آرنج و مفصل‌های بین‌بندی انگشتان","حرکت اصلی آن خم و راست شدن در یک محور است."],["گوی و کاسه‌ای","Ball-and-socket","شانه و ران","سر تقریباً کروی استخوان در حفره قرار می‌گیرد و دامنهٔ حرکتی گسترده‌ای دارد."],["محوری","Pivot","مفصل میان مهره‌های C1 و C2","چرخش حول یک محور را امکان‌پذیر می‌کند."],["زینی","Saddle","مفصل قاعدهٔ شست دست","حرکت در دو راستای اصلی و امکان مقابلهٔ شست با انگشتان را فراهم می‌کند."],["لقمه‌ای / بیضوی","Condyloid","مفصل مچ دست","خم و راست شدن و دور و نزدیک شدن را ممکن می‌کند."],["لغزشی / مسطح","Plane","برخی مفصل‌های میان استخوان‌های مچ","سطوح نسبتاً صاف روی هم می‌لغزند و حرکت محدود دارند."]]};
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
let renderer,scene,camera,controls,model,frameId,resizeObserver;
const themeButton=$("#themeToggle");
let theme="dark";
try{theme=localStorage.getItem("bioatlas-theme")||"dark";}catch{}
function setTheme(value){root.dataset.theme=value;const light=value==="light";$(".theme-icon").textContent=light?"☾":"☼";$(".theme-label").textContent=light?"حالت تاریک":"حالت روشن";$('meta[name="theme-color"]').content=light?"#f4f8f7":"#08131d";if(scene)scene.background=new THREE.Color(light?0xdcebe8:0x122c3b);try{localStorage.setItem("bioatlas-theme",value);}catch{}}
setTheme(theme);
themeButton.addEventListener("click",()=>setTheme(root.dataset.theme==="dark"?"light":"dark"));
const menu=$("#menuToggle"),nav=$("#mainNav");
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
$$(".main-nav a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}));

const divisionName={axial:"اسکلت محوری",appendicular:"اسکلت ضمیمه‌ای"};
const boneTypes={"دراز":"استخوان دراز","کوتاه":"استخوان کوتاه","پهن":"استخوان پهن","نامنظم":"استخوان نامنظم","کنجدی":"استخوان کنجدی"};
let selectedGroup=null,selectedBone=null,filter="all";
function individualBones(group){
 const result=[];
 const add=(label,latin,type,description)=>result.push([label,latin,type,1,description]);
 for(const bone of group.bones){
  const [label,latin,type,count,description]=bone;
  if(group.id==="ribs"){
   const ranges=latin.includes("True")?[[1,7]]:latin.includes("False")?[[8,10]]:[[11,12]];
   for(const [start,end] of ranges)for(let n=start;n<=end;n++)for(const side of ["راست","چپ"])add("دندهٔ "+n+" "+side,"Rib "+n+" "+side,type,"از قفسهٔ سینه محافظت می‌کند. "+description);
   continue;
  }
  if(group.id==="hand_phalanges"||group.id==="foot_phalanges"){
   const isFoot=group.id==="foot_phalanges";
   const fingers=isFoot?["شست پا","انگشت دوم پا","انگشت سوم پا","انگشت چهارم پا","انگشت کوچک پا"]:["شست","اشاره","میانی","حلقه","کوچک"];
   const level=latin.startsWith("Proximal")?"نزدیک":latin.startsWith("Middle")?"میانی":"انتهایی";
   const enLevel=latin.split(" ")[0];
   fingers.forEach((finger,index)=>{
    if(level==="میانی"&&index===0)return;
    for(const side of ["راست","چپ"])add("بند "+level+" "+finger+" "+side,enLevel+" phalanx of "+finger+" "+side,type,"یکی از بندهای انگشت است و در حرکت و گرفتن یا حفظ تعادل نقش دارد. "+description);
   });
   continue;
  }
  if(group.id==="metacarpals"||group.id==="metatarsals"){
   const isFoot=group.id==="metatarsals",base=isFoot?"استخوان کف‌پایی ":"استخوان کف‌دستی ",latinBase=isFoot?"Metatarsal ":"Metacarpal ";
   ["I","II","III","IV","V"].forEach((n)=>["راست","چپ"].forEach(side=>add(base+n+" "+side,latinBase+n+" "+side,type,description)));
   continue;
  }
  if(group.id==="cervical"&&latin==="Cervical vertebrae"){
   for(let n=3;n<=7;n++)add("مهرهٔ گردنی C"+n,"Cervical vertebra C"+n,type,description);
   continue;
  }
  if(group.id==="thoracic"){
   for(let n=1;n<=12;n++)add("مهرهٔ سینه‌ای T"+n,"Thoracic vertebra T"+n,type,description);
   continue;
  }
  if(group.id==="lumbar"){
   for(let n=1;n<=5;n++)add("مهرهٔ کمری L"+n,"Lumbar vertebra L"+n,type,description);
   continue;
  }
  if(count===2){
   add(label+" راست",latin+" right",type,description);
   add(label+" چپ",latin+" left",type,description);
   continue;
  }
  add(label,latin,type,description);
 }
 return result;
}
function renderGroups(){
 const query=$("#boneSearch").value.trim().toLocaleLowerCase("fa");
 const container=$("#boneGroups");container.replaceChildren();
 DATA.boneGroups.filter(group=>(filter==="all"||group.division===filter)&&((group.name+" "+group.region+" "+group.desc+" "+group.bones.map(b=>b.join(" ")).join(" ")).toLocaleLowerCase("fa").includes(query))).forEach(group=>{
  const card=document.createElement("article");card.className="bone-group-card";card.dataset.group=group.id;
  const button=document.createElement("button");button.type="button";button.className="bone-group-toggle";button.setAttribute("aria-expanded","false");
  const main=document.createElement("span");main.className="bone-group-main";const title=document.createElement("b");title.textContent=group.name;const sub=document.createElement("small");sub.textContent=group.region+" · "+divisionName[group.division];main.append(title,sub);
  const count=document.createElement("span");count.className="bone-group-count";count.textContent=group.count+" استخوان";
  const arrow=document.createElement("span");arrow.className="bone-group-arrow";arrow.textContent="+";
  button.append(main,count,arrow);
  const body=document.createElement("div");body.className="bone-group-body";body.hidden=true;
  const desc=document.createElement("p");desc.className="bone-group-description";desc.textContent=group.desc;body.append(desc);
  const bones=individualBones(group);
  bones.forEach((bone,index)=>{
   const b=document.createElement("button");b.type="button";b.className="bone-item";b.addEventListener("click",()=>selectBone(group,bone,index));
   const label=document.createElement("span");label.className="bone-item-label";const fa=document.createElement("b");fa.textContent=bone[0];const en=document.createElement("small");en.textContent=bone[1];label.append(fa,en);
   const meta=document.createElement("span");meta.className="bone-item-meta";meta.textContent=bone[3]+" عدد · "+bone[2];
   b.append(label,meta);body.append(b);
  });
  button.addEventListener("click",()=>{const open=!body.hidden;body.hidden=open;button.setAttribute("aria-expanded",String(!open));arrow.textContent=open?"+":"−";card.classList.toggle("expanded",!open);});
  card.append(button,body);container.append(card);
 });
 if(!container.children.length){const empty=document.createElement("p");empty.className="research-note";empty.textContent="موردی با این عبارت پیدا نشد.";container.append(empty);}
}
function selectBone(group,bone,index){
 selectedGroup=group;selectedBone=bone;
 $("#boneNumber").textContent=String(index+1).padStart(2,"0")+" / "+String(individualBones(group).length).padStart(2,"0");
 const quick=$("#boneQuickInfo");
 if(quick){quick.hidden=false;$("#quickBoneTitle").textContent=bone[0];$("#quickBoneDescription").textContent=bone[4];}
 $("#boneTitle").textContent=bone[0];
 $("#boneDescription").textContent=bone[4];
 $("#boneType").textContent=boneTypes[bone[2]]||bone[2];
 $("#boneCount").textContent=bone[3]+" عدد";
 $("#boneDivision").textContent=divisionName[group.division]+" · مجموع این گروه: "+group.count;
 $("#boneRegion").textContent=group.region;
 $("#boneFunction").textContent=bone[4]+" "+group.desc;
 $("#boneNote").textContent="نام علمی: "+bone[1]+"؛ نوع: "+boneTypes[bone[2]]+". تعداد ذکرشده برای اسکلت معمول بزرگسال است.";
 $$(".bone-item").forEach(button=>button.classList.remove("selected"));
 const card=$('[data-group="'+group.id+'"]');
 if(card){card.classList.add("expanded");const body=$(".bone-group-body",card);body.hidden=false;const toggle=$(".bone-group-toggle",card);toggle.setAttribute("aria-expanded","true");$(".bone-group-arrow",toggle).textContent="−";const buttons=$$(".bone-item",body);buttons[index]?.classList.add("selected");}
 if(window.matchMedia("(max-width:760px)").matches)$("#boneTitle").scrollIntoView({behavior:"smooth",block:"nearest"});
}
$("#boneSearch").addEventListener("input",renderGroups);
$("#quickBoneDetails")?.addEventListener("click",()=>$("#boneTitle").scrollIntoView({behavior:"smooth",block:"center"}));
$$(".filter-button").forEach(button=>button.addEventListener("click",()=>{filter=button.dataset.filter;$$(".filter-button").forEach(b=>b.classList.toggle("active",b===button));renderGroups();}));
renderGroups();

const jointBox=$("#jointCards");
if(jointBox){
 DATA.joints.forEach((item,i)=>{const card=document.createElement("article");card.className="support-card";const number=document.createElement("span");number.className="support-icon";number.textContent=String(i+1).padStart(2,"0");const title=document.createElement("h3");title.textContent=item[0];const latin=document.createElement("small");latin.className="latin-label";latin.textContent=item[1];const example=document.createElement("b");example.textContent="نمونه";const exampleText=document.createElement("p");exampleText.textContent=item[2];const functionTitle=document.createElement("b");functionTitle.textContent="ویژگی حرکتی";const description=document.createElement("p");description.textContent=item[3];card.append(number,title,latin,example,exampleText,functionTitle,description);jointBox.append(card);});
}

async function loadModel(){
 const stage=$("#skeletonStage");
 try{
  scene=new THREE.Scene();scene.background=new THREE.Color(root.dataset.theme==="light"?0xdcebe8:0x122c3b);
  const width=Math.max(stage.clientWidth,1),height=Math.max(stage.clientHeight,1);
  camera=new THREE.PerspectiveCamera(35,width/height,.1,100);camera.position.set(0,1.15,4.5);
  const small=matchMedia("(max-width:700px)").matches;
  renderer=new THREE.WebGLRenderer({antialias:!small,powerPreference:small?"low-power":"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.2:1.5));renderer.setSize(width,height);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;stage.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe9f7f4,0x354657,2));const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(3,5,4);scene.add(key);const rim=new THREE.DirectionalLight(0x63e0c1,1.5);rim.position.set(-4,2,-3);scene.add(rim);
  controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.95,0);controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=2.1;controls.maxDistance=8;controls.maxPolarAngle=Math.PI*.94;controls.enablePan=false;
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf=await loader.loadAsync("https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb");
  model=gltf.scene;scene.add(model);
  const skeleton=model.getObjectByName("skeleton"),muscles=model.getObjectByName("muscles");
  model.traverse(object=>{if(!object.isMesh||!object.material)return;let node=object,group="other";while(node){if(node.name==="skeleton"){group="skeleton";break;}if(node.name==="muscles"){group="muscles";break;}node=node.parent;}const mats=Array.isArray(object.material)?object.material:[object.material];const updated=mats.map(material=>{const copy=material.clone();if(copy.color)copy.color.setHex(group==="skeleton"?0xe8ddc5:group==="muscles"?0xb94f63:0x40515d);copy.roughness=.78;return copy;});object.material=Array.isArray(object.material)?updated:updated[0];if(group==="other")object.visible=false;});
  if(skeleton)skeleton.visible=true;
  if(muscles)muscles.visible=false;
  $("#skeletonLoading").hidden=true;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let downPoint=null;
  const normalizeName=value=>String(value||"").toLowerCase().replace(/left|right|_l$|_r$/g,"").replace(/[^a-z0-9]/g,"");
  function identifyBone(object,point){
   const names=[];let node=object;
   while(node&&node!==model){if(node.name)names.push(String(node.name));node=node.parent;}
   const combined=names.join(" ").toLowerCase();
   const normalized=normalizeName(combined);
   const rules=[
    [/femur|thigh/, "femur"],[/tibia|shin/, "tibia"],[/fibula/, "fibula"],[/patella|kneecap/, "patella"],
    [/humerus|upperarm/, "humerus"],[/radius|forearmradius/, "radius"],[/ulna/, "ulna"],
    [/clavicle|collarbone/, "clavicle"],[/scapula|shoulderblade/, "scapula"],
    [/sternum|breastbone/, "sternum"],[/rib/, "ribs"],[/sacrum/, "sacrum"],[/coccyx/, "coccyx"],
    [/cervical|atlas|axis|vertebrac[1-7]/, "cervical"],[/thoracic|vertebrat/, "thoracic"],[/lumbar|vertebral/, "lumbar"],
    [/carpal|scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate/, "carpals"],
    [/metacarp/, "metacarpals"],[/metatars/, "metatarsals"],[/phalange|finger|toe/, "hand_phalanges"],
    [/tarsal|calcaneus|talus|navicular|cuboid|cuneiform/, "tarsals"],
    [/mandible|maxilla|zygomatic|nasal|lacrimal|palatine|vomer|concha/, "face"],
    [/frontal|parietal|temporal|occipital|sphenoid|ethmoid|cranium|skull/, "cranium"],
    [/hyoid/, "hyoid"],[/hipbone|pelvis|ilium|ischium|pubis/, "pelvis"]
   ];
   let groupId=null;
   for(const [pattern,id] of rules){if(pattern.test(normalized)){groupId=id;break;}}
   if(groupId){
    const group=DATA.boneGroups.find(g=>g.id===groupId);
    if(group){
     const bones=individualBones(group);
     const side=/left|_l\b|\.l\b/.test(combined)?"چپ":/right|_r\b|\.r\b/.test(combined)?"راست":null;
     let index=bones.findIndex(b=>normalizeName(b[1])===normalized||normalized.includes(normalizeName(b[1])));
     if(index<0&&side)index=bones.findIndex(b=>b[0].includes(side));
     if(index<0)index=0;
     return {group,bone:bones[index],index,approximate:false};
    }
   }
   const box=new THREE.Box3().setFromObject(model),height=Math.max(box.max.y-box.min.y,.001);
   const y=(point.y-box.min.y)/height,x=Math.abs(point.x);
   const id=y>.86?"cranium":y>.77?"cervical":y>.53?(x>.18?"humerus":"ribs"):y>.42?"pelvis":y>.22?(x>.2?"radius":"femur"):"tibia";
   const group=DATA.boneGroups.find(g=>g.id===id);
   if(!group)return null;
   return {group,bone:individualBones(group)[0],index:0,approximate:true};
  }
  const canvas=renderer.domElement;
  canvas.addEventListener("pointerdown",event=>{downPoint={x:event.clientX,y:event.clientY};},{passive:true});
  canvas.addEventListener("pointerup",event=>{
   if(!downPoint||Math.hypot(event.clientX-downPoint.x,event.clientY-downPoint.y)>9){downPoint=null;return;}
   downPoint=null;
   const rect=canvas.getBoundingClientRect();
   pointer.x=(event.clientX-rect.left)/rect.width*2-1;
   pointer.y=-(event.clientY-rect.top)/rect.height*2+1;
   raycaster.setFromCamera(pointer,camera);
   const hit=raycaster.intersectObject(model,true).find(item=>item.object.isMesh&&item.object.visible);
   if(!hit)return;
   const selected=identifyBone(hit.object,hit.point);
   if(selected){
    selectBone(selected.group,selected.bone,selected.index);
    if(selected.approximate)$("#quickBoneDescription").textContent="مدل سه‌بعدی نام دقیق این قطعه را مشخص نکرد؛ این انتخاب بر اساس ناحیهٔ لمس‌شده تقریبی است. برای دیدن استخوان دقیق، از فهرست استخوان‌ها انتخاب کن. "+selected.bone[4];
   }
  },{passive:true});
  const animate=()=>{frameId=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
  const resize=()=>{if(!renderer||!camera)return;const w=Math.max(stage.clientWidth,1),h=Math.max(stage.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  if("ResizeObserver"in window){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);}else window.addEventListener("resize",resize,{passive:true});
 }catch(error){console.error("Skeleton model error:",error);$("#skeletonLoading").hidden=true;$("#skeletonFallback").hidden=false;}
}
$("#showBones").addEventListener("click",()=>{const skeleton=model?.getObjectByName("skeleton"),muscles=model?.getObjectByName("muscles");if(skeleton)skeleton.visible=true;if(muscles)muscles.visible=false;$("#showBones").classList.add("active");$("#showMuscles").classList.remove("active");});
$("#showMuscles").addEventListener("click",()=>{const skeleton=model?.getObjectByName("skeleton"),muscles=model?.getObjectByName("muscles");if(skeleton)skeleton.visible=false;if(muscles)muscles.visible=true;$("#showMuscles").classList.add("active");$("#showBones").classList.remove("active");});
$("#resetSkeleton").addEventListener("click",()=>{if(!camera||!controls)return;camera.position.set(0,1.15,4.5);controls.target.set(0,.95,0);controls.update();});
loadModel();
window.addEventListener("beforeunload",()=>{if(frameId)cancelAnimationFrame(frameId);resizeObserver?.disconnect();controls?.dispose();renderer?.dispose();});
