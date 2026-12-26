// Add the new organs from BIO_ORGANS to the atlas page (ORGANS is a mutable const object).
(function () {
  "use strict";
  if (typeof ORGANS === "undefined" || typeof load !== "function") return;
  const O = window.BIO_ORGANS || {};
  const box = document.getElementById("organs");
  Object.keys(O).forEach((name) => {
    if (!ORGANS[name]) ORGANS[name] = O[name];
    if (box && !Array.from(box.children).some((b) => b.textContent === name)) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.addEventListener("click", () => load(name));
      box.append(b);
    }
  });
  const intro = document.querySelector(".atlas-intro p");
  if (intro) intro.textContent = "یکی از " + Object.keys(O).length.toLocaleString("fa") + " اندام را انتخاب کن، مدل را از زاویه‌های مختلف ببین و اجزای تشکیل‌دهندهٔ آن را جداگانه بررسی کن.";
})();
